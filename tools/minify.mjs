// Reads [{"id","code","loader"}] from stdin, writes {"id": minified code} to stdout.
import { createRequire } from 'node:module';

const home = process.env.NODE_MODULES || process.cwd() + '/node_modules';
const esbuild = createRequire(home + '/')('esbuild');
const names = !process.argv.includes('--keep-names');
const options = {
  js: { loader: 'js', format: 'esm', target: 'es2022', minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: names },
  css: { loader: 'css', minify: true },
};

let text = '';
for await (const chunk of process.stdin) text += chunk;
const out = {};
for (const item of JSON.parse(text)) {
  out[item.id] = (await esbuild.transform(item.code, { ...options[item.loader], charset: 'utf8', legalComments: 'none' })).code;
}
process.stdout.write(JSON.stringify(out));
