import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const rawApiUrl = (process.env.API_URL || '').trim();

if (!rawApiUrl) {
  console.log('[set-env] API_URL not set; keeping existing environment.production.ts');
  process.exit(0);
}

let normalized = rawApiUrl.replace(/\/+$/, '');
if (!/^https?:\/\//i.test(normalized)) {
  if (!normalized.includes('.') && !normalized.startsWith('localhost')) {
    normalized = `${normalized}.onrender.com`;
  }
  normalized = `https://${normalized}`;
}
if (!normalized.endsWith('/api/v1')) {
  normalized = `${normalized}/api/v1`;
}

const targetPath = resolve(process.cwd(), 'src/environments/environment.production.ts');
const content = `export const environment = {
    production: true,
    serviceInventory: '${normalized}',
    serviceSecurity: '${normalized}',
    alias: 'frescohoy-admin',
};
`;

writeFileSync(targetPath, content, 'utf8');
console.log(`[set-env] Updated environment.production.ts with API URL: ${normalized}`);
