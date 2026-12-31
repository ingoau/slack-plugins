// Adds Errata (https://github.com/ingoau/errata) to Slack: Alt+Shift+F opens a form for a bug or
// idea, and sends it to your own Errata server.

import { SlickPlugin } from '$slick';
import { clientInfo } from './client.ts';
import * as meta from './meta.ts';

type Sdk = typeof import('errata-sdk');

const PANEL_CSS = `
.slick-errata-panel { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; }
.slick-errata-panel p { margin: 0; color: var(--dt_color-content-sec, #9a9a9a); font-size: 13px; }
.slick-errata-buttons { display: flex; gap: 8px; }
`;

export default class Errata extends SlickPlugin<typeof meta.settings> {
  static readonly requiredAPIs = ['elements'] as const;
  static readonly id = meta.id;
  static readonly pluginName = meta.pluginName;
  static readonly description = meta.description;
  static readonly category = meta.category;
  static readonly defaultEnabled = meta.defaultEnabled;
  static readonly settings = meta.settings;

  async start(): Promise<void> {
    // It's part of this file, but only runs from here on: it sends leftover notes once it's loaded.
    const sdk = await import('errata-sdk');
    sdk.configure({ version: clientInfo(this.api.loader).client });
    sdk.setEnabled(true);

    this.api.setStyle(PANEL_CSS, 'panel');
    this.api.settings.panel(() => <this.Panel sdk={sdk} />);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyF' || !event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) void this.writeNote(sdk);
    };
    window.addEventListener('keydown', onKeyDown, { capture: true, signal: this.api.signal });
  }

  stop(): void {
    // Closed rather than removed, so that the SDK knows it's gone. What was typed is kept as a draft.
    document.querySelector('errata-dialog')?.shadowRoot?.querySelector('dialog')?.close();
  }

  /** Asks for a connection code first if there's none yet. Resolves once the form is closed. */
  private writeNote(sdk: Sdk): Promise<void> {
    const info = JSON.stringify(clientInfo(this.api.loader), null, 2);
    return sdk.open({ attachments: [new File([info], 'slack-client.json', { type: 'application/json' })] });
  }

  private Panel = ({ sdk }: { sdk: Sdk }) => {
    const { Button } = this.api.elements;
    const [connected, setConnected] = React.useState(sdk.isConnected);
    const refresh = () => setConnected(sdk.isConnected());
    return (
      <div className="slick-errata-panel">
        <p>
          {connected
            ? 'Press Alt+Shift+F (Option+Shift+F on Mac) anywhere in Slack to write a note.'
            : 'Create a project for Slack in your Errata dashboard, click Add device, then paste the connection code here.'}
        </p>
        <div className="slick-errata-buttons">
          <Button
            type={connected ? 'outline' : 'primary'}
            size="small"
            onClick={() => void this.writeNote(sdk).then(refresh)}
          >
            {connected ? 'Write a note' : 'Connect'}
          </Button>
          {connected && (
            <Button
              type="outline"
              size="small"
              onClick={() => {
                sdk.disconnect();
                refresh();
              }}
            >
              Disconnect
            </Button>
          )}
        </div>
      </div>
    );
  };
}
