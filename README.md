# slack-plugins

Personal plugins for Slack client mods:

- [`slick/`](slick): plugins for [Slick](https://slickclient.net/) ([source](https://github.com/3kh0/slick))
- [`taut/`](taut): plugins for [Taut](https://github.com/jeremy46231/taut)

The same five plugins are available for both mods.

## Plugins

### Channel Lock

Adds **Lock channel** / **Unlock channel** to the right-click menu (sidebar row, channel header or channel link) of channels where you can change posting permissions.

- **Lock** saves the channel's current posting permissions, then sets posting to admins only and turns threads off. If you aren't a workspace admin you stay allowed to post, the same as Slack's own posting permissions dialog does, so you can't lock yourself out.
- **Unlock** restores the saved permissions exactly.

Under the hood it uses Slack's own `channels.prefs.get` / `channels.prefs.set` (`who_can_post`, `can_thread`) thunks, and Slack's `additionalOptionsToShow` selector to decide whether you can manage the channel.

The Slick and Taut versions keep their saved permissions separately, so unlock a channel with the same mod you locked it with.

### Search From User

Adds **Search messages** to a member's profile **⋯** menu (next to **View files**) and to the right-click menu on their name or avatar in chat. It opens search with a **From** filter for that member, the same filter Slack's own search builds, and runs it right away.

### Undo Mark Read

In the Unreads view, press **Ctrl+Z** (**Cmd+Z** on Mac) to undo the last channel you marked read, the same as clicking its **Undo** button. Pressing it again keeps going back through the channels you marked, newest first, and the undone channel becomes the selected one. It's ignored while you're typing in a text box.

### Australian

Adds an Australia button to the message box. Click it to turn upside-down mode on (the button fills in and flips over); while it's on, every message you send goes out upside down, as in `G'day mate!` → `¡ǝʇɐɯ ʎɐp,⅁`. Click it again to turn it off. The setting is also in the plugin's settings.

Letters, digits, punctuation (including curly quotes), arrows, math symbols and a few emoji (👍 ↔ 👎, 🙂 ↔ 🙃) are swapped for upside-down Unicode look-alikes, accents above letters move below them, and the text is reversed, with lines in reverse order. Mentions, user groups, channels, emoji and code are kept as they are. It applies to message edits too, so editing an upside-down message with the mode on turns it back the right way up.

While it's on, emoji are also swapped for the workspace's Australian version of them when one exists, so `:yay:` becomes `:yay_australian:`. It looks for the emoji's name with `australian`, then `aussie`, then `australia` added at the end or the start, joined with `_` or `-` (`yay_australian`, `australian_yay`, `yay-australian`, `australian-yay`, `yay_aussie`, …), and uses the first one the workspace has. Emoji whose name already has one of those words are left alone. The plugin fetches the workspace's custom emoji with `emoji.list` when it starts and every 30 minutes, so an emoji added in the meantime is picked up within half an hour.

### Hold For Actions

Hides the message hover action toolbar (reactions, reply, share, more actions) unless you hold a configured modifier key (**Shift** by default), so hovering messages in narrow panes like threads doesn't cover the sender's name and profile info. Once you open the overflow (**More actions**) menu, the toolbar stays visible until the menu closes, even after you release the key. The hold key (**Shift**, **Alt / Option**, **Ctrl**, or **Cmd / Meta**) and an **Only in threads** toggle (off by default) can be configured in the plugin's settings.

## Slick

### Install

Each plugin is in [`slick/dist/`](slick/dist) as a `.js` file (desktop app and browser extension) and a `.user.js` file (userscript).

**Desktop:** in **Slick Settings > Plugins**, paste one of these links and press **Install from URL**. Slick re-downloads it every few hours and updates it in place.

```
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/ChannelLock.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/SearchFromUser.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/UndoMarkRead.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/Australian.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/HoldForActions.js
```

**Browser extension:** download the `.js` file from a link above and use **Install plugin file…** in the Plugins tab of the Slick toolbar button. Chromium also needs **Allow User Scripts** turned on in the extension's details page. The Firefox Add-ons version can't run user plugins; use the self-hosted xpi instead.

**Userscript:** with Violentmonkey installed next to Slick, open one of these links and Violentmonkey offers to install it:

```
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/ChannelLock.user.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/SearchFromUser.user.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/UndoMarkRead.user.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/Australian.user.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/slick/dist/HoldForActions.user.js
```

Then enable the plugin in Slick's plugin settings.

### Build

Plugin sources are in `slick/plugins/<Name>/` (`meta.ts` plus `index.ts` or `index.tsx`). Build one with a Slick checkout ([Bun](https://bun.sh) required):

```sh
git clone https://github.com/3kh0/slick && cd slick && bun install
bun run build:plugin /path/to/slack-plugins/slick/plugins/ChannelLock /path/to/slack-plugins/slick/dist/ChannelLock.js
```

This writes `ChannelLock.js` and `ChannelLock.user.js`. Slick's plugin docs are in its [`src/plugins/README.md`](https://github.com/3kh0/slick/blob/main/src/plugins/README.md).

## Taut

### Install

Download a plugin from one of these links, then install the file from `Preferences` > `Taut`:

```
https://raw.githubusercontent.com/ingoau/slack-plugins/main/taut/dist/ChannelLock.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/taut/dist/SearchFromUser.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/taut/dist/UndoMarkRead.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/taut/dist/Australian.js
https://raw.githubusercontent.com/ingoau/slack-plugins/main/taut/dist/HoldForActions.js
```

### Build

Plugin sources are in `taut/plugins/`. Build one with a Taut checkout:

```sh
git clone https://github.com/jeremy46231/taut && cd taut && npm ci
npm run build:user-plugin -- /path/to/slack-plugins/taut/plugins/ChannelLock.tsx /path/to/slack-plugins/taut/dist/ChannelLock.js
```

## License

[WTFPL](LICENSE).
