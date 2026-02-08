const express = require('express');
const router = express.Router();

// Controllers
const userController = require('../controllers/userController');

// Middleware
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');

// Validators
const {
  updateProfileValidation,
  changePasswordValidation,
  userIdValidation,
} = require('../validators/userValidator');

/**
 * User Profile Routes (for logged-in user)
 */

/**
 * @route   GET /api/users/profile
 * @desc    Get current user's profile
 * @access  Private
 */
router.get(
  '/profile',
  protect,
  userController.getProfile
);

/**
 * @route   PUT /api/users/profile
 * @desc    Update current user's profile
 * @access  Private
 */
router.put(
  '/profile',
  protect,
  updateProfileValidation,
  validate,
  userController.updateProfile
);

/**
 * @route   PUT /api/users/change-password
 * @desc    Change current user's password
 * @access  Private
 */
router.put(
  '/change-password',
  protect,
  changePasswordValidation,
  validate,
  userController.changePassword
);

/**
 * Admin Routes (require admin role)
 */

/**
 * @route   GET /api/users
 * @desc    Get all users (with pagination)
 * @access  Private/Admin
 */
router.get(
  '/',
  protect,
  restrictTo('admin'),
  userController.getAllUsers
);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private/Admin
 */
router.get(
  '/:id',
  protect,
  restrictTo('admin'),
  userIdValidation,
  validate,
  userController.getUserById
);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user by ID
 * @access  Private/Admin
 */
router.put(
  '/:id',
  protect,
  restrictTo('admin'),
  userIdValidation,
  validate,
  userController.updateUser
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user by ID
 * @access  Private/Admin
 */
router.delete(
  '/:id',
  protect,
  restrictTo('admin'),
  userIdValidation,
  validate,
  userController.deleteUser
);

module.exports = router;