# Calculator in Menu

An [Omarchy](https://omarchy.org/) shell plugin with a **built-in expression
calculator** for the command menu, plus a small **service bridge** so other
menu plugins (for example [OmaWheel](https://github.com/Compourri/OmaWheel))
can show the same calculator result.

The bundled menu is the Omarchy command menu with the calculator added: open
it from the bar icon (or your menu keybinding), type an arithmetic expression
in the search line — the matching row shows the result right away, and `Enter`
copies it to the clipboard. Everything else works like the built-in Omarchy
menu.

## Calculator in the search line

- Type an expression instead of a search term: `8+1`, `(2+3)*4`, `2^10`,
  `15%4`, `3,5*2` (comma accepted as the decimal separator).
- The row shows the answer: `8+1 = 9` — **Enter to copy**.
- Supported: `+ - * / % ^`, parentheses, unary minus, and math functions and
  constants: `sin cos tan asin acos atan atan2 deg sqrt cbrt abs exp ln log
  log2 floor ceil round min max pow hypot sign fact`, `pi`, `e`, `tau`.
  Trig is in radians — `sin(deg(90)) = 1`; multi-argument functions separate
  arguments with `;` (`atan2(1;1)`), since the comma is the decimal
  separator. Evaluated by a recursive-descent parser inside the plugin —
  no `eval()`, no shell.

## Install

```bash
omarchy plugin add https://github.com/xpmaekr/nazk.calculator-in-menu
```

Then add the **Calculator in Menu** bar widget (it replaces the built-in menu
button), for example:

```bash
omarchy bar put nazk.calculator-in-menu --section left
```

Or open the menu directly:

```bash
omarchy-shell shell toggle nazk.calculator-in-menu '{"menu":"root"}'
```

## Use it inside another menu plugin

The plugin ships a lightweight service (`Service.qml`) that evaluates
expressions on demand. It does not replace or change your bar/menu. Enable
the service without putting the widget on the bar by adding this entry to
the `plugins` array in `~/.config/omarchy/shell.json` (keep your existing
entries):

```json
{ "id": "nazk.calculator-in-menu" }
```

Then reload the shell plugins (or restart the shell):

```bash
omarchy-shell shell reloadPlugins
```

Quick check from a terminal:

```bash
omarchy-shell nazk.calculator-in-menu calcRow "8+1"
# {"query":"8+1","shown":"9","label":"8+1 = 9","detail":"Enter to copy"}
```

Any QML plugin that imports `qs.Commons` can call the service synchronously
in-process through the shell's shared IPC registry:

```qml
import qs.Commons

// Returns { query, shown, label, detail } for an arithmetic expression,
// or null for normal search text / if the calculator is not installed.
function calcMatchFor(text) {
  var q = String(text || "").trim()
  if (!q) return null
  try {
    var reply = IpcRegistry.call("nazk.calculator-in-menu", "calcRow", [q])
    if (!reply || !reply.ran || !reply.output) return null
    var row = JSON.parse(String(reply.output))
    return row && row.shown ? row : null
  } catch (e) {
    return null
  }
}

// On Enter, while a result is shown:
IpcRegistry.call("nazk.calculator-in-menu", "copyResult", [row.shown, row.label])
```

`calcRow(query)` returns an empty string when the query is not a complete
arithmetic expression, so the menu keeps behaving as usual. `copyResult(shown,
label)` copies the result with `wl-copy`, notifies with `notify-send`, and
returns `true`/`false`. If the calculator plugin is not installed or its
service is not enabled, `IpcRegistry.call` returns `{ ran: false }` and the
menu can fall back to its normal search.

OmaWheel can use this exact bridge in its `Menu.qml`: while a query is an
arithmetic expression, the hub shows `8+1 = 9` with "Enter to copy", and
Enter copies the result and closes the menu. The same few lines can be added
to any other menu plugin.

## Tests

The parser, formatter and clipboard command are shared through `Calc.js` and
can be tested with plain Node.js:

```bash
node test/calc.test.js
```

## Removal

```bash
omarchy bar remove nazk.calculator-in-menu
omarchy plugin remove nazk.calculator-in-menu
```

If you enabled the plugin only as a service, also remove its
`{ "id": "nazk.calculator-in-menu" }` entry from `plugins` in
`~/.config/omarchy/shell.json`. If you replaced the built-in menu with this
plugin, re-enable the built-in `omarchy.menu` and put it back on the bar.

## External dependencies

The plugin is pure QML inside the Omarchy shell and uses only tools that ship
with Omarchy:

- `wl-copy` (wl-clipboard) — copying the calculator result on Enter
- `notify-send` (libnotify) — the "Copied" notification

No network access, no daemons, no privileged commands, no external packages
beyond what Omarchy already installs.

## Safe install and removal

- Pure QML + the two shell tools above; the plugin never writes user
  configuration.
- Removing the plugin removes the menu, the bar icon and the calculator with
  it; the built-in `omarchy.menu` can be re-enabled at any time.
- The user menu extension at `~/.config/omarchy/extensions/omarchy-menu.jsonc`
  keeps working and merges on top of the defaults exactly like the built-in
  menu.

## License

MIT — see [LICENSE](LICENSE).
