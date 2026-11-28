import QtQuick
import qs.Ui

BarWidget {
  id: root
  moduleName: "nazk.calculator-in-menu"

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  BarIconButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: "\ue900"
    fontFamily: "omarchy"
    onPressed: function(button) {
      if (!root.bar) return
      if (button === Qt.RightButton) root.bar.run("xdg-terminal-exec")
      else root.bar.run("omarchy-shell shell toggle nazk.calculator-in-menu '{\"menu\":\"root\"}'")
    }
  }
}
