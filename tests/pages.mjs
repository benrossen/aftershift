import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'

const docs = new URL('../docs/', import.meta.url)
const site = new URL('https://benrossen.github.io/aftershift/')
const html = readFileSync(new URL('index.html', docs), 'utf8')
assert.ok(statSync(new URL('.nojekyll', docs)).isFile())

// A root-relative URL can work on localhost but fail under /aftershift/.
function asset(ref, from = site) {
  const url = new URL(ref, from)
  if (url.protocol === 'data:') return
  assert.ok(url.href.startsWith(site.href), `${ref} leaves the Pages project`)
  const relative = url.pathname.slice(site.pathname.length)
  const file = new URL(relative, docs)
  const info = statSync(file, {throwIfNoEntry: false})
  assert.ok(info?.isFile() && info.size > 0, `Missing or empty asset: ${relative}`)
  return {url, file}
}

assert.match(html, /<script\b[^>]*\bsrc=["'][^"']+["']/i, 'Missing game entry point')
for (const [, ref] of html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)) {
  const linked = asset(ref)
  if (!linked?.url.pathname.endsWith('.css')) continue
  const css = readFileSync(linked.file, 'utf8')
  for (const [, path] of css.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi)) {
    asset(path, linked.url)
  }
}
console.log('Verified the Pages entry point, linked assets and CSS URLs under /aftershift/.')
