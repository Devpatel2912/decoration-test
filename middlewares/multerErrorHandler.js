import multer from 'multer';

// Middleware to handle Multer errors
export const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field',
        error: `Field name "${err.field}" is not expected. Please use "item_image" as the field name for file uploads.`
      });
    } else if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large',
        error: 'File size exceeds the maximum allowed limit.'
      });
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files',
        error: 'Number of files exceeds the maximum allowed limit.'
      });
    } else if (err.code === 'LIMIT_FIELD_KEY') {
      return res.status(400).json({
        success: false,
        message: 'Field name too long',
        error: 'Field name exceeds the maximum allowed length.'
      });
    } else if (err.code === 'LIMIT_FIELD_VALUE') {
      return res.status(400).json({
        success: false,
        message: 'Field value too long',
        error: 'Field value exceeds the maximum allowed length.'
      });
    } else if (err.code === 'LIMIT_FIELD_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many fields',
        error: 'Number of fields exceeds the maximum allowed limit.'
      });
    } else if (err.code === 'LIMIT_PART_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many parts',
        error: 'Number of parts exceeds the maximum allowed limit.'
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Upload error',
        error: err.message
      });
    }
  }
  
  // If it's not a Multer error, pass it to the next error handler
  next(err);
};

export default handleMulterError;
