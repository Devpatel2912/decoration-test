import http from 'http';
import app from '../app.js';

const run = async () => {
  // Start server on random available port
  const server = app.listen(0);
  const port = server.address().port;
  console.log('Test server started on port', port);

  const getStatic = (path) => new Promise((resolve, reject) => {
    http.get({ hostname: '127.0.0.1', port, path, agent: false }, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body }));
    }).on('error', reject);
  });

  try {
  // Check that a public static file is served
  const staticRes = await getStatic('/inventory-manager.html');
  if (staticRes.statusCode !== 200) throw new Error('/inventory-manager.html failed: ' + staticRes.statusCode);
  console.log('Static file OK', staticRes.statusCode);

  // Check API root returns (any) response (likely 404 since app routes are under /api)
  const apiRes = await getStatic('/api');
  console.log('/api responded with', apiRes.statusCode);

    console.log('All tests passed');
  } catch (err) {
    console.error('Tests failed:', err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
};

run();
