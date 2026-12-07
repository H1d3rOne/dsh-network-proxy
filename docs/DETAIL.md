# Network proxy

Configure process-wide HTTP routing used by DeepSeek Harness `fetch` clients.

## Configure from DSH

Open **Plugins**, select **Network proxy**, and open the `network-proxy` row configuration. Choose a mode, enter the proxy URL values and bypass list, then select **Save and apply**. The saved values are persisted in the profile configuration; changing them restarts this Host plugin and installs the new process-wide dispatcher.

- `environment`: use `http_proxy`, `https_proxy`, `all_proxy`, and `no_proxy` inherited at launch.
- `custom`: set HTTP/HTTPS proxy URLs and the bypass list in the page.
- `off`: use direct routing.

The bundled DSH proxy resolver accepts `http://` and `https://` proxy URLs. SOCKS and PAC URLs are not supported by the current runtime resolver. Loopback destinations are always direct; additional `noProxy` entries accept host/domain suffixes and optional ports. Use comma-separated entries; CIDR notation is not matched.

This routes in-process Node `fetch` clients, including model and HTTP web requests. It does not configure model-authored programs, worker threads, non-Node subprocesses, telemetry's dedicated transport, or the operating system's proxy settings. Proxy URLs with credentials are stored in plugin configuration, so prefer a local proxy endpoint or launch environment variables when credentials are required.

## Example

```yaml
- id: network-proxy
  name: '@h1derone/dsh-network-proxy'
  config:
    mode: custom
    httpProxy: 'http://127.0.0.1:7890'
    httpsProxy: 'http://127.0.0.1:7890'
    allProxy: ''
    noProxy: 'localhost,127.0.0.1,.internal.example'
```

The proxy fields are volatile: saving changes updates the process-wide dispatcher in place; no DSH restart is required.
