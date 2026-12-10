import { useEffect } from "react";
import { Link } from "react-router-dom";

export default function WelcomePage() {
  useEffect(() => {
    document.body.classList.add("landing-body");
    return () => document.body.classList.remove("landing-body");
  }, []);

  return (
    <div>
      <section id="hero" className="hero-section">
        <div className="welcome-page">
          <div className="welcome-content">
            <div className="welcome-logo">
              Expense<span>Guard</span>
            </div>

            <div className="welcome-text">
              <p className="small-title">SMART EXPENSE MANAGEMENT</p>
              <h1>
                Welcome to
                <br />
                <span>ExpenseGuard</span>
              </h1>
              <p className="description">
                Take control of your spending, track your recurring expenses and
                detect unusual transactions with statistical precision.
              </p>

              <div className="features">
                <div className="feature">
                  <span>✓</span> Track your recurring expenses
                </div>
                <div className="feature">
                  <span>✓</span> Analyze category spending patterns
                </div>
                <div className="feature">
                  <span>✓</span> Detect statistical spending anomalies
                </div>
              </div>

              <Link to="/signup" className="get-started-btn">
                <span>Get Started →</span>
              </Link>

              <p className="signin-text">
                Already have an account? <Link to="/signin">Sign In</Link>
              </p>
            </div>
          </div>

          <div className="welcome-visual">
            <div className="visual-card">
              <div className="visual-header">
                <span>Expense Overview</span>
                <span className="green-dot">● LIVE ENGINE</span>
              </div>

              <div className="visual-amount">₹24,850</div>
              <p>Total monitored monthly spending</p>

              <div className="fake-chart">
                <div style={{ height: "35%" }} title="Utilities: ₹1,250" />
                <div style={{ height: "55%" }} title="Groceries: ₹4,500" />
                <div style={{ height: "40%" }} title="Dining: ₹2,100" />
                <div style={{ height: "75%" }} title="Subscriptions: ₹3,200" />
                <div style={{ height: "50%" }} title="Shopping: ₹3,800" />
                <div style={{ height: "90%" }} title="Spike Flagged: ₹15,500" />
                <div style={{ height: "65%" }} title="Transportation: ₹2,400" />
              </div>

              <div className="visual-stats">
                <div>
                  <strong>42</strong>
                  <span>Transactions</span>
                </div>
                <div>
                  <strong style={{ color: "#fbbf24" }}>3</strong>
                  <span>Anomalies</span>
                </div>
                <div>
                  <strong>₹592</strong>
                  <span>Average</span>
                </div>
              </div>
            </div>

            <div className="floating-card">
              ⚠️
              <div>
                <strong>Anomaly Detected</strong>
                <span>Unusual spending spike found</span>
              </div>
            </div>
          </div>
        </div>

        <a
          href="#about-site"
          className="hero-scroll-indicator"
          aria-label="Scroll to features"
        >
          <span className="mouse-icon">
            <span className="mouse-dot" />
          </span>
          <span>Explore Features</span>
        </a>
      </section>

      <div className="lighting-divider" />

      <section id="about-site" className="landing-section">
        <div className="section-container">
          <div className="section-header">
            <div className="section-badge">✨ CORE CAPABILITIES</div>
            <h2>Engineered for Financial Clarity</h2>
            <p>
              ExpenseGuard pairs cloud persistence with real-time statistical
              anomaly detection to surface spending outliers automatically.
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="f-icon">📊</div>
              <h3>Category Intelligence</h3>
              <p>
                Automatically organize expenses by category with MongoDB-backed
                budgets, spending distribution charts, and insights.
              </p>
            </div>
            <div className="feature-card">
              <div className="f-icon">⚡</div>
              <h3>Real-Time Anomaly Engine</h3>
              <p>
                Evaluates Z-score deviations and baseline multipliers on every
                transaction mutation and syncs alerts via Server-Sent Events.
              </p>
            </div>
            <div className="feature-card">
              <div className="f-icon">🔒</div>
              <h3>Firebase + MongoDB Atlas</h3>
              <p>
                Authenticated by Firebase ID tokens verified server-side, keeping
                every user’s records strictly isolated by verified UID.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
