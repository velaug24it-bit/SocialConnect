import { useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { getAvatarMeta, useAuth } from '../context/AuthContext';
import { postsAPI } from '../services/api';

const formatCommentTime = (dateValue) => {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const CommentSection = ({ postId, comments = [], onCommentsUpdated }) => {
  const { user, showToast } = useAuth();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      showToast('Please enter a comment before submitting.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const data = await postsAPI.addComment(postId, trimmed);
      setText('');
      onCommentsUpdated?.(postId, data.comments);
      showToast('Comment added.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      setDeletingId(commentId);
      const data = await postsAPI.deleteComment(postId, commentId);
      onCommentsUpdated?.(postId, data.comments);
      showToast('Comment deleted.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="comment-section">
      <form className="comment-form" onSubmit={handleAddComment}>
        <label htmlFor={`comment-input-${postId}`} className="sr-only">
          Write a comment
        </label>
        <input
          id={`comment-input-${postId}`}
          type="text"
          className="comment-input"
          placeholder="Write a comment..."
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={submitting}
        />
        <button
          type="submit"
          className="btn btn-primary comment-submit-btn"
          disabled={submitting || !text.trim()}
          aria-label="Submit comment"
        >
          {submitting ? (
            <Loader2 size={15} className="spinner-icon" />
          ) : (
            <Send size={15} />
          )}
          <span>Post</span>
        </button>
      </form>

      {comments.length === 0 ? (
        <p className="comment-empty">No comments yet. Start the conversation!</p>
      ) : (
        <div className="comment-list">
          {comments.map((comment) => {
            const avatar = getAvatarMeta(comment.username);
            const isOwner =
              String(comment.user?._id || comment.user) === String(user?._id);

            return (
              <div key={comment._id} className="comment-item">
                <span
                  className="avatar avatar-sm"
                  style={{ backgroundColor: avatar.color }}
                >
                  {avatar.initials}
                </span>
                <div className="comment-bubble">
                  <div className="comment-meta">
                    <div>
                      <span className="comment-author">{comment.username}</span>{' '}
                      <span className="comment-time">
                        · {formatCommentTime(comment.createdAt)}
                      </span>
                    </div>
                    {isOwner && (
                      <button
                        type="button"
                        className="comment-delete-btn"
                        onClick={() => handleDeleteComment(comment._id)}
                        disabled={deletingId === comment._id}
                        aria-label="Delete your comment"
                        title="Delete comment"
                      >
                        {deletingId === comment._id ? (
                          <Loader2 size={14} className="spinner-icon" />
                        ) : (
                          <Trash2 size={14} />
                        )}
                      </button>
                    )}
                  </div>
                  <p className="comment-text">{comment.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CommentSection;
