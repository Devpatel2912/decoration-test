import multer from 'multer';
import path from 'path';

// Allowed MIME types and extensions
const ALLOWED_MIME_TYPES = new Set([
  // Images
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/svg+xml',
  'image/heic',
  'image/heif',
  'image/tiff',
  // Videos
  'video/mp4',
  'video/webm',
  // Documents
  'application/pdf',
  'application/msword', // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/vnd.ms-excel', // .xls
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-powerpoint', // .ppt
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
  'text/csv',
  'text/plain',
  'application/rtf',
  'text/rtf',
  'application/vnd.oasis.opendocument.text', // .odt
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
  '.svg',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
  '.mp4',
  '.webm',
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.csv',
  '.txt',
  '.rtf',
  '.odt',
]);

/**
 * Validates file buffer signatures (magic numbers) where practical.
 *
 * @param {Buffer} buffer
 * @param {string} mimetype
 * @returns {boolean}
 */
export const validateBufferSignature = (buffer, mimetype) => {
  if (!buffer || buffer.length < 4) return false;

  // JPEG: FF D8 FF
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  // PNG: 89 50 4E 47
  if (mimetype === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  // GIF: GIF87a or GIF89a (47 49 46 38)
  if (mimetype === 'image/gif') {
    return (
      buffer[0] === 0x47 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x38
    );
  }

  // WebP: RIFF .... WEBP
  if (mimetype === 'image/webp') {
    if (buffer.length < 12) return false;
    const isRiff = buffer.toString('ascii', 0, 4) === 'RIFF';
    const isWebp = buffer.toString('ascii', 8, 12) === 'WEBP';
    return isRiff && isWebp;
  }

  // PDF: %PDF (25 50 44 46)
  if (mimetype === 'application/pdf') {
    return buffer.toString('ascii', 0, 4) === '%PDF';
  }

  // For Office XML / legacy docs / MP4 / WebM, trust extension & MIME after Multer filter
  return true;
};

// Multer memory storage - files exist in memory as Buffer and are streamed directly to Drive
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype.toLowerCase();

  if (ALLOWED_EXTENSIONS.has(ext) && ALLOWED_MIME_TYPES.has(mime)) {
    cb(null, true);
  } else {
    const error = new Error(
      `Unsupported file type: "${ext}" (${mime}). Allowed types: JPG, PNG, WEBP, GIF, BMP, SVG, HEIC, TIFF, MP4, WEBM, PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, CSV, TXT, RTF, ODT.`
    );
    error.status = 400;
    cb(error, false);
  }
};

const maxFileSize = parseInt(process.env.MAX_FILE_SIZE, 10) || 100 * 1024 * 1024; // 100MB default

export const driveUploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSize,
    files: 10, // Max 10 files per request
  },
});

export default driveUploadMiddleware;
