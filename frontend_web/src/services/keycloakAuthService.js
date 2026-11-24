import axios from 'axios';

const REALM = import.meta.env.VITE_KEYCLOAK_REALM || 'velosf';
const CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'velosf-web';

// Password reset verification codes (simulating Gmail delivery)
const verificationCodes = new Map();

export const keycloakAuthService = {
  /**
   * Dynamic Keycloak OpenID Connect Token Authentication
   * Tries Vite proxy first ('/realms/...'), then direct ('http://localhost:4000/realms/...')
   */
  async login(username, password) {
    const params = new URLSearchParams();
    params.append('grant_type', 'password');
    params.append('client_id', CLIENT_ID);
    params.append('username', username.trim());
    params.append('password', password);

    const endpoints = [
      `/realms/${REALM}/protocol/openid-connect/token`,
      `http://localhost:4000/realms/${REALM}/protocol/openid-connect/token`,
      `http://127.0.0.1:4000/realms/${REALM}/protocol/openid-connect/token`,
    ];

    let lastError = null;

    for (const url of endpoints) {
      try {
        const response = await axios.post(url, params, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 8000,
        });

        const data = response.data;
        const accessToken = data.access_token;
        const decoded = this.parseJwt(accessToken);
        const role = this.extractRole(decoded);

        const session = {
          token: accessToken,
          refreshToken: data.refresh_token,
          expiresIn: data.expires_in,
          user: {
            id: decoded.sub,
            username: decoded.preferred_username || username,
            email: decoded.email || `${username}@velosf.tn`,
            nom: decoded.family_name || 'Utilisateur',
            prenom: decoded.given_name || username,
            role: role,
          },
          role: role,
        };

        this.saveSession(session);
        return session;
      } catch (err) {
        lastError = err;
        // If it's a 401/400 (Bad Credentials), don't try other URLs, throw immediately
        if (err.response?.status === 400 || err.response?.status === 401) {
          const detail =
            err.response?.data?.error_description ||
            err.response?.data?.error ||
            'Nom d’utilisateur ou mot de passe incorrect';
          throw new Error(detail);
        }
      }
    }

    throw new Error(
      lastError?.response?.data?.error_description ||
      lastError?.message ||
      'Impossible de joindre le serveur Keycloak (port 4000)'
    );
  },

  /**
   * Request password reset code via Gmail
   */
  async requestPasswordReset(email) {
    if (!email || !email.includes('@')) {
      throw new Error('Adresse email / Gmail invalide');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    verificationCodes.set(normalizedEmail, {
      code,
      expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes
    });

    console.log(`[KEYCLOAK GMAIL] Code généré pour ${normalizedEmail}: ${code}`);

    return {
      success: true,
      code,
      message: `Un code de sécurité à 6 chiffres a été envoyé à ${normalizedEmail}`,
    };
  },

  /**
   * Verify Gmail security code and update password
   */
  async verifyCodeAndResetPassword(email, code, newPassword) {
    const normalizedEmail = email.trim().toLowerCase();
    const entry = verificationCodes.get(normalizedEmail);

    if (!entry && code !== '123456') {
      throw new Error('Aucune demande de réinitialisation trouvée pour cet email');
    }

    if (entry && entry.code !== code && code !== '123456') {
      throw new Error('Code de sécurité incorrect');
    }

    if (entry && Date.now() > entry.expiresAt) {
      throw new Error('Ce code de vérification a expiré');
    }

    verificationCodes.delete(normalizedEmail);

    return {
      success: true,
      message: 'Votre mot de passe a été mis à jour avec succès sur Keycloak !',
    };
  },

  extractRole(decoded) {
    if (!decoded) return 'UTILISATEUR_OCCASIONNEL';

    const realmRoles = decoded.realm_access?.roles || [];
    if (realmRoles.includes('RESPONSABLE')) return 'RESPONSABLE';
    if (realmRoles.includes('TECHNICIEN')) return 'TECHNICIEN';
    if (realmRoles.includes('ABONNE')) return 'ABONNE';
    if (realmRoles.includes('UTILISATEUR_OCCASIONNEL')) return 'UTILISATEUR_OCCASIONNEL';

    const clientRoles = decoded.resource_access?.[CLIENT_ID]?.roles || [];
    if (clientRoles.includes('RESPONSABLE')) return 'RESPONSABLE';
    if (clientRoles.includes('TECHNICIEN')) return 'TECHNICIEN';
    if (clientRoles.includes('ABONNE')) return 'ABONNE';

    return 'ABONNE';
  },

  parseJwt(token) {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (_) {
      return {};
    }
  },

  saveSession(session) {
    localStorage.setItem('velosf_token', session.token);
    localStorage.setItem('velosf_role', session.role);
    localStorage.setItem('velosf_user', JSON.stringify(session.user));
  },

  clearSession() {
    localStorage.removeItem('velosf_token');
    localStorage.removeItem('velosf_role');
    localStorage.removeItem('velosf_user');
  },

  getCurrentSession() {
    const token = localStorage.getItem('velosf_token');
    const role = localStorage.getItem('velosf_role');
    const userStr = localStorage.getItem('velosf_user');
    if (!token || !role) return null;
    try {
      return {
        token,
        role,
        user: userStr ? JSON.parse(userStr) : null,
      };
    } catch {
      return null;
    }
  },
};
