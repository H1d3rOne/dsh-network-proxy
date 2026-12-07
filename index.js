import Schema from '@deepseek-ai/schemastery'
import { installProxyFromEnvironment } from '@deepseek-ai/dsh-http-proxy'

export const name = 'network-proxy'

// Volatile fields are exposed by DSH's ConfigForms service and can be edited
// from the Plugins page. DSH updates each reference in place after a save.
export const Config = Schema.object({
  mode: Schema.union([
    Schema.const('environment'),
    Schema.const('custom'),
    Schema.const('off'),
  ]).default('environment').volatile().description('Follow launch proxy variables, use the fields below, or connect directly.'),
  httpProxy: Schema.string().default('').volatile().description('HTTP proxy URL, for example http://127.0.0.1:7890.'),
  httpsProxy: Schema.string().default('').volatile().description('HTTPS proxy URL. Blank falls back to allProxy and then httpProxy.'),
  allProxy: Schema.string().default('').volatile().description('Fallback proxy URL for both schemes.'),
  noProxy: Schema.string().default('').volatile().description('Comma-separated hosts or domains to connect directly.'),
})

function valueOf(field) {
  return field && typeof field.get === 'function' ? field.get() : field
}

function envValue(value) {
  const normalized = typeof value === 'string' ? value.trim() : ''
  return normalized ? { value: normalized } : undefined
}

function resolveValues(config) {
  const mode = valueOf(config.mode)
  if (mode === 'custom') {
    return {
      http_proxy: valueOf(config.httpProxy),
      https_proxy: valueOf(config.httpsProxy),
      all_proxy: valueOf(config.allProxy),
      no_proxy: valueOf(config.noProxy),
    }
  }
  return mode === 'off' ? {} : process.env
}

async function install(ctx, config) {
  const values = resolveValues(config)
  return installProxyFromEnvironment(
    { get: name => envValue(values[name] ?? values[name.toLowerCase()]) },
    message => ctx.logger('network-proxy').warn(message),
  )
}

function fingerprint(config) {
  return JSON.stringify({
    mode: valueOf(config.mode),
    httpProxy: valueOf(config.httpProxy),
    httpsProxy: valueOf(config.httpsProxy),
    allProxy: valueOf(config.allProxy),
    noProxy: valueOf(config.noProxy),
  })
}

export async function apply(ctx, config) {
  const settings = ctx.get('settings')
  const disposeSettings = settings?.configure({ auto: false })
  if (disposeSettings) ctx.effect(() => disposeSettings, 'network-proxy: settings presentation')

  let currentFingerprint = fingerprint(config)
  let restore = await install(ctx, config)
  let updating = false
  const timer = setInterval(async () => {
    if (updating) return
    const nextFingerprint = fingerprint(config)
    if (nextFingerprint === currentFingerprint) return
    updating = true
    try {
      const previousRestore = restore
      await previousRestore()
      restore = async () => {}
      const nextRestore = await install(ctx, config)
      restore = nextRestore
      currentFingerprint = nextFingerprint
    } catch (error) {
      ctx.logger('network-proxy').error('Failed to apply updated proxy configuration', error)
    } finally {
      updating = false
    }
  }, 500)

  return async () => {
    clearInterval(timer)
    await restore()
  }
}
