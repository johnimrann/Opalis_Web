# Opalis Web - Application de Chat Vocal avec IA

## 🚀 Configuration Sécurisée

Cette application utilise un serveur backend sécurisé pour protéger votre clé API OpenAI. La clé n'est jamais exposée côté client.

## 📋 Prérequis

- Node.js (version 14 ou supérieure)
- npm (version 6 ou supérieure)
- Une clé API OpenAI valide

## ⚡ Installation Rapide

### 1. Installer les dépendances
```bash
npm run setup
```

### 2. Configurer votre clé API OpenAI

**IMPORTANT**: Ouvrez le fichier `server-config.js` et remplacez `VOTRE_CLE_API_OPENAI_ICI` par votre vraie clé API OpenAI :

```javascript
// Dans server-config.js
this.OPENAI_API_KEY = 'sk-votre-vraie-cle-api-ici';
```

**Comment obtenir votre clé API :**
1. Rendez-vous sur [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Connectez-vous ou créez un compte OpenAI
3. Cliquez sur "Create new secret key"
4. Copiez la clé générée

### 3. Démarrer l'application
```bash
npm start
```

L'application sera disponible sur :
- **Interface web** : http://localhost:3001
- **API sécurisée** : http://localhost:3001/api/chat
- **Santé du serveur** : http://localhost:3001/api/health

## 🔒 Sécurité

### Protection de la clé API
- ✅ La clé API est stockée uniquement côté serveur
- ✅ Jamais exposée dans le code client
- ✅ Le fichier `server-config.js` est dans `.gitignore`
- ✅ Rate limiting pour prévenir les abus
- ✅ Validation des données d'entrée
- ✅ Headers de sécurité avec Helmet.js

### Fonctionnalités de sécurité
- **CORS configuré** : Seuls les domaines autorisés peuvent accéder à l'API
- **Rate limiting** : Maximum 100 requêtes par 15 minutes
- **Validation des messages** : Vérification du format et de la longueur
- **Logging sécurisé** : Aucune donnée sensible dans les logs
- **Gestion d'erreurs** : Messages d'erreur sécurisés

## 🎯 Utilisation

1. **Accédez à l'application** : http://localhost:3001
2. **Configurez votre coach IA** via l'écran de configuration
3. **Démarrez une session de chat vocal**
4. **Parlez naturellement** - l'IA vous répondra vocalement

## 🛠️ Développement

### Scripts disponibles
```bash
npm start          # Démarrer le serveur en production
npm run dev        # Démarrer avec rechargement automatique (nodemon)
npm run setup      # Installation complète avec instructions
```

### Structure du projet
```
Opalis_web/
├── server.js                           # Serveur backend sécurisé
├── server-config.js                    # Configuration API (à configurer)
├── package.json                        # Dépendances Node.js
├── .gitignore                          # Fichiers à ignorer (inclut server-config.js)
├── Ecran_daccueil.html                 # Page d'accueil
├── Ecran_de_configuration_coach_simul.html # Configuration du coach
├── Ecran_chat_vocal.html               # Interface de chat vocal
└── README.md                           # Ce fichier
```

## 🔧 Configuration Avancée

### Variables d'environnement (optionnel)
Vous pouvez utiliser des variables d'environnement au lieu de modifier `server-config.js` :

```bash
export OPENAI_API_KEY="sk-votre-cle-api"
export PORT=3001
npm start
```

### Personnalisation du modèle IA
Dans `server-config.js`, vous pouvez ajuster :
- `MODEL` : Modèle OpenAI à utiliser (gpt-3.5-turbo, gpt-4, etc.)
- `MAX_TOKENS` : Longueur maximale des réponses
- `TEMPERATURE` : Créativité des réponses (0.0 à 1.0)

## 🚨 Dépannage

### Erreur "Clé API non configurée"
- Vérifiez que vous avez bien modifié `server-config.js`
- Assurez-vous que la clé commence par `sk-`

### Erreur de connexion à l'API
- Vérifiez votre connexion internet
- Vérifiez que votre clé API est valide
- Vérifiez votre quota OpenAI

### Le serveur ne démarre pas
- Vérifiez que Node.js est installé : `node --version`
- Installez les dépendances : `npm install`
- Vérifiez que le port 3001 n'est pas utilisé

## 📞 Support

Pour toute question ou problème :
1. Vérifiez ce README
2. Consultez les logs du serveur
3. Vérifiez la console du navigateur

## 🔄 Mise à jour

Pour mettre à jour l'application :
```bash
git pull origin main
npm install
npm start
```

---

**Note importante** : Ne jamais commiter le fichier `server-config.js` avec votre vraie clé API. Le fichier est automatiquement ignoré par Git pour votre sécurité.
