import { useAuth } from "./Auth.jsx";

export default function LoginButton({ onSignIn, onSignOut }) {
  const { user, loading } = useAuth();

  if (loading) return null; // wait until we know whether a token is saved

  if (user) {
    return (
      <span className="nav-user-status d-inline-flex align-items-center gap-2 text-light">
        <span>Signed in as <strong>{user.login}</strong></span>
        <button type="button" className="signout-btn btn btn-sm" onClick={onSignOut}>
          Sign out
        </button>
      </span>
    );
  }

  return (
    <button type="button" className="signin-btn btn btn-sm" onClick={onSignIn}>
      Sign in with GitHub
    </button>
  );
}