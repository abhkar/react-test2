import { useState, useRef, useEffect } from "react";
import { useAuth } from "../AuthContext";

export default function UserMenu({ accent, onOpenSubscription }) {
  const { user, isPremium, streak, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const initials = user?.displayName
    ? user.displayName.slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || "?";

  return (
    <div className="user-menu-wrap" ref={menuRef}>
      <button
        className="avatar-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label="Account menu"
        style={{ background: `${accent}22`, borderColor: `${accent}44`, color: accent }}
      >
        {user?.photoURL ? (
          <img src={user.photoURL} alt="" className="avatar-photo" referrerPolicy="no-referrer" />
        ) : (
          <span className="avatar-initials">{initials}</span>
        )}
        {isPremium && <span className="avatar-premium-dot" style={{ background: accent }} />}
      </button>

      {open && (
        <div className="user-dropdown fade-in-fast">
          <div className="dropdown-user-info">
            <span className="dropdown-name">{user?.displayName || user?.email}</span>
            {isPremium && (
              <span className="dropdown-premium-badge" style={{ color: accent }}>✦ Premium</span>
            )}
          </div>

          {streak > 0 && (
            <div className="dropdown-streak">
              <span className="streak-fire">🔥</span>
              <span className="streak-count">{streak}-day streak</span>
            </div>
          )}

          <div className="dropdown-divider" />

          {!isPremium && (
            <button
              className="dropdown-item dropdown-upgrade"
              onClick={() => { setOpen(false); onOpenSubscription(); }}
              style={{ color: accent }}
            >
              ✦ Upgrade to Premium
            </button>
          )}

          <button
            className="dropdown-item"
            onClick={() => { setOpen(false); logout(); }}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
