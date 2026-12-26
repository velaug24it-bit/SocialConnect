import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Heart,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { getAvatarMeta, useAuth } from '../context/AuthContext';
import { postsAPI } from '../services/api';
import LikeButton from './LikeButton';
import CommentSection from './CommentSection';

const formatPostTime = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;

  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const PostCard = ({
  post,
  onLikeUpdated,
  onCommentsUpdated,
  onPostDeleted,
}) => {
  const { user, showToast } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showLikersModal, setShowLikersModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImageZoom, setShowImageZoom] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const menuRef = useRef(null);

  const authorName = post.user?.username || 'Community Member';
  const authorId = post.user?._id || post.user;
  const isOwner = String(authorId) === String(user?._id);
  const avatar = getAvatarMeta(authorName);

  const likes = post.likes || [];
  const comments = post.comments || [];

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const handleShare = async () => {
    setMenuOpen(false);
    const shareText = post.content
      ? `${authorName} on SocialConnect: "${post.content.slice(0, 120)}"`
      : `Check out ${authorName}'s post on SocialConnect`;
    const shareUrl = window.location.origin;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SocialConnect Post',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} - ${shareUrl}`);
      showToast('Post details copied to clipboard!', 'success');
    } catch {
      showToast('Unable to share on this browser.', 'info');
    }
  };

  const handleDeletePost = async () => {
    try {
      setDeleting(true);
      await postsAPI.deletePost(post._id);
      setShowDeleteModal(false);
      showToast('Post deleted successfully.', 'success');
      onPostDeleted?.(post._id);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const likerPreview = () => {
    if (likes.length === 0) return '0 likes';
    if (likes.length === 1) return `Liked by ${likes[0].username}`;
    if (likes.length === 2) {
      return `Liked by ${likes[0].username} and ${likes[1].username}`;
    }
    return `Liked by ${likes[0].username} and ${likes.length - 1} others`;
  };

  return (
    <>
      <article className="post-card">
        <header className="post-header">
          <div className="post-author-row">
            <span
              className="avatar avatar-md"
              style={{ backgroundColor: avatar.color }}
            >
              {avatar.initials}
            </span>
            <div>
              <div className="post-author-name">{authorName}</div>
              <time
                className="post-timestamp"
                dateTime={post.createdAt}
                title={new Date(post.createdAt).toLocaleString()}
              >
                {formatPostTime(post.createdAt)}
              </time>
            </div>
          </div>

          <div className="post-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="post-menu-btn"
              aria-label="More post options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <MoreHorizontal size={20} />
            </button>

            {menuOpen && (
              <div className="post-dropdown" role="menu">
                <button
                  type="button"
                  className="post-dropdown-item"
                  role="menuitem"
                  onClick={handleShare}
                >
                  <Copy size={15} />
                  <span>Share / Copy</span>
                </button>

                {isOwner && (
                  <button
                    type="button"
                    className="post-dropdown-item danger"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowDeleteModal(true);
                    }}
                  >
                    <Trash2 size={15} />
                    <span>Delete Post</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {post.content && <p className="post-content">{post.content}</p>}

        {post.image && (
          <div
            className="post-image-container"
            onClick={() => setShowImageZoom(true)}
            role="button"
            tabIndex={0}
            aria-label="View full size image"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setShowImageZoom(true);
              }
            }}
          >
            <img
              src={post.image}
              alt={post.content ? `Post by ${authorName}` : `Shared photo by ${authorName}`}
              className="post-image"
              loading="lazy"
            />
          </div>
        )}

        <div className="post-stats-bar">
          <button
            type="button"
            className="stats-trigger"
            onClick={() => likes.length > 0 && setShowLikersModal(true)}
            disabled={likes.length === 0}
            title={likes.length > 0 ? 'Click to see who liked this post' : undefined}
          >
            <Heart
              size={14}
              color={likes.length > 0 ? '#E11D48' : 'currentColor'}
              fill={likes.length > 0 ? '#E11D48' : 'none'}
            />
            <span>
              {likes.length} {likes.length === 1 ? 'like' : 'likes'} · {likerPreview()}
            </span>
          </button>

          <button
            type="button"
            className="stats-trigger"
            onClick={() => setShowComments((prev) => !prev)}
          >
            <span>
              {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
            </span>
          </button>
        </div>

        <div className="post-actions-bar">
          <LikeButton
            postId={post._id}
            likes={likes}
            onLikeUpdated={onLikeUpdated}
          />

          <button
            type="button"
            className={`action-btn ${showComments ? 'active' : ''}`}
            onClick={() => setShowComments((prev) => !prev)}
            aria-expanded={showComments}
          >
            <MessageCircle size={18} />
            <span>Comment</span>
          </button>

          <button type="button" className="action-btn" onClick={handleShare}>
            <Share2 size={18} />
            <span>Share</span>
          </button>
        </div>

        {showComments && (
          <CommentSection
            postId={post._id}
            comments={comments}
            onCommentsUpdated={onCommentsUpdated}
          />
        )}
      </article>

      {/* Likers Modal */}
      {showLikersModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="People who liked this post"
          onClick={() => setShowLikersModal(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Likes ({likes.length})</h3>
              <button
                type="button"
                className="post-menu-btn"
                aria-label="Close likes dialog"
                onClick={() => setShowLikersModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <ul className="likers-list">
                {likes.map((like, index) => {
                  const likerAvatar = getAvatarMeta(like.username);
                  return (
                    <li key={`${like.user}-${index}`} className="likers-item">
                      <span
                        className="avatar avatar-sm"
                        style={{ backgroundColor: likerAvatar.color }}
                      >
                        {likerAvatar.initials}
                      </span>
                      <span>{like.username}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm post deletion"
          onClick={() => !deleting && setShowDeleteModal(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Delete Post?</h3>
              <button
                type="button"
                className="post-menu-btn"
                aria-label="Close confirmation dialog"
                onClick={() => !deleting && setShowDeleteModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--muted)', fontSize: '0.94rem' }}>
                Are you sure you want to permanently delete this post? This action
                cannot be undone.
              </p>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeletePost}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 size={16} className="spinner-icon" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Zoom Modal */}
      {showImageZoom && post.image && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Full size post image"
          onClick={() => setShowImageZoom(false)}
        >
          <button
            type="button"
            className="zoom-close-btn"
            aria-label="Close image preview"
            onClick={() => setShowImageZoom(false)}
          >
            <X size={20} />
          </button>
          <img
            src={post.image}
            alt={`Full view by ${authorName}`}
            className="zoom-modal-img"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};

export default PostCard;
