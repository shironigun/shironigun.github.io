// Lets Node's test runner import the app's modules, which use Vite-style extensionless imports
// (for example `import ... from './logic'` in src/roadmap/store.js). Used only by scripts and tests.
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  try { return await next(specifier, context); }
  catch (err) {
    if (err.code !== 'ERR_MODULE_NOT_FOUND' || !/^\\.{1,2}\\//.test(specifier) || /\\.[a-z]+$/i.test(specifier)) throw err;
    for (const ext of ['.js', '.jsx', '.mjs']) {
      try { return await next(specifier + ext, context); } catch {}
    }
    throw err;
  }
}`));
