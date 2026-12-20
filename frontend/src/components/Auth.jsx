import { createContext, useContext, useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "https://d2qe55m16igkqi.cloudfront.net"; 
                                    //change to "http://localhost:3000" for local testing
                                    //change to "https://d2qe55m16igkqi.cloudfront.net" for production deployment

const AuthContext = createContext({ user: null, loading: true });

export const authHeader = () => {
  const t = sessionStorage.getItem("gh_token");
  return t ? { Authorization: `Bearer ${t}` } : {};
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);      // { login } when signed in, otherwise null
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Capture the token the backend puts in the URL after sign-in
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("token");
    if (token) {
      sessionStorage.setItem("gh_token", token);
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    if (!sessionStorage.getItem("gh_token")) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/api/auth/me`, { headers: authHeader() })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        setUser(me);
        if (!me) sessionStorage.removeItem("gh_token");
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = () => {
    const returnTo = `${window.location.pathname}${window.location.search}`;
    const params = new URLSearchParams({ returnTo });
    window.location.href = `${API_URL}/api/auth/github/login?${params}`;
  };

  const logout = () => {
    sessionStorage.removeItem("gh_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// True only when signed in AND the profile being viewed is theirs
// Allows user to edit ONlY if they are LOGGED IN and HAS THE SAME NAME
export function useCanEdit(profileUsername) {
  const { user } = useAuth();
  return !!user && !!profileUsername &&
    user.login.toLowerCase() === String(profileUsername).toLowerCase();
}