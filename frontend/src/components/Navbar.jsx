import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Flame,
  Home,
  LogOut,
  Menu,
  Moon,
  Search,
  Share2,
  Sun,
  User,
  X,
} from 'lucide-react';
import { getAvatarMeta, useAuth } from '../context/AuthContext';

const Navbar = ({
  searchQuery = '',
  onSearchChange,
  showSearch = false,
  onSelectFeed,
}) => {
  const { user, logout, theme, toggleTheme } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const avatar = getAvatarMeta(user?.username);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const handleFeedNavClick = () => {
    setMobileOpen(false);
    if (location.pathname === '/' && typeof onSelectFeed === 'function') {
      onSelectFeed();
      return;
    }
    navigate('/', {
      state: { scrollToFeed: true, refreshAt: Date.now() },
    });
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="navbar-brand" aria-label="SocialConnect Home">
            <span className="navbar-logo-icon">
              <Share2 size={18} />
            </span>
            <span>SocialConnect</span>
          </Link>

          {showSearch && (
            <div className="navbar-search">
              <Search size={16} className="navbar-search-icon" />
              <input
                type="search"
                className="navbar-search-input"
                placeholder="Search posts or users..."
                aria-label="Search posts or users"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="navbar-search-clear"
                  aria-label="Clear search"
                  onClick={() => onSearchChange?.('')}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}
        </div>

        <nav className="navbar-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Home size={18} />
            <span>Home</span>
          </NavLink>
          <button
            type="button"
            className="nav-link"
            onClick={handleFeedNavClick}
          >
            <Flame size={18} />
            <span>Social Feed</span>
          </button>
          <NavLink
            to="/profile"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <User size={18} />
            <span>Profile</span>
          </NavLink>
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <Link to="/profile" className="navbar-user-chip" title={user?.username}>
            <span
              className="avatar avatar-sm"
              style={{ backgroundColor: avatar.color }}
            >
              {avatar.initials}
            </span>
            <span>{user?.username}</span>
          </Link>

          <button
            type="button"
            className="btn btn-secondary navbar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          {showSearch && (
            <div className="navbar-search">
              <Search size={16} className="navbar-search-icon" />
              <input
                type="search"
                className="navbar-search-input"
                placeholder="Search posts or users..."
                aria-label="Search posts or users"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="navbar-search-clear"
                  aria-label="Clear search"
                  onClick={() => onSearchChange?.('')}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          )}

          <nav className="mobile-nav-list" aria-label="Mobile navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Home size={18} />
              <span>Home</span>
            </NavLink>
            <button
              type="button"
              className="nav-link"
              onClick={handleFeedNavClick}
            >
              <Flame size={18} />
              <span>Latest Posts</span>
            </button>
            <NavLink
              to="/profile"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <User size={18} />
              <span>Profile</span>
            </NavLink>
          </nav>

          <div className="mobile-user-footer">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                className="avatar avatar-sm"
                style={{ backgroundColor: avatar.color }}
              >
                {avatar.initials}
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  {user?.username}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                  {user?.email}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-danger"
              style={{ padding: '7px 12px', fontSize: '0.84rem' }}
              onClick={handleLogout}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
