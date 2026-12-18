import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  bootstrapAdmin,
  fetchBootstrapStatus,
  loginUser,
  registerUser,
} from '../services/authService.js';
import { setApiAuthToken, setUnauthorizedHandler } from '../services/api.js';
import { extractApiError } from '../utils/formatters.js';

const AuthContext = createContext(null);

export function AuthProvider({ children, initialAuth = null }) {
  const [token, setToken] = useState(initialAuth?.token || null);
  const [user, setUser] = useState(initialAuth?.user || null);
  const [hasAdmin, setHasAdmin] = useState(
    initialAuth?.hasAdmin !== undefined ? initialAuth.hasAdmin : true
  );
  const [checkingBootstrap, setCheckingBootstrap] = useState(!initialAuth);
  const [bootstrapError, setBootstrapError] = useState(null);

  const applySession = useCallback((nextToken, nextUser) => {
    setApiAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    setApiAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshBootstrapStatus = useCallback(async () => {
    setCheckingBootstrap(true);
    setBootstrapError(null);
    try {
      const data = await fetchBootstrapStatus();
      setHasAdmin(Boolean(data?.hasAdmin));
    } catch (err) {
      setBootstrapError(
        extractApiError(err, 'Unable to verify authentication service status')
      );
    } finally {
      setCheckingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    if (initialAuth?.token) {
      setApiAuthToken(initialAuth.token);
    }
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [initialAuth]);

  useEffect(() => {
    if (!initialAuth) {
      refreshBootstrapStatus();
    }
  }, [initialAuth, refreshBootstrapStatus]);

  const login = useCallback(
    async (credentials) => {
      const data = await loginUser(credentials);
      applySession(data.token, data.user);
      return data.user;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await registerUser(payload);
      applySession(data.token, data.user);
      return data.user;
    },
    [applySession]
  );

  const bootstrapFirstAdmin = useCallback(
    async (payload) => {
      const data = await bootstrapAdmin(payload);
      applySession(data.token, data.user);
      setHasAdmin(true);
      return data.user;
    },
    [applySession]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      hasAdmin,
      checkingBootstrap,
      bootstrapError,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'Admin',
      login,
      register,
      bootstrapFirstAdmin,
      logout,
      refreshBootstrapStatus,
    }),
    [
      token,
      user,
      hasAdmin,
      checkingBootstrap,
      bootstrapError,
      login,
      register,
      bootstrapFirstAdmin,
      logout,
      refreshBootstrapStatus,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
