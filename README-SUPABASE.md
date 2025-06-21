# 🚀 Migration vers Supabase Edge Functions - Opalis Web

Ce guide vous accompagne dans la migration de l'architecture Node.js vers Supabase Edge Functions pour une solution plus sécurisée, scalable et économique.

## 📋 Prérequis

- [Node.js](https://nodejs.org/) (version 16+)
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- Compte [Supabase](https://supabase.com/)
- Clé API [OpenAI](https://platform.openai.com/)

## 🛠️ Installation de Supabase CLI

```bash
# Installation globale
npm install -g supabase

# Vérification
supabase --version
```

## 🚀 Déploiement rapide

### 1. Initialisation du projet Supabase

```bash
# Dans le répertoire du projet
supabase init

# Connexion à votre compte Supabase
supabase login
```

### 2. Démarrage local (pour les tests)

```bash
# Démarrer Supabase localement
supabase start

# Cela va créer :
# - Base de données PostgreSQL locale
# - API Gateway
# - Edge Functions runtime
# - Studio d'administration
```

### 3. Configuration de la clé API OpenAI

```bash
# Configurer le secret (remplacez par votre vraie clé)
supabase secrets set OPENAI_API_KEY=sk-your-openai-key-here

# Vérifier les secrets
supabase secrets list
```

### 4. Déploiement de la fonction Edge

```bash
# Déployer la fonction chat-ai
supabase functions deploy chat-ai

# Tester la fonction localement
supabase functions serve
```

### 5. Test de la fonction

```bash
# Test avec curl
curl -X POST 'http://localhost:54321/functions/v1/chat-ai' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "messages": [
      {"role": "user", "content": "Bonjour, comment allez-vous ?"}
    ],
    "sessionId": "test-session"
  }'
```

## 🔧 Configuration du client

### Mise à jour de supabase-config.js

Assurez-vous que votre fichier `supabase-config.js` contient les bonnes URLs :

```javascript
// Pour le développement local
const SUPABASE_URL = 'http://localhost:54321'
const SUPABASE_ANON_KEY = 'your-anon-key-from-supabase-start'

// Pour la production
// const SUPABASE_URL = 'https://your-project.supabase.co'
// const SUPABASE_ANON_KEY = 'your-production-anon-key'
```

### Vérification de l'intégration

Le fichier `Ecran_chat_vocal.html` a été automatiquement mis à jour pour utiliser Supabase. Vérifiez que :

1. `supabase-config.js` est bien chargé
2. La fonction `callGPTAPI` utilise l'URL Supabase
3. L'authentification Bearer est configurée

## 📊 Structure des fichiers créés

```
Opalis_web/
├── supabase/
│   ├── config.toml              # Configuration Supabase
│   └── functions/
│       └── chat-ai/
│           └── index.ts         # Edge Function principale
├── migrate-to-supabase.js       # Script de migration
├── client-migration.js          # Code client généré
└── README-SUPABASE.md          # Ce fichier
```

## 🔒 Sécurité et bonnes pratiques

### Gestion des secrets

- ✅ Clé API OpenAI stockée côté serveur
- ✅ Pas d'exposition des clés dans le code client
- ✅ Authentification via tokens Supabase
- ✅ Validation des entrées utilisateur
- ✅ Rate limiting automatique

### Variables d'environnement

```bash
# Secrets Supabase (gérés via CLI)
OPENAI_API_KEY=sk-your-key-here

# Variables publiques (dans supabase-config.js)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

## 🚀 Déploiement en production

### 1. Créer un projet Supabase

1. Allez sur [supabase.com](https://supabase.com/)
2. Créez un nouveau projet
3. Notez l'URL et la clé anonyme

### 2. Lier le projet local

```bash
# Lier au projet distant
supabase link --project-ref your-project-ref

# Configurer les secrets en production
supabase secrets set OPENAI_API_KEY=sk-your-production-key
```

### 3. Déployer

```bash
# Déployer la fonction
supabase functions deploy chat-ai

# Vérifier le déploiement
supabase functions list
```

### 4. Mettre à jour le client

Mettez à jour `supabase-config.js` avec les URLs de production :

```javascript
const SUPABASE_URL = 'https://your-project.supabase.co'
const SUPABASE_ANON_KEY = 'your-production-anon-key'
```

## 📈 Monitoring et analytics

### Dashboard Supabase

- **Logs** : Consultez les logs en temps réel
- **Métriques** : Nombre d'appels, latence, erreurs
- **Usage** : Consommation de ressources

### Logs personnalisés

La fonction Edge inclut des logs détaillés :

```typescript
console.log(`[API Call] Session: ${sessionId} - Messages: ${messages.length}`);
```

## 💰 Coûts et limites

### Plan gratuit Supabase

- **Edge Functions** : 500,000 invocations/mois
- **Base de données** : 500 MB
- **Authentification** : 50,000 utilisateurs actifs
- **Storage** : 1 GB

### Optimisations

- Mise en cache des réponses fréquentes
- Limitation du nombre de tokens OpenAI
- Gestion intelligente des sessions

## 🔧 Dépannage

### Erreurs courantes

#### 1. "Function not found"
```bash
# Vérifier le déploiement
supabase functions list

# Redéployer si nécessaire
supabase functions deploy chat-ai
```

#### 2. "Invalid API key"
```bash
# Vérifier les secrets
supabase secrets list

# Reconfigurer la clé
supabase secrets set OPENAI_API_KEY=sk-your-key
```

#### 3. "CORS error"
- Vérifiez que les headers CORS sont bien configurés dans `index.ts`
- Assurez-vous d'utiliser la bonne URL Supabase

### Logs de débogage

```bash
# Voir les logs en temps réel
supabase functions logs chat-ai

# Logs avec filtre
supabase functions logs chat-ai --level error
```

## 🆚 Comparaison Node.js vs Supabase

| Aspect | Node.js Server | Supabase Edge Functions |
|--------|----------------|-------------------------|
| **Sécurité** | Configuration manuelle | Sécurité intégrée |
| **Scalabilité** | Serveur fixe | Auto-scaling |
| **Maintenance** | Mises à jour manuelles | Automatique |
| **Coûts** | Serveur 24/7 | Pay-per-use |
| **Base de données** | Séparée | Intégrée |
| **Monitoring** | Configuration requise | Inclus |
| **Déploiement** | CI/CD complexe | CLI simple |

## 🎯 Fonctionnalités avancées

### 1. Sauvegarde des conversations

La fonction Edge peut sauvegarder automatiquement les conversations :

```sql
-- Créer la table des messages
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 2. Authentification utilisateur

```javascript
// Intégrer l'auth Supabase
const { data: { user } } = await supabase.auth.getUser()
if (user) {
  // Utilisateur connecté
  sessionId = user.id
}
```

### 3. Rate limiting personnalisé

```typescript
// Dans index.ts
const rateLimitKey = `rate_limit_${sessionId}`
const currentCount = await redis.get(rateLimitKey) || 0

if (currentCount > 10) {
  return new Response('Rate limit exceeded', { status: 429 })
}
```

## 📚 Ressources supplémentaires

- [Documentation Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [API OpenAI](https://platform.openai.com/docs/api-reference)
- [Supabase CLI Reference](https://supabase.com/docs/reference/cli)
- [Deno Runtime](https://deno.land/manual)

## 🆘 Support

En cas de problème :

1. Consultez les logs : `supabase functions logs chat-ai`
2. Vérifiez la configuration : `supabase status`
3. Testez localement : `supabase functions serve`
4. Documentation : [supabase.com/docs](https://supabase.com/docs)

---

**🎉 Félicitations !** Votre application utilise maintenant une architecture moderne et sécurisée avec Supabase Edge Functions.