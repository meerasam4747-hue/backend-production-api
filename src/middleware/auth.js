const jwt = require('jsonwebtoken');
const { jwtConfig } = require('../config/jwt');
const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

/**
 * Protect Routes Middleware
 * Verifies JWT token and attaches user to request object
 * Usage: Apply to routes that require authentication
 */
const protect = catchAsync(async (req, res, next) => {
  let token;

  // 1. Check if token exists in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    // Extract token from "Bearer <token>"
    token = req.headers.authorization.split(' ')[1];
  }

  // 2. If no token, deny access
  if (!token) {
    return ApiResponse.unauthorized(res, 'You are not logged in. Please log in to access this resource.');
  }

  try {
    // 3. Verify token
    const decoded = jwt.verify(token, jwtConfig.secret, {
      issuer: jwtConfig.options.issuer,
      audience: jwtConfig.options.audience,
    });

    // 4. Check if user still exists
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return ApiResponse.unauthorized(res, 'The user belonging to this token no longer exists.');
    }

    // 5. Check if user is active
    if (!user.isActive) {
      return ApiResponse.forbidden(res, 'Your account has been deactivated. Please contact support.');
    }

    // 6. Attach user to request object
    req.user = user;

    // 7. Grant access to protected route
    next();
  } catch (error) {
    // Handle specific JWT errors
    if (error.name === 'JsonWebTokenError') {
      return ApiResponse.unauthorized(res, 'Invalid token. Please log in again.');
    }

    if (error.name === 'TokenExpiredError') {
      return ApiResponse.unauthorized(res, 'Your token has expired. Please log in again.');
    }

    // Other errors
    return ApiResponse.error(res, 500, 'Authentication failed. Please try again.');
  }
});

/**
 * Restrict To Roles Middleware
 * Restricts access to specific user roles
 * Usage: protect, restrictTo('admin'), controller
 * 
 * @param {...String} roles - Allowed roles (e.g., 'admin', 'user')
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    // Check if user's role is in the allowed roles
    if (!roles.includes(req.user.role)) {
      return ApiResponse.forbidden(
        res,
        'You do not have permission to perform this action.'
      );
    }

    next();
  };
};

/**
 * Optional Auth Middleware
 * Attaches user if token exists, but doesn't require it
 * Usage: For routes that work with or without authentication
 */
const optionalAuth = catchAsync(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, jwtConfig.secret, {
        issuer: jwtConfig.options.issuer,
        audience: jwtConfig.options.audience,
      });

      const user = await User.findById(decoded.id).select('-password');

      if (user && user.isActive) {
        req.user = user;
      }
    } catch (error) {
      // Silently fail - token is optional
      console.log('Optional auth failed:', error.message);
    }
  }

  next();
});

module.exports = {
  protect,
  restrictTo,
  optionalAuth,
};