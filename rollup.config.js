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

const banner = (format, content) => chunk => {
  const date = new Date();
  const moduleName = chunk.fileName.split('/')[0] || '';
  return `/**
 * ${pkg.name}${moduleName.includes('.') ? '' : ' - ' + moduleName} - ${format}
 * @version v${pkg.version}
 * @license MIT
 * @copyright ${date.getFullYear()} - grand kiwi${content || ''}
 */
`
}

const tasks = [];

if (__MODULE__) {

  tasks.push({
    input: {
      index: 'src/index.js',
      'utils/index': 'src/utils/index.js',
    },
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

  const cleanup = terser({
    ecma: 2022,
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

  const escapeRegExp = (string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const safePkgName = escapeRegExp(pkg.name);
  const pkgLicenseRegex = new RegExp(`(?=[\\s\\S]*${safePkgName})(?=[\\s\\S]*@license)`, 'i');

  const minify = terser({
    ecma: 2022,
    compress: { passes: 10, module: true },
    mangle: {
      properties: {
        regex: /^\$__/,
        keep_quoted: true
      }
    },
    format: {
      comments: pkgLicenseRegex
    }
  });

  const extra_banner_content = `
 *
 * For additional licenses
 * @see ${pkg.extraLicense}.`;

  tasks.push({
    input: 'src/index.js',
    output: [
      { file: 'dist/bundles/elice.esm.min.js', format: 'esm', name: 'elice', banner: banner('ESM minified bundle', extra_banner_content) },
      { file: 'dist/bundles/elice.umd.min.js', format: 'umd', name: 'elice', banner: banner('UMD minified bundle', extra_banner_content) },
      { file: 'dist/bundles/elice.iife.min.js', format: 'iife', name: 'window', extend: true, banner: banner('IIFE minified bundle', extra_banner_content) }
    ],
    plugins: [minify],
  });
}


export default tasks;