import request from 'supertest';
import app from '../app.js';

describe('Basic app endpoints', () => {
  test('GET / returns welcome JSON', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('message');
  });

  test('POST / returns welcome JSON', async () => {
    const res = await request(app).post('/').send({});
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('message');
  });
});
