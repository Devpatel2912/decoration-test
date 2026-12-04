import http from 'http';

const options = {
  hostname: 'localhost',
  port: process.env.PORT || 8055,
  path: '/',
  method: 'GET',
};

const req = http.request(options, res => {
  console.log(`statusCode: ${res.statusCode}`);
  res.on('data', d => process.stdout.write(d));
});

req.on('error', error => {
  console.error(error);
});

req.end();
