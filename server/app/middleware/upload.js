// server/app/middleware/upload.js

const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Files stay in memory, then are streamed to Cloudinary (nothing saved on disk)
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) return cb(new ApiError(400, 'Only JPG, PNG, WebP or GIF images are allowed.'));
    cb(null, true);
  },
});