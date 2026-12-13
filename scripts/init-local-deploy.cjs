// Creates configuration for a separate, loopback-only deployment database.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const local = path.join(root, '.local-deploy');
fs.mkdirSync(local, {recursive: true});
const envFile = path.join(root, 'backend', '.env');
if (fs.existsSync(envFile)) throw new Error('Existing backend/.env: refusing to overwrite');
const password = crypto.randomBytes(24).toString('hex');
fs.writeFileSync(path.join(local, 'db-password.txt'), password);
fs.writeFileSync(envFile, [
  'HOST=127.0.0.1', 'PORT=3000',
  `DATABASE_URL=postgresql://fwp:${password}@127.0.0.1:55432/fwp`,
  `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`,
  'JWT_EXPIRES_IN=7d','ENABLE_DEMO_AUTH=false', 'SEED_DEMO=true',
  'DB_SYNCHRONIZE=true','AI_BASE_URL=http://127.0.0.1:8000',
  'CAMPUS_UPLOAD_DIR=./uploads/campus','',
].join('\n'));
console.log('Created isolated deployment configuration; credentials were not printed.');
