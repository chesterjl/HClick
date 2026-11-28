const crypto = require('crypto');

// e.g. INV-LX3K9A1F2C (time + 4 random hex chars, so same-millisecond requests don't collide)
module.exports = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;