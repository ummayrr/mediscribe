/**
 * CRA dev-server proxy
 * When REACT_APP_BACKEND_URL is set (Docker dev), forward /api and /socket.io
 * to the backend container. Falls back to localhost:5000 for native dev.
 */
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  const target = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

  app.use(
    '/api',
    createProxyMiddleware({ target, changeOrigin: true, logLevel: 'warn' })
  );

  app.use(
    '/socket.io',
    createProxyMiddleware({ target, changeOrigin: true, ws: true, logLevel: 'warn' })
  );
};
