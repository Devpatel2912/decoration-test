import {
  uploadFileToDrive,
  getFileMetadataFromDrive,
  getFileStreamFromDrive,
  deleteFileFromDrive,
  testDriveConnectivity,
  findOrCreateFolder,
} from '../services/googleDrive.service.js';
import { validateBufferSignature } from '../middlewares/driveUpload.js';
import {
  generatePresignedUploadToken,
  verifyPresignedUploadToken,
  generatePresignedDownloadUrl,
  verifyPresignedDownloadParams,
} from '../utils/presign.js';

const getRequestOrigin = (req) => {
  const host = req.get('host');
  return host ? `${req.protocol}://${host}` : '';
};

const attachPresignedUrls = (driveResult, req) => {
  const baseUrl = getRequestOrigin(req);
  const { presignedUrl, expiresAt } = generatePresignedDownloadUrl({
    fileId: driveResult.fileId,
    baseUrl,
  });
  return {
    ...driveResult,
    url: `/api/uploads/${driveResult.fileId}`,
    presignedUrl,
    presignedExpiresAt: expiresAt,
  };
};

/**
 * Upload one or multiple files to Google Drive.
 * Route: POST /api/uploads
 */
export const uploadFiles = async (req, res, next) => {
  try {
    // Collect all uploaded files (single or multiple)
    const files = req.files || (req.file ? [req.file] : []);

    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files provided for upload. Please use field name "files".',
      });
    }

    // Determine public flag (default: false)
    const isPublic =
      req.body.isPublic === true ||
      req.body.isPublic === 'true' ||
      req.query.isPublic === 'true';

    // Validate buffer signatures for each file
    for (const file of files) {
      const isValid = validateBufferSignature(file.buffer, file.mimetype);
      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: `File content does not match reported MIME type for "${file.originalname}".`,
        });
      }
    }

    // Upload each file to Google Drive
    const uploadPromises = files.map((file) =>
      uploadFileToDrive({
        buffer: file.buffer,
        originalname: file.originalname,
        mimetype: file.mimetype,
        isPublic,
      })
    );

    const results = await Promise.all(uploadPromises);
    const enrichedResults = results.map((item) => attachPresignedUrls(item, req));

    return res.status(201).json({
      success: true,
      message: `Successfully uploaded ${enrichedResults.length} file(s) to Google Drive.`,
      count: enrichedResults.length,
      data: enrichedResults.length === 1 ? enrichedResults[0] : enrichedResults,
    });
  } catch (error) {
    console.error('❌ Google Drive upload error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to upload file(s) to Google Drive',
    });
  }
};

/**
 * Retrieve or stream an uploaded file from Google Drive.
 * Route: GET /api/uploads/:fileId
 */
export const getFile = async (req, res, next) => {
  try {
    const { fileId } = req.params;

    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: 'File ID is required.',
      });
    }

    // If presigned query params are present, verify signature and expiry
    if (req.query.expires !== undefined || req.query.signature !== undefined) {
      try {
        verifyPresignedDownloadParams({
          fileId,
          expires: req.query.expires,
          signature: req.query.signature,
        });
      } catch (sigErr) {
        return res.status(sigErr.status || 403).json({
          success: false,
          message: sigErr.message,
        });
      }
    }

    // If metadata query param is true, return JSON metadata instead of streaming
    if (req.query.metadata === 'true') {
      const metadata = await getFileMetadataFromDrive(fileId);
      return res.json({
        success: true,
        data: metadata,
      });
    }

    const { stream, metadata } = await getFileStreamFromDrive(fileId);

    // Set response headers
    if (metadata.mimeType) {
      res.setHeader('Content-Type', metadata.mimeType);
    }
    if (metadata.size) {
      res.setHeader('Content-Length', metadata.size);
    }

    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    const filename = metadata.name ? encodeURIComponent(metadata.name) : fileId;
    res.setHeader('Content-Disposition', `${disposition}; filename="${filename}"`);
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');

    // Stream directly to response
    stream.on('error', (streamErr) => {
      console.error('❌ Stream error:', streamErr.message);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: 'Error streaming file.' });
      }
    });

    stream.pipe(res);
  } catch (error) {
    console.error('❌ Google Drive get file error:', error.message);
    const status = error.code === 404 || error.status === 404 ? 404 : 500;
    return res.status(status).json({
      success: false,
      message: status === 404 ? 'File not found in Google Drive' : error.message,
    });
  }
};

/**
 * Retrieve metadata for a file in Google Drive.
 * Route: GET /api/uploads/:fileId/metadata
 */
export const getFileMetadata = async (req, res, next) => {
  try {
    const { fileId } = req.params;
    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: 'File ID is required.',
      });
    }

    // If presigned query params are present, verify signature and expiry
    if (req.query.expires !== undefined || req.query.signature !== undefined) {
      try {
        verifyPresignedDownloadParams({
          fileId,
          expires: req.query.expires,
          signature: req.query.signature,
        });
      } catch (sigErr) {
        return res.status(sigErr.status || 403).json({
          success: false,
          message: sigErr.message,
        });
      }
    }

    const metadata = await getFileMetadataFromDrive(fileId);
    return res.json({
      success: true,
      data: metadata,
    });
  } catch (error) {
    console.error('❌ Google Drive metadata error:', error.message);
    const status = error.code === 404 || error.status === 404 ? 404 : 500;
    return res.status(status).json({
      success: false,
      message: status === 404 ? 'File not found in Google Drive' : error.message,
    });
  }
};

/**
 * Delete a file from Google Drive.
 * Route: DELETE /api/uploads/:fileId
 */
export const deleteFile = async (req, res, next) => {
  try {
    const { fileId } = req.params;
    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: 'File ID is required.',
      });
    }

    // If presigned query params are present, verify signature and expiry
    if (req.query.expires !== undefined || req.query.signature !== undefined) {
      try {
        verifyPresignedDownloadParams({
          fileId,
          expires: req.query.expires,
          signature: req.query.signature,
        });
      } catch (sigErr) {
        return res.status(sigErr.status || 403).json({
          success: false,
          message: sigErr.message,
        });
      }
    }

    await deleteFileFromDrive(fileId);

    return res.json({
      success: true,
      message: 'File deleted successfully from Google Drive.',
      data: { fileId },
    });
  } catch (error) {
    console.error('❌ Google Drive delete error:', error.message);
    const status = error.code === 404 || error.status === 404 ? 404 : 500;
    return res.status(status).json({
      success: false,
      message: status === 404 ? 'File not found in Google Drive' : error.message,
    });
  }
};

/**
 * Health check & connectivity test for Google Drive configuration.
 * Route: GET /api/uploads/health/check
 */
export const checkHealth = async (req, res, next) => {
  try {
    const status = await testDriveConnectivity();
    return res.json({
      success: true,
      message: 'Google Drive connected successfully.',
      data: status,
    });
  } catch (error) {
    console.error('❌ Google Drive connectivity test failed:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Google Drive connection failed.',
    });
  }
};

/**
 * Generate a presigned upload URL for uploading an image, PDF, or document.
 * Route: POST /api/uploads/presign
 */
export const createPresignedUploadUrl = async (req, res) => {
  try {
    const { fileName, mimeType, folder, isPublic = false, expiresIn = 900 } = req.body || {};

    const { token, expiresAt, expiresIn: ttl } = generatePresignedUploadToken({
      fileName: fileName || null,
      mimeType: mimeType || null,
      folder: folder || null,
      isPublic: isPublic === true || isPublic === 'true',
      expiresInSeconds: expiresIn,
    });

    const baseUrl = getRequestOrigin(req);
    const uploadUrl = `${baseUrl}/api/uploads/presigned?token=${encodeURIComponent(token)}`;

    return res.json({
      success: true,
      message: 'Presigned upload URL generated successfully.',
      data: {
        uploadUrl,
        method: 'POST',
        fieldName: 'files',
        token,
        expiresAt,
        expiresIn: ttl,
      },
    });
  } catch (error) {
    console.error('❌ Presign upload URL error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate presigned upload URL.',
    });
  }
};

/**
 * Upload file(s) using a presigned upload token (no Authorization header needed).
 * Route: POST /api/uploads/presigned | PUT /api/uploads/presigned
 */
export const uploadWithPresignedUrl = async (req, res) => {
  try {
    const token = req.query.token;
    let tokenPayload;
    try {
      tokenPayload = verifyPresignedUploadToken(token);
    } catch (tokenErr) {
      return res.status(tokenErr.status || 403).json({
        success: false,
        message: tokenErr.message,
      });
    }

    const files = req.files || (req.file ? [req.file] : []);
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files provided for upload. Please use field name "files" or "file".',
      });
    }

    for (const file of files) {
      if (tokenPayload.mimeType && file.mimetype !== tokenPayload.mimeType) {
        return res.status(400).json({
          success: false,
          message: `File MIME type "${file.mimetype}" does not match presigned MIME type "${tokenPayload.mimeType}".`,
        });
      }

      const isValid = validateBufferSignature(file.buffer, file.mimetype);
      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: `File content does not match reported MIME type for "${file.originalname}".`,
        });
      }
    }

    let targetFolderId;
    if (tokenPayload.folder) {
      targetFolderId = await findOrCreateFolder(tokenPayload.folder);
    }

    const results = await Promise.all(
      files.map((file) =>
        uploadFileToDrive({
          buffer: file.buffer,
          originalname: file.originalname,
          mimetype: file.mimetype,
          folderId: targetFolderId,
          isPublic: tokenPayload.isPublic,
        })
      )
    );

    const enrichedResults = results.map((item) => attachPresignedUrls(item, req));

    return res.status(201).json({
      success: true,
      message: `Successfully uploaded ${enrichedResults.length} file(s) via presigned URL.`,
      count: enrichedResults.length,
      data: enrichedResults.length === 1 ? enrichedResults[0] : enrichedResults,
    });
  } catch (error) {
    console.error('❌ Presigned upload error:', error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to upload file(s) via presigned URL.',
    });
  }
};

/**
 * Generate a presigned view/download URL for an existing Google Drive file.
 * Route: GET /api/uploads/:fileId/presign
 */
export const createPresignedDownloadUrl = async (req, res) => {
  try {
    const { fileId } = req.params;
    if (!fileId) {
      return res.status(400).json({
        success: false,
        message: 'File ID is required.',
      });
    }

    const expiresIn = req.query.expiresIn || 3600;
    const download = req.query.download === 'true';
    const baseUrl = getRequestOrigin(req);

    const { presignedUrl, expiresAt, expiresIn: ttl } = generatePresignedDownloadUrl({
      fileId,
      baseUrl,
      expiresInSeconds: expiresIn,
      download,
    });

    return res.json({
      success: true,
      data: {
        fileId,
        presignedUrl,
        expiresAt,
        expiresIn: ttl,
      },
    });
  } catch (error) {
    console.error('❌ Presign download URL error:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate presigned download URL.',
    });
  }
};

export default {
  uploadFiles,
  getFile,
  getFileMetadata,
  deleteFile,
  checkHealth,
  createPresignedUploadUrl,
  uploadWithPresignedUrl,
  createPresignedDownloadUrl,
};
