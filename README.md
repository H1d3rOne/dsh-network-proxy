# DSH network proxy

Configures outbound HTTP proxy routing for DeepSeek Harness in-process Node `fetch` traffic. It uses the HTTP proxy dispatcher shipped with DSH; the plugin does not replace or patch DSH core files.

## Features

- **Follow launch environment**: reads `http_proxy`, `https_proxy`, `all_proxy`, and `no_proxy` from the DSH process environment.
- **Manual settings**: set HTTP and HTTPS proxy URLs, a shared fallback, and comma-separated bypass hosts in the DSH Plugins settings page.
- **Direct mode**: turn off proxy routing for in-process requests.
- **Live apply**: volatile configuration changes rebuild the process-level dispatcher without restarting DSH.
- **Loopback bypass**: localhost and loopback addresses remain direct to avoid routing DSH's local UI through itself.

## Configure in DSH

Open **Plugins → 内置插件 → 网络代理** (English UI: **Plugins → Built-in plugins → Network proxy**). Choose a mode, fill in the proxy settings if using manual mode, then select **保存并应用 / Save and apply**.

Example manual values:

```text
HTTP proxy:  http://127.0.0.1:7890
HTTPS proxy: http://127.0.0.1:7890
Bypass:      localhost,127.0.0.1,.internal.example
```

Only `http://` and `https://` proxy URLs are supported by the DSH dispatcher. SOCKS and PAC URLs are not supported. Bypass entries accept hosts/domain suffixes and optional ports; CIDR notation is not matched.

## Coverage

The dispatcher covers DSH in-process Node `fetch` clients, including LLM and HTTP web requests. It does not configure model-authored programs, worker threads, non-Node child processes, telemetry's dedicated transport, or operating-system proxy settings.

## Development

The plugin is a DSH bundle with a Host half and a Web Client settings page. Local tests:

```sh
node --check index.js
node --check client.js
node --test test/plugin.test.mjs
```

## License

MIT. See [LICENSE](LICENSE).
