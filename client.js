window.__ModuleLoader__.load({
  id: '@h1derone/dsh-network-proxy',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'network-proxy'
    const fields = [
      ['httpProxy', 'httpProxy', 'httpPlaceholder'],
      ['httpsProxy', 'httpsProxy', 'httpsPlaceholder'],
      ['allProxy', 'allProxy', 'allPlaceholder'],
      ['noProxy', 'noProxy', 'noPlaceholder'],
    ]

    function ProxySettings(props) {
      const { t, form } = props
      const state = props.useProxyConfig(snapshot => snapshot)
      const current = state.value || {}
      const [draft, setDraft] = React.useState(() => ({
        mode: current.mode || 'environment',
        httpProxy: current.httpProxy || '',
        httpsProxy: current.httpsProxy || '',
        allProxy: current.allProxy || '',
        noProxy: current.noProxy || '',
      }))
      const [saving, setSaving] = React.useState(false)
      const [message, setMessage] = React.useState('')

      React.useEffect(() => {
        setDraft({
          mode: current.mode || 'environment',
          httpProxy: current.httpProxy || '',
          httpsProxy: current.httpsProxy || '',
          allProxy: current.allProxy || '',
          noProxy: current.noProxy || '',
        })
      }, [current.mode, current.httpProxy, current.httpsProxy, current.allProxy, current.noProxy])

      if (props.view === 'summary') return t('summary')
      const labelStyle = { display: 'grid', gap: 6, margin: '14px 0', fontSize: 13 }
      const inputStyle = {
        boxSizing: 'border-box', width: '100%', minHeight: 36, padding: '7px 9px',
        border: '1px solid var(--border-color, #8886)', borderRadius: 6,
        background: 'var(--input-background, transparent)', color: 'var(--text-primary, inherit)',
        font: 'inherit',
      }
      const select = h('label', { style: labelStyle }, t('mode'), h('select', {
        value: draft.mode, disabled: !state.writable || saving, style: inputStyle,
        onChange: event => setDraft(value => ({ ...value, mode: event.target.value })),
      },
      h('option', { value: 'environment' }, t('environment')),
      h('option', { value: 'custom' }, t('custom')),
      h('option', { value: 'off' }, t('off')))
      )

      const controls = fields.map(([key, labelKey, placeholderKey]) => h('label', { key, style: labelStyle }, t(labelKey),
        h('input', {
          type: 'text', value: draft[key], placeholder: t(placeholderKey), autoComplete: 'off', spellCheck: false,
          disabled: !state.writable || saving || draft.mode !== 'custom', style: inputStyle,
          onChange: event => setDraft(value => ({ ...value, [key]: event.target.value })),
        }),
      ))

      async function save() {
        setSaving(true)
        setMessage('')
        try {
          const ops = draft.mode === 'environment'
            ? Object.keys(draft).map(key => ({ op: 'unset', path: [key] }))
            : Object.entries(draft).map(([key, value]) => ({ op: 'set', path: [key], value }))
          await form.mutate(ops, state.revision)
          setMessage(t('saved'))
        } catch (error) {
          setMessage(`${t('saveError')}: ${error instanceof Error ? error.message : String(error)}`)
        } finally {
          setSaving(false)
        }
      }

      return h('section', { style: { maxWidth: 640, padding: '8px 0 18px' } },
        h('p', { style: { margin: '0 0 12px', color: 'var(--text-secondary, #777)', fontSize: 13 } }, t('hint')),
        select, ...controls,
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 18 } },
          h('button', { type: 'button', disabled: !state.writable || saving, onClick: save }, saving ? t('saving') : t('save')),
          message ? h('span', { role: 'status', style: { fontSize: 13 } }, message) : null,
        ),
      )
    }

    return {
      inject: ['slots', 'configForms', 'locale'],
      apply(ctx) {
        const disposeLocale = ctx.locale.register('networkProxy', {
          zh: {
            summary: '设置 DSH 的网络代理和直连例外。', mode: '代理模式',
            environment: '跟随 DSH 启动环境', custom: '手动配置代理', off: '关闭代理',
            httpProxy: 'HTTP 代理', httpsProxy: 'HTTPS 代理', allProxy: '通用代理（备用）', noProxy: '绕过代理的主机',
            httpPlaceholder: 'http://127.0.0.1:7890', httpsPlaceholder: 'http://127.0.0.1:7890',
            allPlaceholder: '留空则不使用备用代理', noPlaceholder: 'localhost,127.0.0.1,.example.com',
            hint: '自定义代理支持 http:// 或 https:// 地址；本机回环地址始终直连。',
            save: '保存并应用', saving: '保存中…', saved: '已保存，代理配置正在应用。', saveError: '保存失败',
          },
          en: {
            summary: 'Configure DSH network proxy and direct-connect exceptions.', mode: 'Proxy mode',
            environment: 'Follow DSH launch environment', custom: 'Configure proxy manually', off: 'Proxy off',
            httpProxy: 'HTTP proxy', httpsProxy: 'HTTPS proxy', allProxy: 'Fallback proxy', noProxy: 'Hosts that bypass the proxy',
            httpPlaceholder: 'http://127.0.0.1:7890', httpsPlaceholder: 'http://127.0.0.1:7890',
            allPlaceholder: 'Leave blank to skip fallback', noPlaceholder: 'localhost,127.0.0.1,.example.com',
            hint: 'Custom proxy URLs use http:// or https://; loopback destinations always connect directly.',
            save: 'Save and apply', saving: 'Saving…', saved: 'Saved; proxy configuration is being applied.', saveError: 'Save failed',
          },
        })
        ctx.effect(() => disposeLocale, 'network-proxy: locale')
        const t = ctx.locale.bind('networkProxy')
        const form = ctx.configForms.get(NS)
        let snapshot = form.getSnapshot()
        const listeners = new Set()
        const off = form.subscribe(() => {
          snapshot = form.getSnapshot()
          for (const listener of listeners) listener()
        })
        ctx.effect(() => off, 'network-proxy: config form subscription')
        const source = {
          getSnapshot: () => snapshot,
          subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
        }
        ctx.slots.inject('plugins.item', () => ctx.slots.register({
          name: 'plugins.item', id: 'network-proxy', order: 50,
          label: () => t('summary'), locale: 'networkProxy', inject: () => ({ hooks: { proxyConfig: source } }),
        }, ProxySettings))
      },
    }
  },
})
