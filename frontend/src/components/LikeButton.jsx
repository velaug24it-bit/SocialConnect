import { useState } from 'react';
import { Heart } from 'lucide-react';
import { postsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const LikeButton = ({ postId, likes = [], onLikeUpdated }) => {
  const { user, showToast } = useAuth();
  const [loading, setLoading] = useState(false);

  const isLiked = likes.some(
    (like) =>
      String(like.user?._id || like.user) === String(user?._id)
  );

  const handleToggleLike = async () => {
    if (loading) return;

    try {
      setLoading(true);
      const data = await postsAPI.toggleLike(postId);
      onLikeUpdated?.(postId, data.likes);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      className={`action-btn ${isLiked ? 'liked' : ''}`}
      onClick={handleToggleLike}
      disabled={loading}
      aria-pressed={isLiked}
      aria-label={isLiked ? 'Unlike post' : 'Like post'}
    >
      <Heart
        size={18}
        fill={isLiked ? 'currentColor' : 'none'}
      />
      <span>{isLiked ? 'Liked' : 'Like'}</span>
    </button>
  );
};

export default LikeButton;
