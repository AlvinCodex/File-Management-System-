import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authApi from "../api/auth";
import * as usersApi from "../api/users";

const AuthContext = createContext(null);

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// The API sends the user without initials; we add them here
function normalizeUser(user) {
  return user ? { ...user, initials: getInitials(user.name) } : null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check for an existing session

  // On first load, ask the server who is signed in (the session lives in an httpOnly cookie)
  useEffect(() => {
    let cancelled = false;

    authApi
      .getMe()
      .then((data) => {
        if (!cancelled) setUser(normalizeUser(data.user));
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Any request that gets a 401 means the session is gone
  useEffect(() => {
    const handler = () => setUser(null);
    window.addEventListener("auth:expired", handler);
    return () => window.removeEventListener("auth:expired", handler);
  }, []);

  const login = useCallback(async (email, password, remember) => {
    const data = await authApi.login(email, password, remember);
    setUser(normalizeUser(data.user));
  }, []);

  const logout = useCallback(async () => {
    setUser(null); // sign out on screen immediately
    try {
      await authApi.logout();
    } catch {
      /* the server session expires on its own if this fails */
    }
  }, []);

  const updateProfile = useCallback(async (changes) => {
    const data = await usersApi.updateMe(changes);
    setUser(normalizeUser(data.user));
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, updateProfile }),
    [user, loading, login, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}