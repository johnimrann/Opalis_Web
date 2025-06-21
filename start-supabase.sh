#!/bin/bash

# Script de démarrage rapide pour Supabase - Opalis Web
# Ce script automatise le processus de démarrage et de configuration

set -e  # Arrêter en cas d'erreur

echo "🚀 Démarrage de Supabase pour Opalis Web"
echo "==========================================="

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonction pour afficher des messages colorés
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Vérifier si Supabase CLI est installé
check_supabase_cli() {
    if ! command -v supabase &> /dev/null; then
        print_error "Supabase CLI n'est pas installé"
        echo "Installation requise: npm install -g supabase"
        echo "Ou visitez: https://supabase.com/docs/guides/cli"
        exit 1
    fi
    print_success "Supabase CLI détecté"
}

# Vérifier si Docker est en cours d'exécution
check_docker() {
    if ! docker info &> /dev/null; then
        print_error "Docker n'est pas en cours d'exécution"
        echo "Veuillez démarrer Docker Desktop et réessayer"
        exit 1
    fi
    print_success "Docker est en cours d'exécution"
}

# Initialiser Supabase si nécessaire
init_supabase() {
    if [ ! -f "supabase/config.toml" ]; then
        print_status "Initialisation de Supabase..."
        supabase init
        print_success "Supabase initialisé"
    else
        print_status "Supabase déjà initialisé"
    fi
}

# Démarrer Supabase
start_supabase() {
    print_status "Démarrage de Supabase..."
    
    # Vérifier si Supabase est déjà en cours d'exécution
    if supabase status &> /dev/null; then
        print_warning "Supabase est déjà en cours d'exécution"
        supabase status
    else
        supabase start
        print_success "Supabase démarré avec succès"
    fi
}

# Vérifier la configuration des secrets
check_secrets() {
    print_status "Vérification des secrets..."
    
    if supabase secrets list | grep -q "OPENAI_API_KEY"; then
        print_success "Clé API OpenAI configurée"
    else
        print_warning "Clé API OpenAI non configurée"
        echo "Pour configurer votre clé API OpenAI:"
        echo "supabase secrets set OPENAI_API_KEY=sk-your-key-here"
    fi
}

# Déployer les fonctions
deploy_functions() {
    if [ "$1" = "--deploy" ]; then
        print_status "Déploiement des fonctions Edge..."
        supabase functions deploy chat-ai
        print_success "Fonction chat-ai déployée"
    else
        print_status "Pour déployer les fonctions: ./start-supabase.sh --deploy"
    fi
}

# Afficher les informations de connexion
show_info() {
    echo ""
    echo "📊 Informations de connexion:"
    echo "============================="
    
    # Obtenir le statut de Supabase
    STATUS_OUTPUT=$(supabase status 2>/dev/null || echo "Erreur lors de la récupération du statut")
    
    if [[ $STATUS_OUTPUT == *"API URL"* ]]; then
        API_URL=$(echo "$STATUS_OUTPUT" | grep "API URL" | awk '{print $3}')
        ANON_KEY=$(echo "$STATUS_OUTPUT" | grep "anon key" | awk '{print $3}')
        STUDIO_URL=$(echo "$STATUS_OUTPUT" | grep "Studio URL" | awk '{print $3}')
        
        echo "🌐 API URL: $API_URL"
        echo "🔑 Anon Key: ${ANON_KEY:0:20}..."
        echo "🎨 Studio: $STUDIO_URL"
        echo "🚀 Application: http://localhost:3000"
        echo "⚡ Edge Functions: $API_URL/functions/v1/chat-ai"
    else
        print_error "Impossible de récupérer les informations de connexion"
        echo "Exécutez 'supabase status' pour voir les détails"
    fi
}

# Fonction de test
test_function() {
    if [ "$1" = "--test" ]; then
        print_status "Test de la fonction Edge..."
        
        # Obtenir l'URL et la clé
        STATUS_OUTPUT=$(supabase status 2>/dev/null)
        API_URL=$(echo "$STATUS_OUTPUT" | grep "API URL" | awk '{print $3}')
        ANON_KEY=$(echo "$STATUS_OUTPUT" | grep "anon key" | awk '{print $3}')
        
        if [ -n "$API_URL" ] && [ -n "$ANON_KEY" ]; then
            curl -X POST "$API_URL/functions/v1/chat-ai" \
                -H "Authorization: Bearer $ANON_KEY" \
                -H "Content-Type: application/json" \
                -d '{
                    "messages": [
                        {"role": "user", "content": "Bonjour, test de connexion"}
                    ],
                    "sessionId": "test-session"
                }' | jq .
        else
            print_error "Impossible de récupérer les informations de connexion pour le test"
        fi
    fi
}

# Fonction d'aide
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  --deploy    Déployer les fonctions Edge après le démarrage"
    echo "  --test      Tester la fonction chat-ai après le démarrage"
    echo "  --help      Afficher cette aide"
    echo ""
    echo "Exemples:"
    echo "  $0                    # Démarrage simple"
    echo "  $0 --deploy          # Démarrage + déploiement"
    echo "  $0 --test            # Démarrage + test"
    echo "  $0 --deploy --test   # Démarrage + déploiement + test"
}

# Fonction principale
main() {
    # Vérifier les arguments
    if [[ "$1" == "--help" ]]; then
        show_help
        exit 0
    fi
    
    # Vérifications préalables
    check_supabase_cli
    check_docker
    
    # Initialisation et démarrage
    init_supabase
    start_supabase
    
    # Configuration
    check_secrets
    
    # Déploiement si demandé
    deploy_functions "$1"
    
    # Test si demandé
    test_function "$2"
    
    # Afficher les informations
    show_info
    
    echo ""
    print_success "Supabase est prêt pour Opalis Web !"
    echo "📚 Documentation: README-SUPABASE.md"
    echo "🛠️  Pour arrêter: supabase stop"
    echo "📊 Pour voir les logs: supabase functions logs chat-ai"
}

# Exécuter la fonction principale avec tous les arguments
main "$@"