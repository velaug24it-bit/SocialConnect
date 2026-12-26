import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import {
  authAPI,
  getStoredToken,
  registerUnauthorizedHandler,
  setStoredToken,
} from '../services/api';

const AuthContext = createContext(null);

const THEME_KEY = 'sc_theme';

const AVATAR_COLORS = [
  '#2563EB',
  '#7C3AED',
  '#0891B2',
  '#059669',
  '#D97706',
  '#DC2626',
  '#4F46E5',
  '#0D9488',
];

export const getAvatarMeta = (username = 'User') => {
  const clean = (username || 'User').trim();
  const initials = clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  return { initials, color };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleUnauthorized = useCallback(() => {
    setUser(null);
    setStoredToken(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleUnauthorized);
    return () => registerUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  // Hydrate authenticated session on initial load
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      const token = getStoredToken();
      if (!token) {
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const data = await authAPI.getMe();
        if (isMounted && data?.user) {
          setUser(data.user);
        }
      } catch {
        setStoredToken(null);
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const signup = useCallback(
    async (formData) => {
      const data = await authAPI.signup(formData);
      if (data.token) {
        setStoredToken(data.token);
      }
      setUser(data.user);
      showToast(`Welcome to SocialConnect, ${data.user.username}!`, 'success');
      return data;
    },
    [showToast]
  );

  const login = useCallback(
    async (formData) => {
      const data = await authAPI.login(formData);
      if (data.token) {
        setStoredToken(data.token);
      }
      setUser(data.user);
      showToast(`Welcome back, ${data.user.username}!`, 'success');
      return data;
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // Clear client state even if server logout request fails
    } finally {
      setStoredToken(null);
      setUser(null);
      showToast('You have been logged out.', 'info');
    }
  }, [showToast]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      theme,
      toggleTheme,
      signup,
      login,
      logout,
      showToast,
    }),
    [user, loading, theme, toggleTheme, signup, login, logout, showToast]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-container" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              {toast.type === 'success' && (
                <CheckCircle2 size={18} color="var(--success)" />
              )}
              {toast.type === 'error' && (
                <AlertCircle size={18} color="var(--danger)" />
              )}
              {toast.type === 'info' && (
                <Info size={18} color="var(--primary)" />
              )}
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
};
