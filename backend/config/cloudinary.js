const { v2: cloudinary } = require('cloudinary');

/**
 * Configure Cloudinary SDK from environment variables.
 */
const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

configureCloudinary();

/**
 * Check whether all required Cloudinary credentials are set.
 * @returns {boolean}
 */
const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(
    CLOUDINARY_CLOUD_NAME &&
      CLOUDINARY_API_KEY &&
      CLOUDINARY_API_SECRET &&
      !CLOUDINARY_CLOUD_NAME.startsWith('your_') &&
      !CLOUDINARY_API_KEY.startsWith('your_') &&
      !CLOUDINARY_API_SECRET.startsWith('your_')
  );
};

/**
 * Upload an in-memory image buffer to Cloudinary.
 * @param {Buffer} buffer - File buffer from Multer.
 * @param {string} [folder='social-connect/posts'] - Destination Cloudinary folder.
 * @returns {Promise<{ secure_url: string, public_id: string }>}
 */
const uploadImageBuffer = (buffer, folder = 'social-connect/posts') => {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        return resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Extract Cloudinary public_id from a secure URL for optional cleanup.
 * @param {string} imageUrl
 * @returns {string|null}
 */
const extractPublicId = (imageUrl) => {
  if (!imageUrl || !imageUrl.includes('res.cloudinary.com')) {
    return null;
  }

  try {
    const uploadMarker = '/upload/';
    const idx = imageUrl.indexOf(uploadMarker);
    if (idx === -1) return null;

    let pathPart = imageUrl.slice(idx + uploadMarker.length);
    // Strip version prefix like v1700000000/
    pathPart = pathPart.replace(/^v\d+\//, '');
    // Strip file extension
    const lastDot = pathPart.lastIndexOf('.');
    return lastDot !== -1 ? pathPart.slice(0, lastDot) : pathPart;
  } catch {
    return null;
  }
};

module.exports = {
  cloudinary,
  configureCloudinary,
  isCloudinaryConfigured,
  uploadImageBuffer,
  extractPublicId,
};
