// server/app/utils/ApiError.js

class ApiError extends Error {
  constructor(statusCode, message, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode; // optional machine-readable code, e.g. PASSWORD_CHANGE_REQUIRED
  }
}

module.exports = ApiError;