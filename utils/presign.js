import crypto from 'crypto';

const getPresignSecret = () => {
  return (
    process.env.PRESIGN_SECRET ||
    process.env.JWT_SECRET ||
    'decoration_app_default_presign_secret'
  );
};

const signString = (value) => {
  return crypto
    .createHmac('sha256', getPresignSecret())
    .update(value)
    .digest('base64url');
};

const safeCompare = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Generates a signed, time-limited upload token for presigned uploads.
 */
export const generatePresignedUploadToken = ({
  fileName = null,
  mimeType = null,
  folder = null,
  isPublic = false,
  expiresInSeconds = 900,
} = {}) => {
  const ttl = Math.max(30, Math.min(parseInt(expiresInSeconds, 10) || 900, 86400));
  const exp = Date.now() + ttl * 1000;

  const payload = {
    type: 'upload',
    fileName,
    mimeType,
    folder,
    isPublic: Boolean(isPublic),
    exp,
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signString(encoded);

  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
    expiresIn: ttl,
  };
};

/**
 * Verifies a presigned upload token and returns its decoded payload.
 */
export const verifyPresignedUploadToken = (token) => {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    const err = new Error('Missing or malformed presigned upload token.');
    err.status = 401;
    throw err;
  }

  const [encoded, sig] = token.split('.');
  const expectedSig = signString(encoded);
  if (!safeCompare(sig, expectedSig)) {
    const err = new Error('Invalid presigned upload signature.');
    err.status = 403;
    throw err;
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    const err = new Error('Invalid presigned upload payload.');
    err.status = 400;
    throw err;
  }

  if (payload.type !== 'upload' || !payload.exp || Date.now() > payload.exp) {
    const err = new Error('Presigned upload URL has expired.');
    err.status = 403;
    throw err;
  }

  return payload;
};

/**
 * Generates a signed, time-limited download/view URL for a Google Drive file.
 */
export const generatePresignedDownloadUrl = ({
  fileId,
  baseUrl = '',
  expiresInSeconds = 3600,
  download = false,
}) => {
  const ttl = Math.max(30, Math.min(parseInt(expiresInSeconds, 10) || 3600, 7 * 86400));
  const expires = Math.floor(Date.now() / 1000) + ttl;
  const signature = signString(`download:${fileId}:${expires}`);

  const dlParam = download ? '&download=true' : '';
  const presignedUrl = `${baseUrl}/api/uploads/${encodeURIComponent(fileId)}?expires=${expires}&signature=${signature}${dlParam}`;

  return {
    presignedUrl,
    expiresAt: new Date(expires * 1000).toISOString(),
    expiresIn: ttl,
  };
};

/**
 * Verifies presigned download query parameters (`expires` and `signature`).
 */
export const verifyPresignedDownloadParams = ({ fileId, expires, signature }) => {
  const expNum = parseInt(expires, 10);
  if (!expNum || isNaN(expNum) || Math.floor(Date.now() / 1000) > expNum) {
    const err = new Error('Presigned URL has expired.');
    err.status = 403;
    throw err;
  }

  const expectedSig = signString(`download:${fileId}:${expNum}`);
  if (!safeCompare(signature, expectedSig)) {
    const err = new Error('Invalid presigned URL signature.');
    err.status = 403;
    throw err;
  }

  return true;
};

export default {
  generatePresignedUploadToken,
  verifyPresignedUploadToken,
  generatePresignedDownloadUrl,
  verifyPresignedDownloadParams,
};
