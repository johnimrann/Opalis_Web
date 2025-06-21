-- Migration pour créer la table des messages
-- Cette table permet de sauvegarder l'historique des conversations

-- Créer la table des messages
CREATE TABLE IF NOT EXISTS public.messages (
    id BIGSERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    tokens_used INTEGER DEFAULT 0,
    model_used TEXT DEFAULT 'gpt-3.5-turbo',
    response_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Créer des index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON public.messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);
CREATE INDEX IF NOT EXISTS idx_messages_role ON public.messages(role);

-- Créer une fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Créer le trigger pour updated_at
DROP TRIGGER IF EXISTS update_messages_updated_at ON public.messages;
CREATE TRIGGER update_messages_updated_at
    BEFORE UPDATE ON public.messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Créer une table pour les sessions (optionnel)
CREATE TABLE IF NOT EXISTS public.chat_sessions (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT,
    config JSONB DEFAULT '{}',
    message_count INTEGER DEFAULT 0,
    total_tokens INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index pour les sessions
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON public.chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_activity ON public.chat_sessions(last_activity);

-- Trigger pour updated_at sur les sessions
DROP TRIGGER IF EXISTS update_chat_sessions_updated_at ON public.chat_sessions;
CREATE TRIGGER update_chat_sessions_updated_at
    BEFORE UPDATE ON public.chat_sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Fonction pour mettre à jour les statistiques de session
CREATE OR REPLACE FUNCTION update_session_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Mettre à jour les statistiques de la session
    UPDATE public.chat_sessions 
    SET 
        message_count = (
            SELECT COUNT(*) 
            FROM public.messages 
            WHERE session_id = NEW.session_id
        ),
        total_tokens = (
            SELECT COALESCE(SUM(tokens_used), 0) 
            FROM public.messages 
            WHERE session_id = NEW.session_id
        ),
        last_activity = NOW()
    WHERE id = NEW.session_id;
    
    -- Créer la session si elle n'existe pas
    INSERT INTO public.chat_sessions (id, last_activity)
    VALUES (NEW.session_id, NOW())
    ON CONFLICT (id) DO NOTHING;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger pour mettre à jour les stats de session
DROP TRIGGER IF EXISTS update_session_stats_trigger ON public.messages;
CREATE TRIGGER update_session_stats_trigger
    AFTER INSERT ON public.messages
    FOR EACH ROW
    EXECUTE FUNCTION update_session_stats();

-- Politique de sécurité RLS (Row Level Security)
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

-- Politique pour les messages (lecture/écriture libre pour l'instant)
-- En production, vous pourriez vouloir restreindre par utilisateur
CREATE POLICY "Allow all operations on messages" ON public.messages
    FOR ALL USING (true);

CREATE POLICY "Allow all operations on chat_sessions" ON public.chat_sessions
    FOR ALL USING (true);

-- Vue pour les statistiques des conversations
CREATE OR REPLACE VIEW public.conversation_stats AS
SELECT 
    s.id as session_id,
    s.title,
    s.message_count,
    s.total_tokens,
    s.created_at as session_created,
    s.last_activity,
    COUNT(m.id) as actual_message_count,
    SUM(CASE WHEN m.role = 'user' THEN 1 ELSE 0 END) as user_messages,
    SUM(CASE WHEN m.role = 'assistant' THEN 1 ELSE 0 END) as assistant_messages,
    AVG(m.response_time_ms) as avg_response_time,
    MAX(m.created_at) as last_message_time
FROM public.chat_sessions s
LEFT JOIN public.messages m ON s.id = m.session_id
GROUP BY s.id, s.title, s.message_count, s.total_tokens, s.created_at, s.last_activity;

-- Fonction pour nettoyer les anciennes sessions (optionnel)
CREATE OR REPLACE FUNCTION cleanup_old_sessions(days_old INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Supprimer les messages des sessions anciennes
    DELETE FROM public.messages 
    WHERE session_id IN (
        SELECT id FROM public.chat_sessions 
        WHERE last_activity < NOW() - INTERVAL '1 day' * days_old
    );
    
    -- Supprimer les sessions anciennes
    DELETE FROM public.chat_sessions 
    WHERE last_activity < NOW() - INTERVAL '1 day' * days_old;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ language 'plpgsql';

-- Commentaires pour la documentation
COMMENT ON TABLE public.messages IS 'Stockage des messages de conversation avec l''IA';
COMMENT ON TABLE public.chat_sessions IS 'Métadonnées des sessions de chat';
COMMENT ON FUNCTION cleanup_old_sessions IS 'Nettoie les sessions plus anciennes que X jours';
COMMENT ON VIEW public.conversation_stats IS 'Vue agrégée des statistiques de conversation';

-- Insérer des données de test (optionnel)
-- INSERT INTO public.chat_sessions (id, title) VALUES ('test-session', 'Session de test');
-- INSERT INTO public.messages (session_id, role, content, tokens_used) VALUES 
--     ('test-session', 'user', 'Bonjour', 5),
--     ('test-session', 'assistant', 'Bonjour ! Comment puis-je vous aider ?', 12);