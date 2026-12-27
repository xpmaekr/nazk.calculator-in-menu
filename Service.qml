import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import "Calc.js" as Calc

// Calculator bridge for other Omarchy shell menu plugins.
//
// Any menu that imports qs.Commons can query this synchronously in-process:
//
//   var reply = IpcRegistry.call("nazk.calculator-in-menu", "calcRow", [query])
//   var row = reply && reply.ran && reply.output ? JSON.parse(reply.output) : null
//
// and on Enter copy the result:
//
//   IpcRegistry.call("nazk.calculator-in-menu", "copyResult", [row.shown, row.label])
//
// The same functions are reachable over the shell socket:
//   omarchy-shell nazk.calculator-in-menu calcRow "8+1"
Item {
  id: root

  property var shell: null
  property var manifest: null

  function calcRow(query) {
    var res = Calc.result(query)
    return res ? JSON.stringify(res) : ""
  }

  function copyResult(shown, label) {
    var value = String(shown || "")
    if (!value) return false
    Util.execDetached(Calc.copyCommand(value, String(label || value), Util.shellQuote))
    return true
  }

  IpcHandler {
    id: handler
    // Same registration dance as qs.Commons' ShellIpc, so the handler is
    // reachable both via `omarchy-shell` and in-process via IpcRegistry.call.
    target: "nazk.calculator-in-menu"
    enabled: IpcRegistry.leads(handler, IpcRegistry.revision)
    onTargetChanged: IpcRegistry.touch()
    Component.onCompleted: IpcRegistry.register(handler)
    Component.onDestruction: IpcRegistry.unregister(handler)

    function calcRow(query: string): string {
      return root.calcRow(query)
    }

    function copyResult(shown: string, label: string): bool {
      return root.copyResult(shown, label)
    }
  }
}
