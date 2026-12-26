const { v2: cloudinary } = require('cloudinary');

/**
 * Parse CLOUDINARY_URL if provided (cloudinary://api_key:api_secret@cloud_name).
 */
const getCloudinaryCredentials = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (
    cloudName &&
    apiKey &&
    apiSecret &&
    !cloudName.startsWith('your_') &&
    !apiKey.startsWith('your_') &&
    !apiSecret.startsWith('your_')
  ) {
    return { cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret };
  }

  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (cloudinaryUrl && cloudinaryUrl.startsWith('cloudinary://')) {
    try {
      const parsed = new URL(cloudinaryUrl);
      if (parsed.hostname && parsed.username && parsed.password) {
        return {
          cloud_name: parsed.hostname,
          api_key: decodeURIComponent(parsed.username),
          api_secret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
};

/**
 * Configure Cloudinary SDK from environment variables.
 */
const configureCloudinary = () => {
  const creds = getCloudinaryCredentials();
  if (creds) {
    cloudinary.config({
      cloud_name: creds.cloud_name,
      api_key: creds.api_key,
      api_secret: creds.api_secret,
      secure: true,
    });
  }
};

configureCloudinary();

/**
 * Check whether all required Cloudinary credentials are set.
 * @returns {boolean}
 */
const isCloudinaryConfigured = () => Boolean(getCloudinaryCredentials());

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
