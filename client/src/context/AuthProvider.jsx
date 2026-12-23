import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthContext } from "./authContext.js";
import { getCurrentUser, loginStudent, logoutStudent } from "../services/authService.js";

// Holds the signed-in student's safe profile. The login token lives only in an HTTP-only
// cookie that JavaScript cannot read, so nothing secret is stored in the browser here.
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const startedRef = useRef(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await getCurrentUser();
      setUser(data.user);
      return data.user;
    } catch {
      // A 401 simply means nobody is signed in.
      setUser(null);
      return null;
    }
  }, []);

  // Check the session once when the app starts. The ref stops React's development
  // double-run from sending the request twice.
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const data = await loginStudent(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await logoutStudent();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, logout, refreshUser }),
    [user, loading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}