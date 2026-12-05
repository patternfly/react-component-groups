const fse = require('fs-extra');
const path = require('path');

const root = __dirname;
const sourceDir = path.resolve(root, 'src/ProductNudge/assets');
const outputFormats = [ 'esm', 'cjs', 'dynamic' ];

async function copyAssets() {
  const cmds = outputFormats.map((format) => {
    const destDir = path.resolve(root, 'dist', format, 'ProductNudge/assets');
    return fse.copy(sourceDir, destDir);
  });
  return Promise.all(cmds);
}

async function run() {
  try {
    await copyAssets();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  }
}

run();
