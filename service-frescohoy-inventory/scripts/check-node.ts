import { readFileSync, rmSync } from 'fs';
import { existsSync } from 'fs';
import { join } from 'path';

const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

// Leer la versión desde .nvmrc
const nvmrcPath = join(process.cwd(), '.nvmrc');
let requiredMajor = 22; // valor por defecto

if (existsSync(nvmrcPath)) {
  const content = readFileSync(nvmrcPath, 'utf8').trim();
  const version = content.replace(/[^\d.]/g, ''); // limpia cosas como "v20.11.1"
  requiredMajor = parseInt(version.split('.')[0]) || 20;
}

const current = parseInt(process.versions.node.split('.')[0]);
const npmVersion =
  process.env.npm_config_user_agent?.match(/npm\/(\d+\.\d+\.\d+)/)?.[1] ||
  'unknown';

// Función para abortar instalación
function abortInstall(message: string) {
  console.error(`\n${RED}${message}${RESET}\n`);
  console.error(
    `Usa ${CYAN}nvm use ${requiredMajor}${RESET} o descarga Node ${requiredMajor} desde ${CYAN}https://nodejs.org/${RESET}\n`,
  );
  try {
    rmSync('node_modules', { recursive: true, force: true });
  } catch (_) {}
  process.exit(1);
}

if (current !== requiredMajor) {
  abortInstall(
    `ERROR: Node ${YELLOW}v${process.version}${RED} detectado. Este proyecto requiere ${GREEN}Node ${requiredMajor}.x${RED}.`,
  );
}

if (npmVersion !== 'unknown' && parseInt(npmVersion.split('.')[0]) < 9) {
  abortInstall(
    `ERROR: npm ${YELLOW}${npmVersion}${RED} detectado. Este proyecto requiere ${GREEN}npm >= 9${RED}.`,
  );
}

console.log(
  `${GREEN}Node versión → ${process.version}${RESET} (npm ${npmVersion})\n`,
);
