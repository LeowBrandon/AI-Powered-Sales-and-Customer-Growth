// Zero-dependency production & single-file offline portable HTML bundler for Float v2.
// Properly scopes every ES module in its own closure so identifier names never collide,
// inlines JSON modules, validates syntax, and emits:
//   1. dist/ (static production build ready for any static host)
//   2. dist/Float-v2.html (100% self-contained single HTML file with assets & LICENSE)

import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'

const ROOT = resolve(process.cwd())
const DIST = join(ROOT, 'dist')

function bundleModules(entryRel) {
  const idMap = new Map()
  const factories = []

  function getId(absPath) {
    if (!idMap.has(absPath)) idMap.set(absPath, idMap.size)
    return idMap.get(absPath)
  }

  function visit(absPath) {
    const id = getId(absPath)
    if (factories[id] !== undefined) return id

    if (absPath.endsWith('.json')) {
      const jsonText = readFileSync(absPath, 'utf8').trim()
      factories[id] = `function(req, exp) { exp.default = ${jsonText}; }`
      return id
    }

    let code = readFileSync(absPath, 'utf8')
    const dir = dirname(absPath)
    const exportedNames = new Set()

    // Transform import statements into local const bindings via __req(depId)
    const importRe = /^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"](?:\s+with\s+\{[^}]*\})?;?[ \t]*$/gm
    const replacements = []
    let m
    while ((m = importRe.exec(code)) !== null) {
      const full = m[0]
      const spec = m[1].trim()
      const depAbs = resolve(dir, m[2])
      const depId = visit(depAbs)

      let stmt = ''
      if (spec.startsWith('{')) {
        // Named imports: import { a, b as c } from '...'
        const inner = spec.slice(1, -1).replace(/\s+as\s+/g, ': ')
        stmt = `const { ${inner} } = __req(${depId});`
      } else if (spec.startsWith('* as ')) {
        const alias = spec.slice(5).trim()
        stmt = `const ${alias} = __req(${depId});`
      } else {
        // Default import: import foo from '...'
        stmt = `const ${spec} = __req(${depId}).default;`
      }
      replacements.push([full, stmt])
    }
    for (const [from, to] of replacements) {
      code = code.replace(from, to)
    }

    // Transform export declarations and record exported bindings
    code = code.replace(/^export\s+(const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm, (_, kind, name) => {
      exportedNames.add(name)
      return `${kind} ${name}`
    })

    // Transform export { a, b as c }
    code = code.replace(/^export\s*\{([^}]+)\};?/gm, (_, list) => {
      return list
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const [local, alias] = part.split(/\s+as\s+/).map((s) => s.trim())
          return `__exp.${alias || local} = ${local};`
        })
        .join(' ')
    })

    // Transform export default
    code = code.replace(/^export\s+default\s+/gm, '__exp.default = ')

    const tail = [...exportedNames].map((n) => `__exp.${n} = ${n};`).join(' ')
    factories[id] = `function(__req, __exp) {\n${code}\n${tail}\n}`
    return id
  }

  const entryId = visit(resolve(ROOT, entryRel))
  const bundle = [
    '(() => {',
    "'use strict';",
    `const __mods = [${factories.join(',\n')}];`,
    'const __cache = {};',
    'function __req(id) {',
    '  if (__cache[id]) return __cache[id];',
    '  const exp = (__cache[id] = {});',
    '  __mods[id](__req, exp);',
    '  return exp;',
    '}',
    `__req(${entryId});`,
    '})();',
    '',
  ].join('\n')

  new Function(bundle) // verify zero syntax errors
  return bundle
}

const bundledJs = bundleModules('src/main.js')
const css = readFileSync(join(ROOT, 'src/styles.css'), 'utf8')
const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8')
const licenseText = readFileSync(join(ROOT, 'LICENSE'), 'utf8')

// 1. Write static production dist/
rmSync(DIST, { recursive: true, force: true })
mkdirSync(join(DIST, 'assets'), { recursive: true })
cpSync(join(ROOT, 'public/mark.svg'), join(DIST, 'mark.svg'))
cpSync(join(ROOT, 'public/assets'), join(DIST, 'assets'), { recursive: true })
writeFileSync(join(DIST, 'assets/app.js'), bundledJs)
writeFileSync(join(DIST, 'assets/app.css'), css)

const prodHtml = indexHtml
  .replace('<link rel="stylesheet" href="/src/styles.css" />', '<link rel="stylesheet" href="/assets/app.css" />')
  .replace('<script type="module" src="/src/main.js"></script>', '<script src="/assets/app.js" defer></script>')
writeFileSync(join(DIST, 'index.html'), prodHtml)

// 2. Write self-contained single-file portable dist/Float-v2.html
const MIME = { svg: 'image/svg+xml', webp: 'image/webp' }
const toDataUri = (rel) => {
  const ext = rel.split('.').pop()
  const raw = readFileSync(join(DIST, rel.replace(/^\//, '')))
  return `data:${MIME[ext]};base64,${raw.toString('base64')}`
}
const inlineAssets = (str) => str.replace(/\/(?:assets\/[\w.-]+\.webp|mark\.svg)/g, toDataUri)

const portableHtml = inlineAssets(indexHtml)
  .replace(
    '<link rel="stylesheet" href="/src/styles.css" />',
    () => `<style>\n${inlineAssets(css)}\n</style>`,
  )
  .replace(
    '<script type="module" src="/src/main.js"></script>',
    () => `<script>\n${inlineAssets(bundledJs).replace(/<\/script/gi, '<\\/script')}\n</script>`,
  )
  .replace(
    '</body>',
    () =>
      `<template id="licenses">${licenseText.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template>\n</body>`,
  )

if (portableHtml.includes('/assets/') || !portableHtml.includes('<style>') || !portableHtml.includes('<script>')) {
  throw new Error('Portable HTML validation failed: unresolved asset references remain')
}
writeFileSync(join(DIST, 'Float-v2.html'), portableHtml)

console.log(
  `Built Float v2 production bundle:`,
  `\n  - dist/assets/app.js  : ${(bundledJs.length / 1024).toFixed(1)} KB`,
  `\n  - dist/assets/app.css : ${(css.length / 1024).toFixed(1)} KB`,
  `\n  - dist/Float-v2.html  : ${(portableHtml.length / 1024).toFixed(1)} KB (100% offline standalone)`,
)
