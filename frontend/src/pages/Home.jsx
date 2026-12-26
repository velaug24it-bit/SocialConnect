import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Flame, Heart, Image as ImageIcon, Loader2, RefreshCw, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import CreatePost from '../components/CreatePost';
import PostCard from '../components/PostCard';
import { FeedSkeleton } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { postsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { showToast } = useAuth();
  const location = useLocation();
  const feedSectionRef = useRef(null);

  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPosts: 0,
    hasMore: false,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeTab, setActiveTab] = useState('latest'); // 'latest' | 'photos' | 'popular'
  const isInitialMountRef = useRef(true);

  // Debounce search query to avoid excessive API calls while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 320);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchFeed = useCallback(
    async (pageNum = 1, append = false, search = '') => {
      try {
        if (append) {
          setLoadingMore(true);
        } else {
          setLoading(true);
        }
        setError('');

        const params = { page: pageNum, limit: 10 };
        if (search) {
          params.search = search;
        }

        const data = await postsAPI.getPosts(params);
        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setPagination(data.pagination);
        setPage(pageNum);
      } catch (err) {
        setError(err.message);
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    fetchFeed(1, false, debouncedSearch);
  }, [debouncedSearch, fetchFeed]);

  const scrollToFeed = useCallback(() => {
    setTimeout(() => {
      feedSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  }, []);

  const handleSelectLatest = useCallback(() => {
    setActiveTab('latest');
    if (searchQuery || debouncedSearch) {
      setSearchQuery('');
      setDebouncedSearch('');
    } else {
      fetchFeed(1, false, '');
    }
    scrollToFeed();
  }, [searchQuery, debouncedSearch, fetchFeed, scrollToFeed]);

  // Support navigating from Profile (or other routes) via state.refreshAt
  const refreshAt = location.state?.refreshAt;
  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      if (location.state?.scrollToFeed) {
        setActiveTab('latest');
        scrollToFeed();
      }
      return;
    }

    if (refreshAt) {
      setActiveTab('latest');
      setSearchQuery('');
      setDebouncedSearch('');
      scrollToFeed();
    }
  }, [refreshAt, location.state?.scrollToFeed, scrollToFeed]);

  const visiblePosts = useMemo(() => {
    if (activeTab === 'photos') {
      return posts.filter((p) => Boolean(p.image && p.image.trim()));
    }
    if (activeTab === 'popular') {
      return [...posts].sort(
        (a, b) => (b.likes?.length || 0) - (a.likes?.length || 0)
      );
    }
    return posts;
  }, [posts, activeTab]);

  const handlePostCreated = (newPost) => {
    setActiveTab('latest');
    if (debouncedSearch) {
      setSearchQuery('');
      setDebouncedSearch('');
      return;
    }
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

  const focusCreateComposer = () => {
    const el = document.getElementById('create-post-textarea');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        showSearch
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectFeed={handleSelectLatest}
      />

      <main className="page-container">
        <div className="feed-layout">
          <Sidebar
            totalFeedPosts={pagination.totalPosts}
            activeTab={activeTab}
            onSelectLatest={handleSelectLatest}
          />

          <div className="feed-main" id="social-feed">
            <CreatePost onPostCreated={handlePostCreated} />

            <div className="feed-toolbar" ref={feedSectionRef} id="feed-posts-section">
              <div className="feed-toolbar-left">
                <div className="feed-tabs" role="tablist" aria-label="Feed view filter">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'latest'}
                    className={`feed-tab ${activeTab === 'latest' ? 'active' : ''}`}
                    onClick={handleSelectLatest}
                  >
                    <Flame size={15} />
                    <span>Latest Posts</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'photos'}
                    className={`feed-tab ${activeTab === 'photos' ? 'active' : ''}`}
                    onClick={() => setActiveTab('photos')}
                  >
                    <ImageIcon size={15} />
                    <span>Photos</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'popular'}
                    className={`feed-tab ${activeTab === 'popular' ? 'active' : ''}`}
                    onClick={() => setActiveTab('popular')}
                  >
                    <Heart size={15} />
                    <span>Most Liked</span>
                  </button>
                </div>

                {debouncedSearch && (
                  <span className="feed-search-badge">
                    Filter: &ldquo;{debouncedSearch}&rdquo;
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search filter"
                      style={{ display: 'inline-flex', alignItems: 'center' }}
                    >
                      <X size={13} />
                    </button>
                  </span>
                )}
              </div>

              <button
                type="button"
                className="btn btn-ghost feed-refresh-btn"
                onClick={() => fetchFeed(1, false, debouncedSearch)}
                disabled={loading}
              >
                <RefreshCw size={15} className={loading ? 'spinner-icon' : ''} />
                <span>Refresh</span>
              </button>
            </div>

            {loading ? (
              <FeedSkeleton count={3} />
            ) : error ? (
              <EmptyState
                title="Unable to load posts"
                description={error}
                actionLabel="Try Again"
                onAction={() => fetchFeed(1, false, debouncedSearch)}
              />
            ) : visiblePosts.length === 0 ? (
              <EmptyState
                title={
                  debouncedSearch
                    ? 'No matching posts found'
                    : activeTab === 'photos'
                    ? 'No photo posts yet'
                    : 'No posts yet'
                }
                description={
                  debouncedSearch
                    ? `We couldn't find any posts or authors matching "${debouncedSearch}".`
                    : activeTab === 'photos'
                    ? 'Switch back to Latest Posts or upload a photo using the composer above.'
                    : 'Your social feed is ready! Write your first update or share a photo above.'
                }
                actionLabel={
                  debouncedSearch
                    ? 'Clear Search'
                    : activeTab === 'photos'
                    ? 'Show Latest Posts'
                    : 'Write First Post'
                }
                onAction={
                  debouncedSearch
                    ? () => setSearchQuery('')
                    : activeTab === 'photos'
                    ? handleSelectLatest
                    : focusCreateComposer
                }
              />
            ) : (
              <>
                <div className="feed-posts-list">
                  {visiblePosts.map((post) => (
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
                      onClick={() => fetchFeed(page + 1, true, debouncedSearch)}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <Loader2 size={16} className="spinner-icon" />
                          <span>Loading more...</span>
                        </>
                      ) : (
                        <span>Load More Posts</span>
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

export default Home;
