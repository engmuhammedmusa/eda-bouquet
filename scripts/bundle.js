#!/usr/bin/env node
/**
 * Bundler for "EDA — A Bouquet That Never Dies"
 * Combines modular source files in src/ into a 100% self-contained index.html
 * ready for direct opening on iPhone/desktop, GitHub Pages, or Vercel.
 */

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');

const template = fs.readFileSync(path.join(srcDir, 'template.html'), 'utf8');
const styles = fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8');

const scriptFiles = ['audio.js', 'botanical.js', 'scene.js', 'app.js'];
const combinedScripts = scriptFiles
  .map((f) => `/* --- ${f} --- */\n` + fs.readFileSync(path.join(srcDir, f), 'utf8'))
  .join('\n\n');

const output = template
  .replace('/* __INLINE_STYLES__ */', () => styles)
  .replace('/* __INLINE_SCRIPTS__ */', () => combinedScripts);

const outPath = path.join(rootDir, 'index.html');
fs.writeFileSync(outPath, output, 'utf8');

const sizeKb = (Buffer.byteLength(output, 'utf8') / 1024).toFixed(1);
console.log(`Successfully bundled self-contained index.html (${sizeKb} KB) -> ${outPath}`);
