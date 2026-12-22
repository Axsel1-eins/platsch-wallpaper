import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import org.kde.kirigami as Kirigami

// Plasma liest und schreibt die Eigenschaften cfg_<Name>; die Namen stehen in ../config/main.xml.
Kirigami.FormLayout {
    id: root
    twinFormLayouts: parentLayout

    property alias formLayout: root
    property int cfg_Fps
    property int cfg_Quality
    property int cfg_Fill
    property int cfg_Jets
    property int cfg_Mix
    property alias cfg_Blobs: blobs.checked
    property alias cfg_Octo: octo.checked
    property alias cfg_Mouse: mouse.checked
    property alias cfg_PauseCovered: pauseCovered.checked

    component Percent: RowLayout {
        id: percent
        property alias from: slider.from
        property alias to: slider.to
        property int value
        signal moved(int value)

        QQC2.Slider {
            id: slider
            Layout.preferredWidth: Kirigami.Units.gridUnit * 12
            stepSize: 5
            snapMode: QQC2.Slider.SnapAlways
            value: percent.value
            onMoved: percent.moved(Math.round(value))
        }
        QQC2.Label { text: percent.value + " %" }
    }

    Percent {
        Kirigami.FormData.label: "Füllhöhe:"
        from: 10
        to: 90
        value: root.cfg_Fill
        onMoved: value => root.cfg_Fill = value
    }
    Percent {
        Kirigami.FormData.label: "Mischstärke:"
        from: 0
        to: 100
        value: root.cfg_Mix
        onMoved: value => root.cfg_Mix = value
    }
    QQC2.SpinBox {
        Kirigami.FormData.label: "Strahlen:"
        from: 0
        to: 2147483647      // größte Zahl, die Qt hier kennt: keine Obergrenze
        editable: true
        Layout.preferredWidth: Kirigami.Units.gridUnit * 8
        value: root.cfg_Jets
        onValueModified: root.cfg_Jets = value
    }
    QQC2.CheckBox {
        id: blobs
        Kirigami.FormData.label: "Bewohner:"
        text: "Kleckse"
    }
    QQC2.CheckBox {
        id: octo
        text: "Oktopus"
    }
    QQC2.CheckBox {
        id: mouse
        Kirigami.FormData.label: "Maus:"
        text: "Auf Bewegung und Linksklick reagieren"
    }

    Item { Kirigami.FormData.isSection: true }

    QQC2.SpinBox {
        Kirigami.FormData.label: "Bilder je Sekunde:"
        from: 20
        to: 144
        stepSize: 5
        value: root.cfg_Fps
        onValueModified: root.cfg_Fps = value
    }
    QQC2.ComboBox {
        Kirigami.FormData.label: "Leistung:"
        model: ["Automatisch", "Sparsam", "Sehr sparsam", "Notebook-Akku (höchstens 30 Bilder)"]
        currentIndex: root.cfg_Quality
        onActivated: index => root.cfg_Quality = index
    }
    QQC2.CheckBox {
        id: pauseCovered
        text: "Pause bei maximiertem oder Vollbild-Fenster"
    }
}
