const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect private routes by verifying JWT from HttpOnly cookie or Authorization header.
 */
const protect = async (req, res, next) => {
  try {
    let token = null;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token || token === 'null' || token === 'undefined') {
      const error = new Error('Authentication required. Please log in.');
      error.statusCode = 401;
      return next(error);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      const error = new Error('User belonging to this token no longer exists.');
      error.statusCode = 401;
      return next(error);
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      err.message = 'Session expired. Please log in again.';
      err.statusCode = 401;
    } else if (err.name === 'JsonWebTokenError') {
      err.message = 'Invalid authentication token. Please log in again.';
      err.statusCode = 401;
    } else if (!err.statusCode) {
      err.statusCode = 401;
    }
    return next(err);
  }
};

module.exports = { protect };
