import { useCallback, useEffect, useState } from 'react';
import { Calendar, Loader2, Mail, User as UserIcon } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import { FeedSkeleton } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { getAvatarMeta, useAuth } from '../context/AuthContext';
import { postsAPI } from '../services/api';

const Profile = () => {
  const { user, showToast } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPosts: 0,
    hasMore: false,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const avatar = getAvatarMeta(user?.username);

  const fetchUserPosts = useCallback(
    async (pageNum = 1, append = false) => {
      if (!user?._id) return;
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }

        const data = await postsAPI.getPosts({
          userId: user._id,
          page: pageNum,
          limit: 10,
        });
        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setPagination(data.pagination);
        setPage(pageNum);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [user?._id, showToast]
  );

  useEffect(() => {
    fetchUserPosts(1, false);
  }, [fetchUserPosts]);

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
    setPagination((prev) => ({
      ...prev,
      totalPosts: (prev.totalPosts || 0) + 1,
    }));
  };

  const handleLikeUpdated = (postId, updatedLikes) => {
    setPosts((prev) =>
      prev.map((post) =>
        post._id === postId ? { ...post, likes: updatedLikes } : post
      )
    );
  };

  const handleCommentsUpdated = (postId, updatedComments) => {
    setPosts((prev) =>
      prev.map((post) =>
        post._id === postId ? { ...post, comments: updatedComments } : post
      )
    );
  };

  const handlePostDeleted = (deletedId) => {
    setPosts((prev) => prev.filter((post) => post._id !== deletedId));
    setPagination((prev) => ({
      ...prev,
      totalPosts: Math.max((prev.totalPosts || 1) - 1, 0),
    }));
  };

  const totalLikesReceived = posts.reduce(
    (sum, p) => sum + (p.likes?.length || 0),
    0
  );

  return (
    <div className="app-shell">
      <Navbar />

      <main className="page-container">
        <div className="feed-layout">
          <Sidebar />

          <div className="feed-main">
            <section className="profile-header-card" aria-label="User profile">
              <div className="profile-cover" />
              <div className="profile-header-body">
                <div className="profile-identity">
                  <div className="profile-avatar-ring">
                    <span
                      className="avatar avatar-lg"
                      style={{ backgroundColor: avatar.color }}
                    >
                      {avatar.initials}
                    </span>
                  </div>
                  <div className="profile-meta">
                    <h1>{user?.username}</h1>
                    <p
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 2,
                      }}
                    >
                      <Mail size={14} />
                      <span>{user?.email}</span>
                    </p>
                    {user?.createdAt && (
                      <p
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          marginTop: 2,
                          fontSize: '0.82rem',
                        }}
                      >
                        <Calendar size={14} />
                        <span>
                          Joined{' '}
                          {new Date(user.createdAt).toLocaleDateString(
                            undefined,
                            {
                              month: 'long',
                              year: 'numeric',
                            }
                          )}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="profile-stats">
                  <div className="profile-stat-box">
                    <div className="profile-stat-value">
                      {pagination.totalPosts}
                    </div>
                    <div className="profile-stat-label">Posts Created</div>
                  </div>
                  <div className="profile-stat-box">
                    <div className="profile-stat-value">{totalLikesReceived}</div>
                    <div className="profile-stat-label">Likes Received</div>
                  </div>
                </div>
              </div>
            </section>

            <CreatePost onPostCreated={handlePostCreated} />

            <div className="feed-toolbar">
              <div className="feed-toolbar-title">
                <UserIcon size={18} color="var(--primary)" />
                <span>My Posts ({pagination.totalPosts})</span>
              </div>
            </div>

            {loading ? (
              <FeedSkeleton count={2} />
            ) : posts.length === 0 ? (
              <EmptyState
                title="You haven't posted yet"
                description="Use the composer above to publish your first post or photo."
              />
            ) : (
              <>
                <div className="feed-posts-list">
                  {posts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onLikeUpdated={handleLikeUpdated}
                      onCommentsUpdated={handleCommentsUpdated}
                      onPostDeleted={handlePostDeleted}
                    />
                  ))}
                </div>

                {pagination.hasMore && (
                  <div className="load-more-wrap">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => fetchUserPosts(page + 1, true)}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <Loader2 size={16} className="spinner-icon" />
                          <span>Loading more...</span>
                        </>
                      ) : (
                        <span>Load More</span>
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
