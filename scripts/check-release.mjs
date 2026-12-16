import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'

const root = new URL('../', import.meta.url)
function files(dir, extension) {
  const paths = readdirSync(new URL(dir + '/', root), {recursive: true})
    .filter(path => path.endsWith(extension))
    .sort()
    .map(path => join(dir, path))
  if (!paths.length) throw new Error(`No ${extension} files in ${dir}`)
  return paths
}

function run(...args) {
  const result = spawnSync(process.execPath, args, {cwd: root, stdio: 'inherit'})
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const scripts = files('docs', '.js')
for (const path of scripts) run('--check', path)
console.log(`Syntax checked for ${scripts.length} browser scripts.`)
run('--test', ...files('tests', '.mjs'))
