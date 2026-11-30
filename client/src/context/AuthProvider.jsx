import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContext';
import { authApi, tokenStorage, setUnauthorizedHandler } from '../services/api';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token exists we must verify it before deciding whether the user is logged in
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStorage.get()) return undefined;

    let ignore = false;
    authApi
      .me()
      .then((res) => { if (!ignore) setUser(res.data.data.user); })
      .catch(() => { tokenStorage.clear(); })
      .finally(() => { if (!ignore) setLoading(false); });

    return () => { ignore = true; };
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    const { token, user: loggedInUser } = res.data.data;
    tokenStorage.set(token);
    setUser(loggedInUser);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}