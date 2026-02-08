/**
 * Async Error Handler Wrapper
 * Eliminates the need for try-catch blocks in async route handlers
 * Automatically passes errors to Express error handling middleware
 * 
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Express middleware function
 */

const catchAsync = (fn) => {
  return (req, res, next) => {
    // Execute the async function and catch any errors
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = catchAsync;