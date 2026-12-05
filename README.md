# Calculator in Menu

An [Omarchy](https://omarchy.org/) shell plugin: the Omarchy command menu with
a **built-in expression calculator**. Open the menu from the bar icon (or your
menu keybinding), type an arithmetic expression in the search line — the
matching row shows the result right away, and `Enter` copies it to the
clipboard. Everything else works like the built-in Omarchy menu.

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

## Removal

```bash
omarchy bar remove nazk.calculator-in-menu
omarchy plugin remove nazk.calculator-in-menu
```

If you replaced the built-in menu with this plugin, re-enable the built-in
`omarchy.menu` and put it back on the bar.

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
