import { useAuth } from "../AuthContext";

const FREE_FEATURES = [
  "One story every day",
  "Word-by-word reveal animation",
  "Reading countdown timer",
  "Mood-matched themes",
];

const PREMIUM_FEATURES = [
  "Everything in Free",
  "Full story archive (all past stories)",
  "Reading streak tracking",
  "Exclusive bonus stories",
  "Priority access to new genres",
];

export default function SubscriptionModal({ onClose, accent, onAuthNeeded }) {
  const { user, isPremium, isConfigured } = useAuth();
  const stripeLink = import.meta.env.VITE_STRIPE_PAYMENT_LINK;

  function handleGetPremium() {
    if (!user) {
      onClose();
      onAuthNeeded();
      return;
    }
    if (!stripeLink) {
      alert("Stripe payment link not configured. Add VITE_STRIPE_PAYMENT_LINK to your .env file.");
      return;
    }
    // Append success redirect param so Stripe returns user to app
    const url = new URL(stripeLink);
    url.searchParams.set("prefilled_email", user.email || "");
    window.location.href = url.toString();
  }

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal sub-modal fade-in" style={{ "--modal-accent": accent }}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="sub-header">
          <div className="sub-sparkle">✦</div>
          <h2 className="sub-title">Upgrade to Premium</h2>
          <p className="sub-sub">Unlock the full reading experience</p>
        </div>

        {isPremium && (
          <div className="premium-active-banner" style={{ borderColor: `${accent}44`, background: `${accent}11` }}>
            <span style={{ color: accent }}>✓</span>
            <span>You're on Premium — enjoy all features!</span>
          </div>
        )}

        <div className="pricing-cards">
          {/* Free */}
          <div className="pricing-card">
            <div className="pricing-card-header">
              <span className="plan-name">Free</span>
              <div className="plan-price">
                <span className="price-amount">$0</span>
                <span className="price-period">forever</span>
              </div>
            </div>
            <ul className="feature-list">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="feature-item">
                  <span className="feature-check">✓</span>
                  {f}
                </li>
              ))}
            </ul>
            <div className="current-plan-tag">Your current plan</div>
          </div>

          {/* Premium */}
          <div className="pricing-card premium-card" style={{ "--card-accent": accent, borderColor: `${accent}55` }}>
            <div className="premium-card-glow" style={{ background: accent }} />
            <div className="pricing-card-header">
              <div className="plan-name-row">
                <span className="plan-name">Premium</span>
                <span className="popular-tag" style={{ background: accent }}>Popular</span>
              </div>
              <div className="plan-price">
                <span className="price-amount">$4.99</span>
                <span className="price-period">/ month</span>
              </div>
              <span className="price-yearly">or $39 / year — save 35%</span>
            </div>
            <ul className="feature-list">
              {PREMIUM_FEATURES.map((f) => (
                <li key={f} className="feature-item" style={{ color: "rgba(255,255,255,0.85)" }}>
                  <span className="feature-check" style={{ color: accent }}>✓</span>
                  {f}
                </li>
              ))}
            </ul>

            {isPremium ? (
              <button className="sub-cta-btn sub-cta-active" style={{ borderColor: accent, color: accent }} disabled>
                ✓ Active
              </button>
            ) : (
              <button
                className="sub-cta-btn"
                onClick={handleGetPremium}
                style={{ background: accent }}
                disabled={!isConfigured && !stripeLink}
              >
                {user ? "Get Premium" : "Sign in to Subscribe"}
                <span className="btn-arrow">→</span>
              </button>
            )}
          </div>
        </div>

        <p className="sub-footer">
          Payments handled securely by Stripe. Cancel anytime.
        </p>
      </div>
    </div>
  );
}
