/* Tiny local web server for trying the game:  node tools/serve.js [port]
   It serves the arcade folder, so /monster-dominoes-pop/ works the way it does on the site. */
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..'), port = +process.argv[2] || 8837;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.md': 'text/plain', '.txt': 'text/plain' };
http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const type = types[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type + (type.startsWith('text') ? '; charset=utf-8' : ''), 'Cache-Control': 'no-store' }); res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log('Monster Dominoes Pop: http://localhost:' + port + '/monster-dominoes-pop/'));
