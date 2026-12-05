
// server/app/middleware/upload.js

const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Files stay in memory, then are streamed to Cloudinary (nothing saved on disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPG, PNG, WebP or GIF images are allowed.'));
    }
    cb(null, true);
  },
});

// Verify actual file content using magic bytes
const startsWith = (b, bytes) => bytes.every((v, i) => b[i] === v);

const SIGNATURES = [
  (b) => startsWith(b, [0xff, 0xd8, 0xff]), // JPEG
  (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), // PNG
  (b) => b.subarray(0, 3).toString('ascii') === 'GIF', // GIF
  (b) =>
    b.subarray(0, 4).toString('ascii') === 'RIFF' &&
    b.subarray(8, 12).toString('ascii') === 'WEBP', // WebP
];

upload.verifyImage = (req, _res, next) => {
  if (req.file && !SIGNATURES.some((isValid) => isValid(req.file.buffer))) {
    return next(new ApiError(400, 'File is not a valid image.'));
  }

  next();
};

module.exports = upload;
