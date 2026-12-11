import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

export default function WelcomePage() {
  const pageRef = useRef(null);

  useEffect(() => {
    document.body.classList.add("landing-body");
    return () => document.body.classList.remove("landing-body");
  }, []);

  useEffect(() => {
    const container = pageRef.current;
    if (!container) return undefined;

    const scrollElements = container.querySelectorAll(".scroll-hidden");
    if (!("IntersectionObserver" in window)) {
      scrollElements.forEach((el) => el.classList.add("scroll-show"));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries, observerInstance) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("scroll-show");
            observerInstance.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px" }
    );

    scrollElements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={pageRef}>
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
          <div className="section-header scroll-hidden">
            <div className="section-badge">✨ CORE CAPABILITIES</div>
            <h2>
              Next-Generation <span>Expense Intelligence</span>
            </h2>
            <p>
              ExpenseGuard combines automated expense tracking with continuous
              statistical anomaly detection to protect your budget in real time.
            </p>
          </div>

          <div className="features-grid">
            <div className="feature-card scroll-hidden delay-1">
              <div className="feature-icon-wrapper">📈</div>
              <h3>Statistical Outlier Engine</h3>
              <p>
                Calculates Category Mean and Standard Deviation on the CE2 server
                to score every transaction with a verified Z-score and Pattern
                Ratio, automatically highlighting High &amp; Medium risk spikes.
              </p>
              <div className="feature-tag">⚡ Z-Score &amp; Pattern Ratio Math</div>
            </div>

            <div className="feature-card scroll-hidden delay-2">
              <div className="feature-icon-wrapper">🔄</div>
              <h3>Recurring Expense Interceptor</h3>
              <p>
                Tracks regular monthly bills, utilities, and subscriptions across
                your synced ledger to help catch silent bill increases, double
                billings, and sudden spending surges.
              </p>
              <div className="feature-tag">🛡️ Subscription Creep Defense</div>
            </div>

            <div className="feature-card scroll-hidden delay-3">
              <div className="feature-icon-wrapper">🔒</div>
              <h3>Firebase Auth &amp; Cloud Sync</h3>
              <p>
                Authenticated by Firebase ID tokens verified server-side, storing
                your financial ledger in MongoDB Atlas with strict per-user UID
                isolation across sessions.
              </p>
              <div className="feature-tag">🔐 Verified UID Isolation</div>
            </div>

            <div className="feature-card scroll-hidden delay-1">
              <div className="feature-icon-wrapper">🎯</div>
              <h3>Dynamic Category Budgets</h3>
              <p>
                Set monthly category spending caps backed by MongoDB Atlas with
                visual progress gauges and automated threshold indicators before
                your budget is exceeded.
              </p>
              <div className="feature-tag">📊 Real-Time Spending Gauges</div>
            </div>

            <div className="feature-card scroll-hidden delay-2">
              <div className="feature-icon-wrapper">📑</div>
              <h3>Universal CSV Statement Import</h3>
              <p>
                Upload your bank CSV statements in Transactions. Built-in header
                parsing maps date, description, category, and monetary amounts
                into batch-synced cloud records.
              </p>
              <div className="feature-tag">⚡ Batch CSV Import</div>
            </div>

            <div className="feature-card scroll-hidden delay-3">
              <div className="feature-icon-wrapper">🚨</div>
              <h3>Dedicated Anomaly Center</h3>
              <p>
                Review flagged unusual transactions synced over Server-Sent
                Events in a centralized hub with transparent Z-score and ratio
                breakdowns explaining each alert.
              </p>
              <div className="feature-tag">🔍 Transparent Math Explanations</div>
            </div>
          </div>
        </div>
      </section>

      <div className="lighting-divider" />

      <section id="how-it-works" className="landing-section dark-alt">
        <div className="section-container">
          <div className="section-header scroll-hidden">
            <div className="section-badge">⚙️ WORKFLOW</div>
            <h2>
              How ExpenseGuard <span>Protects You</span>
            </h2>
            <p>
              Three seamless steps to achieve total financial transparency and
              automated expense monitoring.
            </p>
          </div>

          <div className="steps-grid">
            <div className="step-card scroll-hidden delay-1">
              <div className="step-number">01</div>
              <div className="step-icon">💳</div>
              <h3>1. Log or Import Expenses</h3>
              <p>
                Quickly enter transactions through the Transactions ledger or
                upload monthly bank CSV statements for batch cloud persistence.
              </p>
            </div>

            <div className="step-card scroll-hidden delay-2">
              <div className="step-number">02</div>
              <div className="step-icon">🧮</div>
              <h3>2. Continuous Statistical Analysis</h3>
              <p>
                The centralized CE2 mathematical engine groups transactions by
                category, calculating baseline means, standard deviations, and
                risk thresholds.
              </p>
            </div>

            <div className="step-card scroll-hidden delay-3">
              <div className="step-number">03</div>
              <div className="step-icon">⚠️</div>
              <h3>3. Real-Time Anomaly Interception</h3>
              <p>
                Transactions deviating from your regular spending habits (|Z| ≥
                2.6 or Ratio ≥ 3.0 High Risk; |Z| ≥ 1.8 or Ratio ≥ 1.6 Medium
                Risk) are flagged in your Dashboard and Anomaly Center.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="lighting-divider" />

      <section id="about-us" className="landing-section">
        <div className="section-container">
          <div className="mission-box scroll-hidden">
            <div className="mission-text">
              <div className="section-badge">🛡️ OUR MISSION</div>
              <h2>
                Built to protect your budget from hidden leaks and subscription
                traps.
              </h2>
              <p>
                In a digital world filled with recurring auto-renewals,
                fluctuating utility charges, and unannounced subscription hikes,
                standard budgeting apps only tell you where your money went
                after it is gone.
              </p>
              <p>
                ExpenseGuard was engineered to change that. By pairing React,
                Firebase authentication, and server-side statistical algorithms
                backed by MongoDB Atlas, we empower you with early warnings
                before minor spending spikes compound into major financial leaks.
              </p>
            </div>

            <div className="mission-stats">
              <div className="mission-stat-item">
                <div className="mission-stat-icon">🔐</div>
                <div>
                  <div className="mission-stat-val">Firebase + Atlas</div>
                  <div className="mission-stat-sub">
                    Token-verified cloud persistence per user UID
                  </div>
                </div>
              </div>

              <div className="mission-stat-item">
                <div className="mission-stat-icon">⚡</div>
                <div>
                  <div className="mission-stat-val">Live SSE Sync</div>
                  <div className="mission-stat-sub">
                    Automatic server anomaly recalculation on changes
                  </div>
                </div>
              </div>

              <div className="mission-stat-item">
                <div className="mission-stat-icon">🎯</div>
                <div>
                  <div className="mission-stat-val">Dual-Metric Filter</div>
                  <div className="mission-stat-sub">
                    Z-Score standard deviation + Pattern deviation ratio
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="lighting-divider" />

      <section className="landing-cta-section">
        <div className="section-container">
          <div className="cta-banner scroll-hidden">
            <h2>Take control of your spending today.</h2>
            <p>
              Join ExpenseGuard to monitor recurring bills, eliminate hidden
              subscription traps, and protect your budget with statistical anomaly
              detection.
            </p>

            <div className="cta-actions">
              <Link to="/signup" className="cta-btn-primary">
                <span>Create Free Account →</span>
              </Link>
              <Link to="/signin" className="cta-btn-secondary">
                <span>Sign In to Portal</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="footer-top">
          <div className="footer-brand">
            <a href="#hero" className="landing-logo">
              Expense<span>Guard</span>
            </a>
            <p>
              Smart recurring expense tracking and automated statistical anomaly
              detection platform. Built for modern financial transparency.
            </p>
          </div>

          <div className="footer-col">
            <h4>Navigation</h4>
            <ul>
              <li>
                <a href="#hero">Home</a>
              </li>
              <li>
                <a href="#about-site">Features</a>
              </li>
              <li>
                <a href="#how-it-works">How It Works</a>
              </li>
              <li>
                <a href="#about-us">Our Mission</a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Account</h4>
            <ul>
              <li>
                <Link to="/signin">Sign In</Link>
              </li>
              <li>
                <Link to="/signup">Create Account</Link>
              </li>
              <li>
                <Link to="/admin">Admin Portal</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Architecture</h4>
            <ul>
              <li>
                <a href="#about-site">Firebase Authentication</a>
              </li>
              <li>
                <a href="#about-us">MongoDB Atlas Persistence</a>
              </li>
              <li>
                <a href="#how-it-works">Z-Score &amp; Ratio Engine</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>&copy; 2026 ExpenseGuard. All rights reserved.</div>
          <div>
            <Link to="/signin">Staff &amp; Admin Access</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
