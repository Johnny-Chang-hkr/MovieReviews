import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../lib/axios";
import { AuthContext } from "./auth";

function readStoredUser() {
  if (!localStorage.getItem("token")) return null;
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);

  const login = useCallback((token, nextUser) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);

  // drop a stale or expired token on startup
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    api.get("/auth/me").catch((error) => {
      if (error.response?.status === 401) logout();
    });
  }, [logout]);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
