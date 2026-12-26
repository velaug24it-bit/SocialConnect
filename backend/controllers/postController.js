const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const {
  cloudinary,
  isCloudinaryConfigured,
  uploadImageBuffer,
  extractPublicId,
} = require('../config/cloudinary');

/**
 * Validate MongoDB ObjectId and throw a 400 error if invalid.
 */
const assertValidObjectId = (id, label = 'post') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const error = new Error(`Invalid ${label} ID.`);
    error.statusCode = 400;
    throw error;
  }
};

/**
 * Escape special regex characters to prevent ReDoS on search queries.
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Create a new post (text, image, or both)
 * @route   POST /api/posts
 * @access  Private
 */
const createPost = async (req, res, next) => {
  try {
    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    const hasFile = Boolean(req.file && req.file.buffer);

    if (!content && !hasFile) {
      const error = new Error('Please add some text or upload an image to create a post.');
      error.statusCode = 400;
      return next(error);
    }

    if (content.length > 2000) {
      const error = new Error('Post content cannot exceed 2000 characters.');
      error.statusCode = 400;
      return next(error);
    }

    let imageUrl = '';
    if (hasFile) {
      if (!isCloudinaryConfigured()) {
        const error = new Error(
          'Image upload service is not configured. Please set Cloudinary credentials in backend environment variables.'
        );
        error.statusCode = 503;
        return next(error);
      }

      const uploadResult = await uploadImageBuffer(req.file.buffer, 'social-connect/posts');
      imageUrl = uploadResult.secure_url;
    }

    const post = await Post.create({
      user: req.user._id,
      content,
      image: imageUrl,
    });

    await post.populate('user', 'username');

    return res.status(201).json({
      success: true,
      message: 'Post created successfully.',
      post,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get all posts (newest first, paginated 10 per page, optional search & user filter)
 * @route   GET /api/posts
 * @access  Public
 */
const getPosts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const skip = (page - 1) * limit;

    const filter = {};

    // Filter by specific author (used by Profile page)
    if (req.query.userId) {
      assertValidObjectId(req.query.userId, 'user');
      filter.user = req.query.userId;
    }

    // Search posts by content or author username
    if (typeof req.query.search === 'string' && req.query.search.trim().length > 0) {
      const safeTerm = escapeRegex(req.query.search.trim());
      const regex = new RegExp(safeTerm, 'i');

      const matchingUsers = await User.find({ username: regex }).select('_id').lean();
      const matchingUserIds = matchingUsers.map((u) => u._id);

      const searchClause = {
        $or: [
          { content: regex },
          ...(matchingUserIds.length > 0 ? [{ user: { $in: matchingUserIds } }] : []),
        ],
      };

      if (filter.user) {
        filter.$and = [{ user: filter.user }, searchClause];
        delete filter.user;
      } else {
        Object.assign(filter, searchClause);
      }
    }

    const [posts, totalPosts] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'username')
        .lean(),
      Post.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalPosts / limit) || 1;

    return res.status(200).json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        totalPosts,
        totalPages,
        hasMore: page < totalPages && totalPosts > 0,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get a single post by ID
 * @route   GET /api/posts/:id
 * @access  Public
 */
const getPostById = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');

    const post = await Post.findById(req.params.id).populate('user', 'username').lean();
    if (!post) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      success: true,
      post,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Delete own post
 * @route   DELETE /api/posts/:id
 * @access  Private
 */
const deletePost = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');

    const post = await Post.findById(req.params.id);
    if (!post) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    if (post.user.toString() !== req.user._id.toString()) {
      const error = new Error('You are not authorized to delete this post.');
      error.statusCode = 403;
      return next(error);
    }

    // Attempt Cloudinary cleanup if applicable without failing post deletion
    if (post.image && isCloudinaryConfigured()) {
      const publicId = extractPublicId(post.image);
      if (publicId) {
        try {
          await cloudinary.uploader.destroy(publicId);
        } catch {
          // Ignore Cloudinary cleanup error so DB deletion always succeeds
        }
      }
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully.',
      postId: req.params.id,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Toggle like/unlike on a post atomically (prevents duplicate likes)
 * @route   POST /api/posts/:id/like
 * @access  Private
 */
const toggleLike = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');

    const userId = req.user._id;
    const username = req.user.username;

    // Try adding like only if user hasn't already liked
    let updatedPost = await Post.findOneAndUpdate(
      { _id: req.params.id, 'likes.user': { $ne: userId } },
      { $push: { likes: { user: userId, username } } },
      { new: true }
    ).populate('user', 'username');

    let liked = true;

    if (!updatedPost) {
      // Otherwise try removing existing like (unlike)
      updatedPost = await Post.findOneAndUpdate(
        { _id: req.params.id, 'likes.user': userId },
        { $pull: { likes: { user: userId } } },
        { new: true }
      ).populate('user', 'username');

      liked = false;
    }

    if (!updatedPost) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      success: true,
      message: liked ? 'Post liked.' : 'Post unliked.',
      liked,
      likesCount: updatedPost.likes.length,
      likes: updatedPost.likes,
      post: updatedPost,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Add a comment to a post
 * @route   POST /api/posts/:id/comment
 * @access  Private
 */
const addComment = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');

    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      const error = new Error('Comment text cannot be empty.');
      error.statusCode = 400;
      return next(error);
    }

    if (text.length > 1000) {
      const error = new Error('Comment cannot exceed 1000 characters.');
      error.statusCode = 400;
      return next(error);
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    const newComment = {
      user: req.user._id,
      username: req.user.username,
      text,
      createdAt: new Date(),
    };

    post.comments.push(newComment);
    await post.save();

    const savedComment = post.comments[post.comments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      comment: savedComment,
      comments: post.comments,
      commentsCount: post.comments.length,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Delete own comment from a post
 * @route   DELETE /api/posts/:id/comment/:commentId
 * @access  Private
 */
const deleteComment = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');
    assertValidObjectId(req.params.commentId, 'comment');

    const post = await Post.findById(req.params.id);
    if (!post) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
      const error = new Error('Comment not found.');
      error.statusCode = 404;
      return next(error);
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      const error = new Error('You are not authorized to delete this comment.');
      error.statusCode = 403;
      return next(error);
    }

    comment.deleteOne();
    await post.save();

    return res.status(200).json({
      success: true,
      message: 'Comment deleted successfully.',
      commentId: req.params.commentId,
      comments: post.comments,
      commentsCount: post.comments.length,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get usernames of users who liked a post
 * @route   GET /api/posts/:id/likes
 * @access  Public
 */
const getPostLikes = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');

    const post = await Post.findById(req.params.id).select('likes').lean();
    if (!post) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      success: true,
      postId: req.params.id,
      totalLikes: post.likes.length,
      likes: post.likes,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get comments and usernames for a post
 * @route   GET /api/posts/:id/comments
 * @access  Public
 */
const getPostComments = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'post');

    const post = await Post.findById(req.params.id).select('comments').lean();
    if (!post) {
      const error = new Error('Post not found.');
      error.statusCode = 404;
      return next(error);
    }

    return res.status(200).json({
      success: true,
      postId: req.params.id,
      totalComments: post.comments.length,
      comments: post.comments,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createPost,
  getPosts,
  getPostById,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
  getPostLikes,
  getPostComments,
};
