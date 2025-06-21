// Configuration Supabase centralisée
const SUPABASE_CONFIG = {
  url: 'https://agqtexcvpoqewvhhtayg.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFncXRleGN2cG9xZXd2aGh0YXlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDUxMDg0MjUsImV4cCI6MjA2MDY4NDQyNX0.GjNAsRb3t-iw1lj9rDlRR_f0g0cHUrFSRCa3tr5EAys'
};

// Initialiser Supabase
const supabase = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);

// Fonctions utilitaires pour l'authentification
const AuthUtils = {
  // Vérifier si l'utilisateur est connecté
  async isLoggedIn() {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session;
  },
  
  // Obtenir l'utilisateur actuel
  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },
  
  // Déconnexion
  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      window.location.href = 'Ecran_de_connexion.html';
    }
    return { error };
  },
  
  // Vérifier si c'est la première connexion
  async isFirstLogin(userId) {
    try {
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('profile_completed, created_at')
        .eq('id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Erreur lors de la vérification du profil:', error);
        return true; // Considérer comme première connexion en cas d'erreur
      }
      
      return !profile || !profile.profile_completed;
    } catch (error) {
      console.error('Erreur lors de la vérification de la première connexion:', error);
      return true; // Considérer comme première connexion en cas d'erreur
    }
  },
  
  // Marquer la première connexion comme effectuée
  async markFirstLoginComplete(userId) {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({
          profile_completed: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);
      
      if (error) {
        console.error('Erreur lors de la mise à jour du profil:', error);
      }
      
      return { error };
    } catch (error) {
      console.error('Erreur lors du marquage de la première connexion:', error);
      return { error };
    }
  },
  
  // Rediriger selon le statut de l'utilisateur
  async redirectBasedOnUserStatus() {
    const user = await this.getCurrentUser();
    
    if (!user) {
      // Seulement rediriger vers la connexion si on n'y est pas déjà
      if (!window.location.pathname.includes('Ecran_de_connexion.html')) {
        window.location.href = 'Ecran_de_connexion.html';
      }
      return;
    }
    
    const isFirst = await this.isFirstLogin(user.id);
    
    if (isFirst) {
      // Seulement rediriger vers la création de compte si on n'y est pas déjà
      if (!window.location.pathname.includes('Ecran_création_compte.html')) {
        window.location.href = 'Ecran_daccueil.html'; // Rediriger vers l'accueil même si le profil n'est pas complété
      }
    } else {
      // Seulement rediriger vers l'accueil si on n'y est pas déjà
      if (!window.location.pathname.includes('Ecran_daccueil.html')) {
        window.location.href = 'Ecran_daccueil.html';
      }
    }
  }
};

// Fonctions utilitaires pour l'interface utilisateur
const UIUtils = {
  // Afficher un message
  showMessage(containerId, message, type = 'error') {
    const container = document.getElementById(containerId);
    if (container) {
      container.style.display = 'block';
      container.className = `px-4 ${type}-message`;
      container.textContent = message;
      container.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  },
  
  // Masquer un message
  hideMessage(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
      container.style.display = 'none';
    }
  },
  
  // Valider un email
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },
  
  // Gérer l'état de chargement d'un bouton
  setButtonLoading(buttonId, isLoading, loadingText = 'Chargement...', originalText = '') {
    const button = document.getElementById(buttonId);
    if (button) {
      if (isLoading) {
        button.innerHTML = `<span class="truncate">${loadingText}</span>`;
        button.disabled = true;
      } else {
        button.innerHTML = `<span class="truncate">${originalText}</span>`;
        button.disabled = false;
      }
    }
  }
};

// Gestionnaire d'erreurs Supabase
const ErrorHandler = {
  // Traduire les erreurs Supabase en français
  getErrorMessage(error) {
    if (!error || !error.message) {
      return 'Une erreur inconnue est survenue';
    }
    
    const message = error.message.toLowerCase();
    
    if (message.includes('invalid login credentials')) {
      return 'Email ou mot de passe incorrect';
    }
    
    if (message.includes('email not confirmed')) {
      return 'Veuillez confirmer votre email avant de vous connecter';
    }
    
    if (message.includes('user already registered')) {
      return 'Cette adresse email est déjà utilisée';
    }
    
    if (message.includes('invalid email')) {
      return 'Adresse email invalide';
    }
    
    if (message.includes('password should be at least')) {
      return 'Le mot de passe doit contenir au moins 6 caractères';
    }
    
    if (message.includes('weak password')) {
      return 'Le mot de passe est trop faible';
    }
    
    if (message.includes('too many requests')) {
      return 'Trop de tentatives. Veuillez réessayer plus tard';
    }
    
    if (message.includes('network')) {
      return 'Problème de connexion réseau. Vérifiez votre connexion internet';
    }
    
    // Retourner le message d'erreur original si aucune traduction n'est trouvée
    return error.message;
  }
};

// Exporter pour utilisation globale
window.AuthUtils = AuthUtils;
window.UIUtils = UIUtils;
window.ErrorHandler = ErrorHandler;
window.supabase = supabase;

console.log('Configuration Supabase chargée avec succès');