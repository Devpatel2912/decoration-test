import request from 'supertest';
import app from '../app.js';
import { generateToken } from '../utils/token.js';
import { validateBufferSignature } from '../middlewares/driveUpload.js';

describe('Google Drive Upload & Endpoints Verification', () => {
  const testToken = generateToken({ id: 1, role: 'ADMIN', name: 'Test User' });

  test('Existing endpoint GET / still returns welcome message', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('Welcome to Decoration Application.');
  });

  test('GET /api/uploads/health/check requires authentication', async () => {
    const res = await request(app).get('/api/uploads/health/check');
    expect(res.statusCode).toBe(401);
  });

  test('POST /api/uploads requires authentication', async () => {
    const res = await request(app).post('/api/uploads');
    expect(res.statusCode).toBe(401);
  });

  test('POST /api/uploads returns 400 when no files are attached', async () => {
    const res = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${testToken}`);
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/uploads rejects disallowed file extensions (.txt / .exe)', async () => {
    const res = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${testToken}`)
      .attach('files', Buffer.from('hello world'), 'malicious.exe');

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Unsupported file type');
  });

  test('Buffer signature validator correctly identifies valid and invalid headers', () => {
    // Valid PNG header: 89 50 4E 47
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00]);
    expect(validateBufferSignature(validPng, 'image/png')).toBe(true);

    // Invalid PNG header:
    const fakePng = Buffer.from([0x00, 0x01, 0x02, 0x03]);
    expect(validateBufferSignature(fakePng, 'image/png')).toBe(false);

    // Valid JPEG header: FF D8 FF
    const validJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    expect(validateBufferSignature(validJpg, 'image/jpeg')).toBe(true);

    // Valid PDF header: %PDF (25 50 44 46)
    const validPdf = Buffer.from('%PDF-1.4 sample content');
    expect(validateBufferSignature(validPdf, 'application/pdf')).toBe(true);
  });

  test('GET /api/uploads/health/check returns response with valid token', async () => {
    const res = await request(app)
      .get('/api/uploads/health/check')
      .set('Authorization', `Bearer ${testToken}`);

    // If local environment has valid Google credentials, it returns 200 with folder details;
    // otherwise returns 500 with a safe error message without leaking secrets.
    if (res.statusCode === 200) {
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('folderId');
    } else {
      expect(res.statusCode).toBe(500);
      expect(res.body.success).toBe(false);
      expect(typeof res.body.message).toBe('string');
    }
  });
});
