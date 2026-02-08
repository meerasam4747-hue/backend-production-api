const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const catchAsync = require('../utils/catchAsync');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = catchAsync(async (req, res, next) => {
  const { name, email, password } = req.body;

  // 1. Check if user already exists
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return ApiResponse.error(res, 400, 'User with this email already exists');
  }

  // 2. Create new user (password will be hashed automatically by pre-save hook)
  const user = await User.create({
    name,
    email,
    password,
  });

  // 3. Generate JWT token
  const token = user.generateAuthToken();

  // 4. Get public profile (without password)
  const userProfile = user.getPublicProfile();

  // 5. Send response
  return ApiResponse.success(res, 201, 'User registered successfully', {
    user: userProfile,
    token,
  });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  // 1. Find user by email (including password field)
  const user = await User.findByEmail(email);

  // 2. Check if user exists
  if (!user) {
    return ApiResponse.unauthorized(res, 'Invalid email or password');
  }

  // 3. Check if user is active
  if (!user.isActive) {
    return ApiResponse.forbidden(res, 'Your account has been deactivated. Please contact support.');
  }

  // 4. Check if password is correct
  const isPasswordCorrect = await user.comparePassword(password);

  if (!isPasswordCorrect) {
    return ApiResponse.unauthorized(res, 'Invalid email or password');
  }

  // 5. Update last login timestamp
  user.lastLogin = Date.now();
  await user.save({ validateBeforeSave: false });

  // 6. Generate JWT token
  const token = user.generateAuthToken();

  // 7. Get public profile
  const userProfile = user.getPublicProfile();

  // 8. Send response
  return ApiResponse.success(res, 200, 'Login successful', {
    user: userProfile,
    token,
  });
});

/**
 * @desc    Get current logged-in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = catchAsync(async (req, res, next) => {
  // req.user is set by protect middleware
  const userProfile = req.user.getPublicProfile();

  return ApiResponse.success(res, 200, 'User retrieved successfully', {
    user: userProfile,
  });
});

/**
 * @desc    Logout user (client-side token deletion)
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = catchAsync(async (req, res, next) => {
  // Note: JWT is stateless, so logout is handled client-side by deleting the token
  // This endpoint is mainly for logging purposes or future session management

  return ApiResponse.success(res, 200, 'Logout successful', null);
});

module.exports = {
  register,
  login,
  getMe,
  logout,
};