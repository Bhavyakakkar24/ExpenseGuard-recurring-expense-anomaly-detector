import { useEffect, useRef, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useExpenses } from "../context/ExpenseContext";
import { getUserInitials } from "../utils/format";

export default function AppLayout({
  title,
  subtitle,
  eyebrow,
  headerActions = null,
  showDropdown = true,
  children,
}) {
  const { user, logout } = useAuth();
  const { settings, error, sseStatus, refreshAll } = useExpenses();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("click", handleOutside);
    return () => document.removeEventListener("click", handleOutside);
  }, []);

  const displayName = settings.showName
    ? user?.name || "My Account"
    : "User";
  const displayEmail = settings.showEmail
    ? user?.email || "Not signed in"
    : "••••@••••.com";
  const initials = settings.showName ? getUserInitials(displayName) : "EG";

  async function handleLogout() {
    setDropdownOpen(false);
    await logout();
    navigate("/signin");
  }

  return (
    <div className="container">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop active"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar${sidebarOpen ? " mobile-open" : ""}`}>
        <div className="sidebar-header-row">
          <div className="logo">
            Expense<span>Guard</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            &times;
          </button>
        </div>

        <div className="menu-title">MAIN MENU</div>
        <NavLink
          to="/dashboard"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">⌂</span>
          <span>Dashboard</span>
        </NavLink>
        <NavLink
          to="/transactions"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">₹</span>
          <span>Transactions</span>
        </NavLink>
        <NavLink
          to="/anomalies"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">⚠</span>
          <span>Anomalies</span>
        </NavLink>
        <NavLink
          to="/categories"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">▣</span>
          <span>Categories</span>
        </NavLink>
        <NavLink
          to="/reports"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">▤</span>
          <span>Reports</span>
        </NavLink>

        <div className="menu-title">TOOLS</div>
        <NavLink
          to="/budgets"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">◫</span>
          <span>Budgets</span>
        </NavLink>

        <div className="menu-title">SETTINGS</div>
        <NavLink
          to="/settings"
          className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          onClick={() => setSidebarOpen(false)}
        >
          <span className="nav-icon">⚙</span>
          <span>Settings</span>
        </NavLink>
      </aside>

      <main className="main">
        <header className="header">
          <div className="header-left-wrap">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Open Navigation"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>
            <div>
              {eyebrow && <div className="eyebrow">{eyebrow}</div>}
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <span
              className={`fe-sse-pill${sseStatus === "connected" ? " connected" : ""}`}
              title={`Real-time CE2 SSE status: ${sseStatus}`}
            >
              <span>●</span>
              <span>{sseStatus === "connected" ? "Live Sync" : sseStatus}</span>
            </span>

            {headerActions}

            {showDropdown ? (
              <div
                ref={dropdownRef}
                className={`profile-wrapper${dropdownOpen ? " open" : ""}`}
              >
                <button
                  type="button"
                  className="profile"
                  onClick={() => setDropdownOpen((v) => !v)}
                >
                  <div className="profile-name">
                    <strong>{displayName}</strong>
                  </div>
                  <div className="profile-circle">
                    {user?.photoURL && settings.showName ? (
                      <img
                        src={user.photoURL}
                        alt={displayName}
                        style={{
                          width: "100%",
                          height: "100%",
                          borderRadius: "50%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <span className="profile-arrow">▼</span>
                </button>

                <div className="profile-dropdown">
                  <div className="dropdown-user">
                    <div className="dropdown-avatar">{initials}</div>
                    <div>
                      <strong>{displayName}</strong>
                      <span>{displayEmail}</span>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  <Link to="/profile" onClick={() => setDropdownOpen(false)}>
                    👤 <span>My Profile</span>
                  </Link>
                  <Link to="/settings" onClick={() => setDropdownOpen(false)}>
                    ⚙ <span>Settings</span>
                  </Link>
                  <div className="dropdown-divider" />
                  <button type="button" className="logout-option" onClick={handleLogout}>
                    🚪 <span>Logout</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="profile">
                <strong>{displayName}</strong>
                <div className="profile-circle">{initials}</div>
              </div>
            )}
          </div>
        </header>

        {error && (
          <div className="fe-status-banner" role="alert">
            <span>⚠ {error}</span>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: "6px 12px" }}
              onClick={() => refreshAll()}
            >
              Retry
            </button>
          </div>
        )}

        {children}
      </main>
    </div>
  );
}
