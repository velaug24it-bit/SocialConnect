const express = require('express');
const {
  createPost,
  getPosts,
  getPostById,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
  getPostLikes,
  getPostComments,
} = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.route('/').get(getPosts).post(protect, upload.single('image'), createPost);

router.route('/:id').get(getPostById).delete(protect, deletePost);

router.post('/:id/like', protect, toggleLike);
router.get('/:id/likes', getPostLikes);

router.post('/:id/comment', protect, addComment);
router.delete('/:id/comment/:commentId', protect, deleteComment);
router.get('/:id/comments', getPostComments);

module.exports = router;
