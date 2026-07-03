/**
 * It was used for bundling and modularizing.
 * Here is the code I used.
 * @license MIT
 * @copyright 2026 - Julian Garnier
 * @see https://github.com/juliangarnier/anime/blob/master/rollup.config.js
 */

import terser from '@rollup/plugin-terser';
import fs from 'fs';

import { config } from 'dotenv';
config();

const __BUNDLE__ = !!parseInt(process.env.BUNDLE);
const __MODULE__ = !!parseInt(process.env.MODULE);

console.log(__BUNDLE__, process.env.BUNDLE, __MODULE__, process.env.MODULE);


const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf-8'));

const banner = (format) => chunk => {
  const date = new Date();
  const moduleName = chunk.fileName.split('/')[0] || '';
  return `/**
 * Anime.js${moduleName.includes('.') ? '' : ' - ' + moduleName} - ${format}
 * @version v${pkg.version}
 * @license MIT
 * @copyright ${date.getFullYear()} - grand kiwi
 */
`
}

const tasks = [];

if (__MODULE__) {

  tasks.push({
    input: 'src/index.js',
    output: [
      {
        dir: 'dist/modules/',
        format: 'esm',
        preserveModules: true,
        preserveModulesRoot: 'src',
        banner: banner('ESM'),
      },
      {
        dir: 'dist/modules/',
        format: 'cjs',
        entryFileNames: '[name].cjs',
        preserveModules: true,
        preserveModulesRoot: 'src',
        banner: banner('CJS'),
      }
    ],
    format: { comments: false },
  });
}

if (__BUNDLE__) {

  const minify = terser({
    ecma: 2022,
    compress: { passes: 10, module: true },
    mangle: true
  });

  const cleanup = terser({
    compress: false,
    mangle: false,
    format: {
      beautify: true,
      comments: 'some',
    }
  });

  tasks.push({
    input: 'src/index.js',
    output: [
      { file: 'dist/bundles/elice.esm.js', format: 'esm', name: 'elice', banner: banner('ESM bundle') },
      { file: 'dist/bundles/elice.umd.js', format: 'umd', name: 'elice', banner: banner('UMD bundle') },
      { file: 'dist/bundles/elice.iife.js', format: 'iife', name: 'window', extend: true, banner: banner('UMD bundle') }
    ],
    plugins: [cleanup],
  });

  tasks.push({
    input: 'src/index.js',
    output: [
      { file: 'dist/bundles/elice.esm.min.js', format: 'esm', name: 'elice', banner: banner('ESM minified bundle') },
      { file: 'dist/bundles/elice.umd.min.js', format: 'umd', name: 'elice', banner: banner('UMD minified bundle') },
      { file: 'dist/bundles/elice.iife.min.js', format: 'iife', name: 'window', extend: true, banner: banner('IIFE minified bundle') }
    ],
    plugins: [minify],
  });
}


export default tasks;