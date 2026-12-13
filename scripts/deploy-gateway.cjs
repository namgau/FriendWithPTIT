const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const apk = path.join(root, '.local-deploy', 'FriendWithPTIT-latest.apk');
const extension = path.join(root, '.local-deploy', 'FriendWithPTIT-Chrome.zip');
const backendConfig = fs.readFileSync(path.join(root,'backend','.env'),'utf8');
const backendPort = Number(backendConfig.match(/^PORT=(\d+)\s*$/m)?.[1] || 3000);
if (!Number.isInteger(backendPort) || backendPort < 1 || backendPort > 65535) throw new Error('Invalid backend port');
const webFiles = new Set(['index.html','app.js','core.js','style.css',...[16,32,48,128].map(size=>`icons/icon-${size}.png`)]);
const contentTypes = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FriendWithPTIT</title><style>body{font:18px system-ui;max-width:620px;margin:12vh auto;padding:24px;background:#fff8f6;color:#3b1616}a{display:inline-block;background:#b71932;color:white;padding:18px 24px;border-radius:16px;text-decoration:none}small{display:block;margin-top:32px;color:#765}</style><h1>FriendWithPTIT</h1><p>Kết bạn, học nhóm và trò chuyện cùng nhau.</p><a href="/download/FriendWithPTIT-latest.apk">Tải APK Android mới nhất</a><p>Tải về, mở file APK và cho phép cài ứng dụng từ trình duyệt khi Android yêu cầu. Sau đó đăng ký tài khoản riêng bằng email và mật khẩu.</p><small>Android 8 trở lên. Máy chủ do chủ dự án vận hành trên máy cá nhân; cần duy trì máy và Internet.</small></html>`;
function createGateway() { return http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/app' && ['GET','HEAD'].includes(req.method)) { res.writeHead(302,{Location:'/app/'}); return res.end(); }
  if (pathname.startsWith('/app/') && ['GET','HEAD'].includes(req.method)) {
    const relative = pathname === '/app/' ? 'index.html' : pathname.slice(5);
    if (!webFiles.has(relative)) { res.writeHead(404); return res.end('Not found'); }
    const file = path.join(root,'web',relative);
    if (!fs.existsSync(file)) { res.writeHead(503); return res.end('Web app is being updated'); }
    const data = fs.readFileSync(file);
    res.writeHead(200, {'Content-Type':contentTypes[path.extname(file)],'Content-Length':data.length,'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"});
    return res.end(req.method==='HEAD' ? undefined : data);
  }
  if (pathname === '/download/FriendWithPTIT-Chrome.zip' && ['GET','HEAD'].includes(req.method)) {
    if (!fs.existsSync(extension)) { res.writeHead(503); return res.end('Extension is being packaged'); }
    res.writeHead(200,{'Content-Type':'application/zip','Content-Length':fs.statSync(extension).size,'Content-Disposition':'attachment; filename="FriendWithPTIT-Chrome.zip"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD')return res.end();
    const stream=fs.createReadStream(extension);stream.on('error',()=>res.destroy());return stream.pipe(res);
  }
  if (pathname === '/' && ['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    const landing = html.replace('<p>Kết bạn, học nhóm và trò chuyện cùng nhau.</p>', '<p>Kết bạn, học nhóm và trò chuyện cùng nhau.</p><p><a href="/app/">Mở FwP trên trình duyệt</a></p><p><a href="/app/#extension">Thêm tiện ích Chrome</a></p>');
    return res.end(req.method === 'HEAD' ? '' : landing);
  }
  if (pathname === '/download/FriendWithPTIT-latest.apk' && ['GET','HEAD'].includes(req.method)) {
    if (!fs.existsSync(apk)) { res.writeHead(503); return res.end('APK is being built'); }
    res.writeHead(200, {'Content-Type':'application/vnd.android.package-archive', 'Content-Length':fs.statSync(apk).size,
      'Content-Disposition':'attachment; filename="FriendWithPTIT-latest.apk"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(apk);
    stream.on('error', () => res.destroy());
    return stream.pipe(res);
  }
  const ai = pathname.startsWith('/ai/');
  const aiAllowed = (req.method === 'GET' && pathname === '/ai/healthz') ||
    (req.method === 'POST' && ['/ai/m1/rank','/ai/m2/compat','/ai/m3/health','/ai/health/score','/ai/safety/score'].includes(pathname));
  if (ai && !aiAllowed) { res.writeHead(404); return res.end('Not found'); }
  const upstream = http.request({hostname:'127.0.0.1',port:ai ? 8000 : backendPort,
    path:ai ? req.url.slice(3) : req.url, method:req.method,
    headers:{...req.headers,host:`127.0.0.1:${ai ? 8000 : backendPort}`}}, response => {
      res.writeHead(response.statusCode, {...response.headers,'Cache-Control':'no-store'});
      response.pipe(res);
    });
  upstream.setTimeout(60000, () => upstream.destroy());
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end('Service temporarily unavailable'); });
  req.on('aborted', () => upstream.destroy());
  req.pipe(upstream);
}); }
module.exports={createGateway};
if(require.main===module)createGateway().listen(8080, '127.0.0.1', () => console.log('FwP gateway ready on 127.0.0.1:8080'));
