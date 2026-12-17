// Produce a single file for offline demos from the current single-entry Vite build.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const types = { svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' }
const data = (path) =>
  'data:' +
  types[path.split('.').pop()] +
  ';base64,' +
  readFileSync('dist' + path).toString('base64')
const inline = (str) => str.replace(/\/(?:assets\/[\w.-]+\.(?:webp|woff2)|mark\.svg)/g, data)
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/manrope',
]
const licenses = [
  read('LICENSE'),
  ...packages.map((id) => id + '\n' + read('node_modules/' + id + '/LICENSE')),
].join('\n\n')
const html = inline(read('dist/index.html'))
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, src) =>
      '<script type="module">' +
      inline(read('dist' + src)).replace(/<\/script/gi, '<\\/script') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
    (_, href) => '<style>' + inline(read('dist' + href)) + '</style>',
  )
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
if (
  !html.includes('<style>') ||
  !html.includes('<script type="module">') ||
  html.includes('/assets/')
)
  throw Error('Check Vite output paths before packaging')
writeFileSync('dist/Float.html', html)
console.log('Portable demo: dist/Float.html')
