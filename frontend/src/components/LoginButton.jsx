import { useAuth } from "./Auth.jsx";

export default function LoginButton() {
  const { user, loading, login, logout } = useAuth();

  if (loading) return null; // wait until we know whether a token is saved

  if (user) {
    return (
      <span className="d-inline-flex align-items-center gap-2 text-light">
        <span>Signed in as <strong>{user.login}</strong></span>
        <button type="button" className="btn btn-light btn-sm" onClick={logout}>
          Sign out
        </button>
      </span>
    );
  }

  return (
    <button type="button" className="btn btn-dark btn-sm" onClick={login}>
      Sign in with GitHub
    </button>
  );
}