import { Router } from 'express';
import { authenticate } from '../middlewares/authMiddleware.js';
import { driveUploadMiddleware } from '../middlewares/driveUpload.js';
import * as uploadController from '../controllers/upload.controller.js';
import multer from 'multer';

const router = Router();

// Middleware to handle Multer upload errors specifically for Drive uploads
const handleDriveMulterErrors = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum allowed file size exceeded.',
        error: err.message,
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum 10 files allowed per upload.',
        error: err.message,
      });
    }
    return res.status(400).json({
      success: false,
      message: 'Upload error: ' + err.message,
    });
  }

  // Handle custom file filter errors
  if (err && err.status === 400) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  next(err);
};

// Health check / connectivity test (requires authentication)
router.get('/health/check', authenticate, uploadController.checkHealth);

// Generate presigned upload URL: POST /api/uploads/presign
router.post('/presign', authenticate, uploadController.createPresignedUploadUrl);

// Upload via presigned URL (authenticated by signed token): POST|PUT /api/uploads/presigned
router.post(
  '/presigned',
  driveUploadMiddleware.any(),
  handleDriveMulterErrors,
  uploadController.uploadWithPresignedUrl
);
router.put(
  '/presigned',
  driveUploadMiddleware.any(),
  handleDriveMulterErrors,
  uploadController.uploadWithPresignedUrl
);

// Upload files: POST /api/uploads
router.post(
  '/',
  authenticate,
  driveUploadMiddleware.array('files', 10),
  handleDriveMulterErrors,
  uploadController.uploadFiles
);

// Generate presigned download/view URL: GET /api/uploads/:fileId/presign
router.get('/:fileId/presign', authenticate, uploadController.createPresignedDownloadUrl);

// Get file content/stream: GET /api/uploads/:fileId (stream media to app without auth header requirement)
router.get('/:fileId', uploadController.getFile);

// Get file metadata: GET /api/uploads/:fileId/metadata
router.get('/:fileId/metadata', authenticate, uploadController.getFileMetadata);

// Delete file: DELETE /api/uploads/:fileId
router.delete('/:fileId', authenticate, uploadController.deleteFile);

export default router;
