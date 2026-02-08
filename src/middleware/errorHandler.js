const ApiResponse = require('../utils/apiResponse');

/**
 * Global Error Handling Middleware
 * Catches all errors and sends consistent error responses
 * Must be placed AFTER all routes in app.js
 */

/**
 * Development Error Response
 * Shows detailed error information including stack trace
 */
const sendErrorDev = (err, res) => {
  res.status(err.statusCode || 500).json({
    success: false,
    error: err,
    message: err.message,
    stack: err.stack,
  });
};

/**
 * Production Error Response
 * Hides sensitive error details from clients
 */
const sendErrorProd = (err, res) => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    return ApiResponse.error(res, err.statusCode, err.message);
  }

  // Programming or unknown error: don't leak error details
  console.error('❌ ERROR:', err);

  return ApiResponse.error(
    res,
    500,
    'Something went wrong on the server. Please try again later.'
  );
};

/**
 * Handle Mongoose CastError (Invalid MongoDB ID)
 */
const handleCastErrorDB = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

/**
 * Handle Mongoose Duplicate Key Error (E11000)
 */
const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  const message = `Duplicate field value: ${field} = "${value}". Please use another value.`;
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

/**
 * Handle Mongoose Validation Error
 */
const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => el.message);
  const message = `Invalid input data. ${errors.join('. ')}`;
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

/**
 * Handle JWT Invalid Token Error
 */
const handleJWTError = () => {
  const error = new Error('Invalid token. Please log in again.');
  error.statusCode = 401;
  error.isOperational = true;
  return error;
};

/**
 * Handle JWT Expired Token Error
 */
const handleJWTExpiredError = () => {
  const error = new Error('Your token has expired. Please log in again.');
  error.statusCode = 401;
  error.isOperational = true;
  return error;
};

/**
 * Main Error Handler
 */
const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(err, res);
  } else if (process.env.NODE_ENV === 'production') {
    let error = { ...err };
    error.message = err.message;

    // Handle specific error types
    if (err.name === 'CastError') error = handleCastErrorDB(error);
    if (err.code === 11000) error = handleDuplicateFieldsDB(error);
    if (err.name === 'ValidationError') error = handleValidationErrorDB(error);
    if (err.name === 'JsonWebTokenError') error = handleJWTError();
    if (err.name === 'TokenExpiredError') error = handleJWTExpiredError();

    sendErrorProd(error, res);
  }
};

/**
 * Handle Unhandled Routes (404)
 */
const notFound = (req, res, next) => {
  const message = `Cannot find ${req.originalUrl} on this server`;
  return ApiResponse.notFound(res, message);
};

module.exports = {
  errorHandler,
  notFound,
};