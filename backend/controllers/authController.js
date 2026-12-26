const User = require('../models/User');
const { sendTokenResponse } = require('../utils/generateToken');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @desc    Register a new user account
 * @route   POST /api/auth/signup
 * @access  Public
 */
const signup = async (req, res, next) => {
  try {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!username || !email || !password || !confirmPassword) {
      const error = new Error(
        'Please provide username, email, password, and confirmPassword.'
      );
      error.statusCode = 400;
      return next(error);
    }

    if (username.length < 3 || username.length > 30) {
      const error = new Error('Username must be between 3 and 30 characters.');
      error.statusCode = 400;
      return next(error);
    }

    if (!EMAIL_REGEX.test(email)) {
      const error = new Error('Please provide a valid email address.');
      error.statusCode = 400;
      return next(error);
    }

    if (password.length < 6) {
      const error = new Error('Password must be at least 6 characters long.');
      error.statusCode = 400;
      return next(error);
    }

    if (password !== confirmPassword) {
      const error = new Error('Passwords do not match.');
      error.statusCode = 400;
      return next(error);
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const error = new Error('An account with this email already exists.');
      error.statusCode = 409;
      return next(error);
    }

    const user = await User.create({
      username,
      email,
      password,
    });

    return sendTokenResponse(user, 201, res, 'Account created successfully.');
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      const error = new Error('Please provide both email and password.');
      error.statusCode = 400;
      return next(error);
    }

    if (!EMAIL_REGEX.test(email)) {
      const error = new Error('Please provide a valid email address.');
      error.statusCode = 400;
      return next(error);
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      return next(error);
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      return next(error);
    }

    return sendTokenResponse(user, 200, res, 'Logged in successfully.');
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Log out user and clear authentication cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = (_req, res) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('token', '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    expires: new Date(0),
    path: '/',
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * @desc    Get currently authenticated user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      createdAt: req.user.createdAt,
    },
  });
};

module.exports = {
  signup,
  login,
  logout,
  getMe,
};
