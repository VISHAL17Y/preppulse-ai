const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, 'dist');
const ENV_PATH = path.join(__dirname, '.env');

function getApiKeyFromEnv() {
  // Check process.env first
  if (process.env.EXPO_PUBLIC_GEMINI_API_KEY && process.env.EXPO_PUBLIC_GEMINI_API_KEY.trim()) {
    return process.env.EXPO_PUBLIC_GEMINI_API_KEY.trim();
  }
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }

  // Parse .env file dynamically on every check
  if (fs.existsSync(ENV_PATH)) {
    try {
      const envContent = fs.readFileSync(ENV_PATH, 'utf-8');
      const lines = envContent.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const match = trimmed.match(/^(?:EXPO_PUBLIC_GEMINI_API_KEY|GEMINI_API_KEY|EXPO_PUBLIC_API_KEY)\s*=\s*(.*)$/);
        if (match) {
          let val = match[1].trim();
          // Remove surrounding quotes if present
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1).trim();
          }
          if (val.length > 5) {
            return val;
          }
        }
      }
    } catch (err) {
      console.warn('[Server] Error reading .env:', err.message);
    }
  }

  return '';
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  // Runtime API endpoint to serve live .env configuration to client
  if (pathname === '/api/config') {
    const apiKey = getApiKeyFromEnv();
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    });
    res.end(
      JSON.stringify({
        apiKey: apiKey,
        configured: Boolean(apiKey && apiKey.length > 5),
        envFileFound: fs.existsSync(ENV_PATH),
      })
    );
    return;
  }

  // Normalize root path
  if (pathname === '/') {
    pathname = '/index.html';
  }

  let filePath = path.join(DIST_DIR, pathname);

  // Check if file exists as-is
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    return serveFile(filePath, res);
  }

  // Check if filePath + '.html' exists (e.g. /setup -> /setup.html)
  if (fs.existsSync(filePath + '.html') && fs.statSync(filePath + '.html').isFile()) {
    return serveFile(filePath + '.html', res);
  }

  // Check if filePath is a directory with index.html
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    const indexPath = path.join(filePath, 'index.html');
    if (fs.existsSync(indexPath)) {
      return serveFile(indexPath, res);
    }
  }

  // Avoid serving index.html SPA fallback for missing static JS/CSS/media assets
  if (pathname.startsWith('/_expo/') || path.extname(pathname)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('404 Static Asset Not Found');
    return;
  }

  // SPA fallback to index.html
  const fallbackPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(fallbackPath)) {
    return serveFile(fallbackPath, res);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('404 Not Found');
});

function serveFile(targetFile, res) {
  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(targetFile, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('500 Internal Server Error');
      return;
    }

    // For HTML responses, dynamically inject the live API key so the static bundle always has it
    if (ext === '.html') {
      let htmlStr = content.toString('utf-8');
      const apiKey = getApiKeyFromEnv();
      const injectionScript = `<script>window.__EXPO_PUBLIC_GEMINI_API_KEY__ = ${JSON.stringify(apiKey)};</script>`;
      
      if (htmlStr.includes('</head>')) {
        htmlStr = htmlStr.replace('</head>', `${injectionScript}</head>`);
      } else {
        htmlStr = injectionScript + htmlStr;
      }
      content = Buffer.from(htmlStr, 'utf-8');
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    });
    res.end(content);
  });
}

server.listen(PORT, '0.0.0.0', () => {
  const currentKey = getApiKeyFromEnv();
  console.log(`================================================`);
  console.log(`PrepPulse AI server active on port ${PORT}`);
  console.log(`Gemini API Key in .env: ${currentKey ? 'CONFIGURED (' + currentKey.substring(0, 8) + '...)' : 'MISSING / EMPTY'}`);
  console.log(`Local URL: http://localhost:${PORT}`);
  console.log(`================================================`);
});
