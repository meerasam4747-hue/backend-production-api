const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
const getProfile = catchAsync(async (req, res, next) => {
  // req.user is set by protect middleware
  const userProfile = req.user.getPublicProfile();

  return ApiResponse.success(res, 200, 'Profile retrieved successfully', {
    user: userProfile,
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = catchAsync(async (req, res, next) => {
  const { name, email } = req.body;

  // 1. Build update object (only include fields that are provided)
  const updateData = {};
  if (name) updateData.name = name;
  if (email) updateData.email = email;

  // 2. Check if email is being changed and if it's already taken
  if (email && email !== req.user.email) {
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return ApiResponse.error(res, 400, 'Email is already in use');
    }
  }

  // 3. Update user
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    updateData,
    {
      new: true, // Return updated document
      runValidators: true, // Run model validators
    }
  );

  // 4. Get public profile
  const userProfile = updatedUser.getPublicProfile();

  // 5. Send response
  return ApiResponse.success(res, 200, 'Profile updated successfully', {
    user: userProfile,
  });
});

/**
 * @desc    Change user password
 * @route   PUT /api/users/change-password
 * @access  Private
 */
const changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  // 1. Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // 2. Check if current password is correct
  const isPasswordCorrect = await user.comparePassword(currentPassword);

  if (!isPasswordCorrect) {
    return ApiResponse.error(res, 400, 'Current password is incorrect');
  }

  // 3. Check if new password is different from current password
  const isSamePassword = await user.comparePassword(newPassword);

  if (isSamePassword) {
    return ApiResponse.error(res, 400, 'New password must be different from current password');
  }

  // 4. Update password (will be hashed by pre-save hook)
  user.password = newPassword;
  await user.save();

  // 5. Generate new token
  const token = user.generateAuthToken();

  // 6. Send response
  return ApiResponse.success(res, 200, 'Password changed successfully', {
    token,
  });
});

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/users
 * @access  Private/Admin
 */
const getAllUsers = catchAsync(async (req, res, next) => {
  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  // Get total count
  const total = await User.countDocuments();

  // Get users
  const users = await User.find()
    .select('-password')
    .skip(skip)
    .limit(limit)
    .sort('-createdAt');

  // Format response
  const usersData = users.map(user => user.getPublicProfile());

  return ApiResponse.success(res, 200, 'Users retrieved successfully', {
    users: usersData,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalUsers: total,
      usersPerPage: limit,
    },
  });
});

/**
 * @desc    Get user by ID (Admin only)
 * @route   GET /api/users/:id
 * @access  Private/Admin
 */
const getUserById = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    return ApiResponse.notFound(res, 'User not found');
  }

  const userProfile = user.getPublicProfile();

  return ApiResponse.success(res, 200, 'User retrieved successfully', {
    user: userProfile,
  });
});

/**
 * @desc    Update user by ID (Admin only)
 * @route   PUT /api/users/:id
 * @access  Private/Admin
 */
const updateUser = catchAsync(async (req, res, next) => {
  const { name, email, role, isActive } = req.body;

  // Build update object
  const updateData = {};
  if (name) updateData.name = name;
  if (email) updateData.email = email;
  if (role) updateData.role = role;
  if (typeof isActive !== 'undefined') updateData.isActive = isActive;

  // Check if email is being changed and if it's already taken
  if (email) {
    const user = await User.findById(req.params.id);
    if (email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) {
        return ApiResponse.error(res, 400, 'Email is already in use');
      }
    }
  }

  // Update user
  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    updateData,
    {
      new: true,
      runValidators: true,
    }
  ).select('-password');

  if (!updatedUser) {
    return ApiResponse.notFound(res, 'User not found');
  }

  const userProfile = updatedUser.getPublicProfile();

  return ApiResponse.success(res, 200, 'User updated successfully', {
    user: userProfile,
  });
});

/**
 * @desc    Delete user (Admin only)
 * @route   DELETE /api/users/:id
 * @access  Private/Admin
 */
const deleteUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return ApiResponse.notFound(res, 'User not found');
  }

  // Prevent admin from deleting themselves
  if (user._id.toString() === req.user._id.toString()) {
    return ApiResponse.error(res, 400, 'You cannot delete your own account');
  }

  await User.findByIdAndDelete(req.params.id);

  return ApiResponse.success(res, 200, 'User deleted successfully', null);
});

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
};