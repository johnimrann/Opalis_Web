// Serveur backend sécurisé pour gérer les appels à l'API OpenAI
// Ce serveur protège la clé API et expose uniquement un endpoint sécurisé

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');
const SecureAPIConfig = require('./server-config');

const app = express();
const PORT = process.env.PORT || 3001;

// Configuration de sécurité
const apiConfig = new SecureAPIConfig();

// Middleware de sécurité
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com", "https://unpkg.com"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.tailwindcss.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            connectSrc: ["'self'", "http://localhost:3001"]
        }
    }
}));

// CORS configuré pour votre domaine
app.use(cors({
    origin: ['http://localhost:8000', 'http://127.0.0.1:8000'],
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting pour prévenir les abus
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limite à 100 requêtes par fenêtre de 15 minutes
    message: {
        error: 'Trop de requêtes, veuillez réessayer plus tard.'
    },
    standardHeaders: true,
    legacyHeaders: false
});

app.use('/api/', limiter);

// Middleware pour parser le JSON
app.use(express.json({ limit: '10mb' }));

// Middleware de logging sécurisé
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${req.ip}`);
    next();
});

// Endpoint sécurisé pour les appels à l'API OpenAI
app.post('/api/chat', async (req, res) => {
    try {
        const { messages, sessionId } = req.body;
        
        // Validation des données d'entrée
        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: 'Messages requis et doivent être un tableau non vide'
            });
        }
        
        // Validation de la structure des messages
        const validMessages = messages.every(msg => 
            msg.role && msg.content && 
            ['system', 'user', 'assistant'].includes(msg.role)
        );
        
        if (!validMessages) {
            return res.status(400).json({
                error: 'Format de messages invalide'
            });
        }
        
        // Limitation de la longueur des messages
        const totalLength = messages.reduce((sum, msg) => sum + msg.content.length, 0);
        if (totalLength > 10000) {
            return res.status(400).json({
                error: 'Messages trop longs (limite: 10000 caractères)'
            });
        }
        
        console.log(`[API Call] Session: ${sessionId || 'unknown'} - Messages: ${messages.length}`);
        
        // Appel sécurisé à l'API OpenAI
        const response = await apiConfig.callOpenAI(messages);
        
        res.json({
            success: true,
            response: response,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Erreur lors de l\'appel API:', error.message);
        
        // Réponse d'erreur sécurisée (ne pas exposer les détails internes)
        res.status(500).json({
            error: 'Erreur interne du serveur',
            fallback: getFallbackResponse()
        });
    }
});

// Endpoint de santé pour vérifier le statut du serveur
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Servir les fichiers statiques (votre application web)
app.use(express.static(path.join(__dirname)));

// Route par défaut pour servir l'application
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Ecran_daccueil.html'));
});

// Gestion des erreurs 404
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint non trouvé'
    });
});

// Gestion globale des erreurs
app.use((error, req, res, next) => {
    console.error('Erreur serveur:', error);
    res.status(500).json({
        error: 'Erreur interne du serveur'
    });
});

// Fonction de réponse de secours
function getFallbackResponse() {
    const fallbacks = [
        "Je comprends votre question. Pouvez-vous la reformuler différemment ?",
        "C'est une excellente question. Laissez-moi réfléchir à cela.",
        "Je vois ce que vous voulez dire. Continuons notre discussion.",
        "Merci pour cette information. Que souhaitez-vous explorer ensuite ?",
        "C'est un point intéressant. Pouvez-vous me donner plus de détails ?"
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur le port ${PORT}`);
    console.log(`🌐 Application disponible sur: http://localhost:${PORT}`);
    console.log(`🔒 API sécurisée disponible sur: http://localhost:${PORT}/api/chat`);
    console.log(`💚 Santé du serveur: http://localhost:${PORT}/api/health`);
});

// Gestion propre de l'arrêt du serveur
process.on('SIGTERM', () => {
    console.log('🛑 Arrêt du serveur...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 Arrêt du serveur...');
    process.exit(0);
});