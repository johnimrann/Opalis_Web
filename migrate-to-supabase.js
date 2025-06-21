#!/usr/bin/env node

/**
 * Script de migration vers Supabase Edge Functions
 * Ce script aide à migrer de l'architecture Node.js vers Supabase
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Migration vers Supabase Edge Functions');
console.log('=========================================\n');

// Vérifier si Supabase CLI est installé
function checkSupabaseCLI() {
    const { execSync } = require('child_process');
    try {
        execSync('supabase --version', { stdio: 'ignore' });
        console.log('✅ Supabase CLI détecté');
        return true;
    } catch (error) {
        console.log('❌ Supabase CLI non trouvé');
        console.log('📦 Installation requise: npm install -g supabase');
        return false;
    }
}

// Vérifier la structure des fichiers
function checkFileStructure() {
    const requiredFiles = [
        'supabase/functions/chat-ai/index.ts',
        'supabase/config.toml',
        'supabase-config.js'
    ];
    
    console.log('\n📁 Vérification de la structure des fichiers:');
    
    let allFilesExist = true;
    requiredFiles.forEach(file => {
        if (fs.existsSync(file)) {
            console.log(`✅ ${file}`);
        } else {
            console.log(`❌ ${file} - MANQUANT`);
            allFilesExist = false;
        }
    });
    
    return allFilesExist;
}

// Créer le fichier de migration pour le client
function createClientMigration() {
    const migrationContent = `
// Migration du client pour utiliser Supabase Edge Functions
// Remplacer la fonction callGPTAPI dans Ecran_chat_vocal.html

async function callGPTAPI(messages, sessionId = 'default') {
    try {
        console.log('📡 Appel à Supabase Edge Function...');
        
        // Utiliser l'URL de votre projet Supabase
        const supabaseUrl = supabase.supabaseUrl; // Depuis supabase-config.js
        const functionUrl = \`\${supabaseUrl}/functions/v1/chat-ai\`;
        
        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': \`Bearer \${supabase.supabaseKey}\`
            },
            body: JSON.stringify({
                messages: messages,
                sessionId: sessionId
            })
        });
        
        if (!response.ok) {
            throw new Error(\`Erreur HTTP: \${response.status}\`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            console.log('✅ Réponse reçue de Supabase');
            return data.response;
        } else {
            console.warn('⚠️ Utilisation de la réponse de secours');
            return data.fallback || "Je suis désolé, je ne peux pas répondre pour le moment.";
        }
        
    } catch (error) {
        console.error('❌ Erreur lors de l\'appel à Supabase:', error);
        
        // Réponse de secours locale
        const fallbackResponses = [
            "Je comprends votre question. Pouvez-vous la reformuler différemment ?",
            "C'est une excellente question. Laissez-moi réfléchir à cela.",
            "Je vois ce que vous voulez dire. Continuons notre discussion.",
            "Merci pour cette information. Que souhaitez-vous explorer ensuite ?"
        ];
        
        return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
    }
}
`;
    
    fs.writeFileSync('client-migration.js', migrationContent);
    console.log('\n📝 Fichier client-migration.js créé');
}

// Instructions de déploiement
function showDeploymentInstructions() {
    console.log('\n🚀 Instructions de déploiement:');
    console.log('================================');
    console.log('\n1. Initialiser Supabase (si pas déjà fait):');
    console.log('   supabase init');
    console.log('\n2. Démarrer Supabase localement:');
    console.log('   supabase start');
    console.log('\n3. Configurer votre clé API OpenAI:');
    console.log('   supabase secrets set OPENAI_API_KEY=your_openai_key_here');
    console.log('\n4. Déployer la fonction:');
    console.log('   supabase functions deploy chat-ai');
    console.log('\n5. Tester la fonction:');
    console.log('   supabase functions serve');
    console.log('\n6. Mettre à jour Ecran_chat_vocal.html:');
    console.log('   - Remplacer la fonction callGPTAPI par le contenu de client-migration.js');
    console.log('   - Vérifier que supabase-config.js est bien chargé');
}

// Avantages de la migration
function showMigrationBenefits() {
    console.log('\n🎯 Avantages de Supabase:');
    console.log('=========================');
    console.log('✅ Sécurité renforcée (clés API côté serveur)');
    console.log('✅ Scalabilité automatique');
    console.log('✅ Base de données intégrée');
    console.log('✅ Authentification utilisateur');
    console.log('✅ Monitoring et analytics');
    console.log('✅ Déploiement simplifié');
    console.log('✅ Pas de serveur à maintenir');
}

// Comparaison des coûts
function showCostComparison() {
    console.log('\n💰 Comparaison des coûts:');
    console.log('=========================');
    console.log('Node.js Server:');
    console.log('  - Serveur à maintenir 24/7');
    console.log('  - Coûts d\'hébergement fixes');
    console.log('  - Maintenance et mises à jour');
    console.log('\nSupabase Edge Functions:');
    console.log('  - Facturation à l\'usage');
    console.log('  - Pas de serveur à maintenir');
    console.log('  - Mises à jour automatiques');
    console.log('  - Plan gratuit généreux');
}

// Fonction principale
function main() {
    const hasSupabaseCLI = checkSupabaseCLI();
    const hasCorrectStructure = checkFileStructure();
    
    if (hasCorrectStructure) {
        createClientMigration();
        showDeploymentInstructions();
        showMigrationBenefits();
        showCostComparison();
        
        console.log('\n🎉 Migration préparée avec succès!');
        console.log('📚 Consultez la documentation: https://supabase.com/docs/guides/functions');
        
        if (!hasSupabaseCLI) {
            console.log('\n⚠️  N\'oubliez pas d\'installer Supabase CLI avant de continuer.');
        }
    } else {
        console.log('\n❌ Structure de fichiers incomplète. Vérifiez les fichiers manquants.');
    }
}

// Exécuter le script
if (require.main === module) {
    main();
}

module.exports = {
    checkSupabaseCLI,
    checkFileStructure,
    createClientMigration
};