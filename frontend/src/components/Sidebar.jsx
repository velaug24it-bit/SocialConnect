import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Flame, Home, ShieldCheck, Sparkles, User, Users } from 'lucide-react';
import { getAvatarMeta, useAuth } from '../context/AuthContext';

const Sidebar = ({ totalFeedPosts, activeTab, onSelectLatest }) => {
  const { user } = useAuth();
  const avatar = getAvatarMeta(user?.username);
  const location = useLocation();
  const navigate = useNavigate();

  const isHomeRoute = location.pathname === '/';
  const isLatestActive = isHomeRoute && activeTab === 'latest';

  const handleLatestClick = () => {
    if (isHomeRoute && typeof onSelectLatest === 'function') {
      onSelectLatest();
      return;
    }
    navigate('/', {
      state: { scrollToFeed: true, refreshAt: Date.now() },
    });
  };

  return (
    <aside className="sidebar" aria-label="User sidebar">
      <div className="sidebar-card">
        <div className="sidebar-banner" />
        <div className="sidebar-profile-body">
          <div className="sidebar-avatar-wrap">
            <span
              className="avatar avatar-lg"
              style={{ backgroundColor: avatar.color }}
            >
              {avatar.initials}
            </span>
          </div>
          <h2 className="sidebar-username">{user?.username}</h2>
          <p className="sidebar-email">{user?.email}</p>

          <div className="sidebar-divider" />

          <nav className="sidebar-nav" aria-label="Sidebar links">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `sidebar-nav-link ${isActive && !isLatestActive ? 'active' : ''}`
              }
            >
              <Home size={18} />
              <span>Home Feed</span>
            </NavLink>
            <button
              type="button"
              onClick={handleLatestClick}
              className={`sidebar-nav-link ${isLatestActive ? 'active' : ''}`}
            >
              <Flame size={18} />
              <span>Latest Posts</span>
              <span className="sidebar-nav-badge">Live</span>
            </button>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `sidebar-nav-link ${isActive ? 'active' : ''}`
              }
            >
              <User size={18} />
              <span>My Profile</span>
            </NavLink>
          </nav>
        </div>
      </div>

      <div className="sidebar-card sidebar-info-card">
        <div className="sidebar-info-title">
          <Users size={18} color="var(--primary)" />
          <span>SocialConnect Community</span>
        </div>
        <p className="sidebar-info-text">
          Share updates, photos, and ideas with the community. Be respectful and
          spark meaningful conversations.
        </p>
        {typeof totalFeedPosts === 'number' && (
          <div className="sidebar-metric-box">
            <Sparkles size={15} color="var(--primary)" />
            <span>
              Total Community Posts: <strong>{totalFeedPosts}</strong>
            </span>
          </div>
        )}
        <div className="community-pills">
          <span className="community-pill pill-blue">Text &amp; Photos</span>
          <span className="community-pill pill-rose">Real-time Likes</span>
          <span className="community-pill pill-emerald">Discussions</span>
        </div>
        <div className="sidebar-security-note">
          <ShieldCheck size={15} color="var(--success)" />
          <span>Secured with JWT &amp; Cloudinary</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
