const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = path.resolve('c:/Users/Administrator/Downloads/ArchePaw-PRO-main/ArchePaw-PRO-main');
const zipOutput = path.resolve('c:/Users/Administrator/Downloads/ArchePaw-PRO-AI-Studio.zip');
const tempDir = path.join(require('os').tmpdir(), 'archepaw_pack_' + Date.now());

if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const excludes = new Set(['node_modules', '.git', '.gemini', 'dist']);

function copyDir(src, dest) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    if (excludes.has(entry.name)) continue;
    if (entry.name.endsWith('.zip')) continue;

    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('Copying project files to temp dir...');
copyDir(projectRoot, tempDir);

if (fs.existsSync(zipOutput)) {
  fs.unlinkSync(zipOutput);
}

console.log('Archiving to ZIP...');
const psScript = `Compress-Archive -Path "${tempDir}\\*" -DestinationPath "${zipOutput}" -CompressionLevel Optimal`;
execSync(`powershell -NoProfile -Command "${psScript}"`, { stdio: 'inherit' });

console.log('Cleaning up temp directory...');
fs.rmSync(tempDir, { recursive: true, force: true });

const stat = fs.statSync(zipOutput);
console.log(`ZIP created successfully: ${zipOutput} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
