import { useState } from "react";
import { useAuth } from "../AuthContext";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function AuthModal({ onClose, accent }) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, isConfigured } = useAuth();
  const [tab, setTab] = useState("signin"); // "signin" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  function friendlyError(code) {
    const map = {
      "auth/user-not-found": "No account with that email.",
      "auth/wrong-password": "Incorrect password.",
      "auth/email-already-in-use": "Email already in use.",
      "auth/weak-password": "Password should be at least 6 characters.",
      "auth/invalid-email": "Invalid email address.",
      "auth/popup-closed-by-user": "Sign-in window closed.",
      "auth/network-request-failed": "Network error — check your connection.",
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/unauthorized-domain": "This domain isn't authorized. In Firebase Console → Authentication → Settings → Authorized domains, add 'localhost'.",
      "auth/operation-not-allowed": "This sign-in method isn't enabled. Enable it in Firebase Console → Authentication → Sign-in method.",
      "auth/popup-blocked": "Popup was blocked by your browser. Allow popups for this site and try again.",
      "auth/cancelled-popup-request": "Sign-in cancelled.",
      "auth/internal-error": "Firebase internal error. Check your API key and authorized domains.",
    };
    return map[code] || `Sign-in failed (${code}). Check the browser console for details.`;
  }

  async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (e) {
      console.error("Google sign-in error:", e.code, e.message);
      setError(friendlyError(e.code));
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleEmailSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (tab === "signup") {
        await signUpWithEmail(email, password, name);
      } else {
        await signInWithEmail(email, password);
      }
      onClose();
    } catch (e) {
      console.error("Email sign-in error:", e.code, e.message);
      setError(friendlyError(e.code));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal auth-modal fade-in" style={{ "--modal-accent": accent }}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="auth-header">
          <div className="auth-logo">✦</div>
          <h2 className="auth-title">
            {tab === "signup" ? "Create your account" : "Welcome back"}
          </h2>
          <p className="auth-sub">
            {tab === "signup"
              ? "Track your streak and unlock reading history"
              : "Sign in to continue your reading journey"}
          </p>
        </div>

        {!isConfigured && (
          <div className="auth-demo-notice">
            Firebase not configured — add your keys to <code>.env</code> to enable auth.
          </div>
        )}

        <button
          className="google-btn"
          onClick={handleGoogle}
          disabled={googleLoading || !isConfigured}
        >
          {googleLoading ? (
            <span className="spinner" />
          ) : (
            <GoogleIcon />
          )}
          <span>Continue with Google</span>
        </button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <div className="auth-tabs">
          <button
            className={`auth-tab ${tab === "signin" ? "active" : ""}`}
            onClick={() => { setTab("signin"); setError(""); }}
            style={tab === "signin" ? { color: accent, borderColor: accent } : {}}
          >
            Sign In
          </button>
          <button
            className={`auth-tab ${tab === "signup" ? "active" : ""}`}
            onClick={() => { setTab("signup"); setError(""); }}
            style={tab === "signup" ? { color: accent, borderColor: accent } : {}}
          >
            Create Account
          </button>
        </div>

        <form className="auth-form" onSubmit={handleEmailSubmit}>
          {tab === "signup" && (
            <div className="field-group">
              <label className="field-label">Name</label>
              <input
                className="field-input"
                type="text"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}
          <div className="field-group">
            <label className="field-label">Email</label>
            <input
              className="field-input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className="field-group">
            <label className="field-label">Password</label>
            <input
              className="field-input"
              type="password"
              placeholder={tab === "signup" ? "At least 6 characters" : "Your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={tab === "signup" ? "new-password" : "current-password"}
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !isConfigured}
            style={{ background: accent }}
          >
            {loading ? <span className="spinner spinner-sm" /> : (tab === "signup" ? "Create Account" : "Sign In")}
          </button>
        </form>
      </div>
    </div>
  );
}
