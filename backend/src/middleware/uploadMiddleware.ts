import multer from 'multer';

// Use memory storage for temporary buffering before streaming to S3.
// A more advanced implementation might use a direct S3 stream to avoid memory limits,
// but for standard file sizes, memory buffering is acceptable and simpler.
const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600', 10), // Default 100MB
  },
  fileFilter: (req, file, cb) => {
    // We can add specific MIME type validation here if required.
    // For now, accept all files but we could restrict if needed.
    cb(null, true);
  }
});
