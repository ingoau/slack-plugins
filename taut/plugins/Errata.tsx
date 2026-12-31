// Adds Errata (https://github.com/ingoau/errata) to Slack: Alt+Shift+F opens a
// form for a bug or idea, and sends it to your own Errata server

import { TautPlugin } from '$taut'

type Sdk = typeof import('errata-sdk')

type PluginInfo = { id: string; running: boolean; error: string | null }

const PANEL_CSS = `
.taut-errata__panel { display: flex; flex-direction: column; gap: 12px; margin-bottom: 16px; }
.taut-errata__panel p { margin: 0; }
.taut-errata__buttons { display: flex; gap: 8px; }
`

export default class Errata extends TautPlugin<typeof Errata> {
  static readonly id = 'Errata'
  static readonly pluginName = 'Errata'
  static readonly description =
    'Press Alt+Shift+F (Option+Shift+F on Mac) to write a bug or idea about Slack or your plugins and send it to your Errata server'
  static readonly authors = [
    { name: 'Ingo Wolf', url: 'https://github.com/ingoau' },
  ]
  static readonly category = 'app'
  static readonly defaultConfig = { enabled: false }

  private sdk: Sdk | null = null

  async start(): Promise<void> {
    // it's part of this file, but only runs from here on: it sends leftover notes once it's loaded
    const sdk = await import('errata-sdk')
    sdk.configure({ version: clientInfo().client })
    sdk.setEnabled(true)
    this.sdk = sdk

    this.api.setStyle(PANEL_CSS, 'panel')

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.code !== 'KeyF' ||
        !event.altKey ||
        !event.shiftKey ||
        event.ctrlKey ||
        event.metaKey
      )
        return
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat) this.writeNote(sdk)
    }
    window.addEventListener('keydown', onKeyDown, {
      capture: true,
      signal: this.api.signal,
    })

    this.log('Started')
  }

  stop(): void {
    // closed rather than removed, so that the SDK knows it's gone, what was typed is kept as a draft
    document
      .querySelector('errata-dialog')
      ?.shadowRoot?.querySelector('dialog')
      ?.close()
  }

  dataPanel(): React.ReactNode {
    return this.sdk && <this.Panel sdk={this.sdk} />
  }

  /** asks for a connection code first if there's none yet, resolves once the form is closed */
  private writeNote(sdk: Sdk): Promise<void> {
    const info = JSON.stringify(clientInfo(), null, 2)
    return sdk.open({
      attachments: [
        new File([info], 'slack-client.json', { type: 'application/json' }),
      ],
    })
  }

  private Panel = ({ sdk }: { sdk: Sdk }) => {
    const { Button } = this.api.elements
    const [connected, setConnected] = React.useState(sdk.isConnected)
    const refresh = () => setConnected(sdk.isConnected())
    return (
      <div className="taut-errata__panel">
        <p>
          {connected
            ? 'Press Alt+Shift+F (Option+Shift+F on Mac) anywhere in Slack to write a note.'
            : 'Create a project for Slack in your Errata dashboard, click Add device, then paste the connection code here.'}
        </p>
        <div className="taut-errata__buttons">
          <Button
            type={connected ? 'outline' : 'primary'}
            size="small"
            onClick={() => this.writeNote(sdk).then(refresh)}
          >
            {connected ? 'Write a note' : 'Connect'}
          </Button>
          {connected && (
            <Button
              type="outline"
              size="small"
              onClick={() => {
                sdk.disconnect()
                refresh()
              }}
            >
              Disconnect
            </Button>
          )}
        </div>
      </div>
    )
  }
}

/** what a note says about the Slack client it was written in */
function clientInfo() {
  const { TautBridge, __tautPluginManager } = globalThis as {
    TautBridge?: { loader?: string; loaderVersion?: string }
    __tautPluginManager?: { getPluginInfo?(): PluginInfo[] }
  }
  const { buildNumber, versionHash } = document.documentElement.dataset
  const plugins = __tautPluginManager?.getPluginInfo?.() ?? []
  return {
    client: `Taut ${TautBridge?.loaderVersion ?? ''}`.trim(),
    loader: TautBridge?.loader,
    slackBuild: buildNumber,
    slackCommit: versionHash,
    plugins: plugins.filter(({ running }) => running).map(({ id }) => id),
    pluginErrors: Object.fromEntries(
      plugins.flatMap(({ id, error }) => (error ? [[id, error]] : []))
    ),
  }
}
