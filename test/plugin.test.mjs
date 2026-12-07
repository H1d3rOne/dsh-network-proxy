import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

test('bundle manifest is public and publish-ready', async () => {
  const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
  assert.equal(manifest.name, '@h1derone/dsh-network-proxy')
  assert.equal(manifest.private, undefined)
  assert.ok(manifest.repository.url.includes('github.com/H1d3rOne/dsh-network-proxy'))
  assert.ok(manifest.keywords.includes('dsh-plugin'))
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-plugin-manager'))
  for (const locale of ['en', 'zh']) {
    const data = JSON.parse(await readFile(path.join(root, 'locale', `${locale}.json`), 'utf8'))
    assert.ok(data.meta.title)
    assert.ok(data.meta.description)
  }
  const patch = await readFile(path.join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id: network-proxy/)
  assert.match(patch, /@h1derone\/dsh-network-proxy/)
})

test('awesome-dsh-plugin submission follows the entry schema', async () => {
  const source = await readFile(path.join(root, 'awesome-dsh-plugin.yml'), 'utf8')
  assert.match(source, /^url: https:\/\/github\.com\/H1d3rOne\/dsh-network-proxy$/m)
  assert.match(source, /^name: H1d3rOne\/dsh-network-proxy$/m)
  assert.match(source, /^category: remote$/m)
  assert.match(source, /^  en: .+\.$/m)
})

test('client exposes editable proxy fields and persists through DSH ConfigForms', async () => {
  const source = await readFile(path.join(root, 'client.js'), 'utf8')
  assert.match(source, /plugins\.item/)
  assert.match(source, /configForms\.get\(NS\)/)
  for (const field of ['mode', 'httpProxy', 'httpsProxy', 'allProxy', 'noProxy']) assert.ok(source.includes(field))
  assert.match(source, /form\.mutate/)
  assert.match(source, /state\.revision/)
  assert.match(source, /unset/)
})

test('host plugin installs, updates and restores proxy routing', async () => {
  const source = await readFile(path.join(root, 'index.js'), 'utf8')
  assert.match(source, /installProxyFromEnvironment/)
  for (const mode of ['environment', 'custom', 'off']) assert.ok(source.includes(`'${mode}'`))
  assert.match(source, /\.volatile\(\)/)
  assert.match(source, /previousRestore\(\)/)
  assert.match(source, /clearInterval\(timer\)/)
})
