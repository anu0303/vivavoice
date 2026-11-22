// Makes the logged-in user available to every screen.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { watchUser } from '../services/auth';

const AuthContext = createContext({ user: null, setUser: () => {}, loading: true });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = watchUser((u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return <AuthContext.Provider value={{ user, setUser, loading }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
