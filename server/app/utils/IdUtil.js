// server/app/utils/IdUtil.js
const mongoose = require('mongoose');
const ApiError = require('./ApiError');

const assertId = (value, label = 'id') => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value) || !mongoose.isValidObjectId(value)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

module.exports = { assertId };