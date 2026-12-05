// server/app/utils/CloudinaryUtil.js

const cloudinary = require('../config/cloudinary');
const ApiError = require('./ApiError');

const uploadOnce = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', timeout: 30000 }, // fail fast, then retry
      (err, result) => {
        if (err) return reject(new ApiError(502, `Image upload failed (${err.message || 'unknown error'}). Try a smaller image or try again.`));
        resolve({ imageUrl: result.secure_url, imagePublicId: result.public_id });
      }
    );
    stream.end(buffer);
  });

const uploadBuffer = async (buffer, folder, retries = 2) => {
  for (let attempt = 0; ; attempt++) {
    try { return await uploadOnce(buffer, folder); }
    catch (err) { if (attempt >= retries) throw err; }
  }
};

const deleteImage = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Cloudinary delete failed:', err.message);
  }
};

module.exports = { uploadBuffer, deleteImage };
