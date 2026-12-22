import QtQuick
import QtQuick.Window
import QtWebEngine
import org.kde.plasma.plasmoid

WallpaperItem {
    id: root

    readonly property var settings: ({
        fps: configuration.Fps,
        quality: configuration.Quality,
        fill: configuration.Fill,
        jets: configuration.Jets,
        mix: configuration.Mix,
        blobs: configuration.Blobs,
        octo: configuration.Octo,
        mouse: configuration.Mouse
    })
    readonly property bool paused: configuration.PauseCovered && watch.item !== null && watch.item.covered
    property bool ready: false
    property int crashes: 0

    function call(code) {
        if (ready) {
            web.runJavaScript("window.Platsch && Platsch." + code);
        }
    }
    onSettingsChanged: call("set(" + JSON.stringify(settings) + ")")
    onPausedChanged: call("pause(" + paused + ")")

    Rectangle {
        anchors.fill: parent
        color: "#24134f"
    }

    WebEngineView {
        id: web
        anchors.fill: parent
        enabled: false      // nimmt selbst keine Klicks an, darum bleibt der Rechtsklick beim Desktop-Menü
        audioMuted: true
        backgroundColor: "#24134f"
        settings.showScrollBars: false

        onLoadingChanged: info => {
            root.ready = info.status === WebEngineView.LoadSucceededStatus;
            root.call("set(" + JSON.stringify(root.settings) + ")");
            root.call("pause(" + root.paused + ")");
        }
        onContextMenuRequested: request => request.accepted = true
        onRenderProcessTerminated: {
            root.ready = false;
            if (root.crashes++ < 3) {
                revive.start();
            }
        }
        Component.onCompleted: {
            const query = Object.keys(root.settings).map(k => k + "=" + root.settings[k]).join("&");
            url = Qt.resolvedUrl("../web/index.html") + "?" + query;
        }
    }
    Timer {
        id: revive
        interval: 3000
        onTriggered: web.reload()
    }

    Loader {
        id: watch
        active: root.configuration.PauseCovered
        source: "WindowWatch.qml"
        onLoaded: item.screenGeometry = Qt.binding(() => Qt.rect(root.Screen.virtualX, root.Screen.virtualY, root.Screen.width, root.Screen.height))
    }

    /* ---- Maus ----
       Über dem Hintergrund liegt die Ordneransicht mit den Symbolen. Sie kann Bewegungen für sich behalten, darum liegen zwei
       durchsichtige Ebenen über allem. Beide sehen nur zu und halten nichts auf: Symbole, Auswahlrahmen und Rechtsklick arbeiten wie immer. */
    MouseArea {             // hält Bewegungen von der Webansicht fern, wenn keine Ordneransicht da ist
        anchors.fill: parent
        acceptedButtons: Qt.NoButton
        hoverEnabled: true
    }

    property var watchers: []
    property point pointer

    function detach() {
        watchers.forEach(w => w.destroy());
        watchers = [];
    }
    function attach() {
        detach();
        const window = root.Window.window;
        if (!window || !configuration.Mouse) {
            return;
        }
        watchers = [hover.createObject(window.contentItem), press.createObject(window.contentItem)];
    }
    function at(scene) {
        return root.mapFromItem(null, scene.x, scene.y);
    }
    function moved(scene) {
        pointer = at(scene);
        if (!send.running) {
            send.start();
        }
        idle.restart();
    }
    readonly property var mouseHome: [root.Window.window, configuration.Mouse]
    onMouseHomeChanged: attach()
    Component.onCompleted: attach()
    Component.onDestruction: detach()

    // Qt fragt bei jeder Bewegung zuerst die oberste Ebene, ob der Zeiger in ihr liegt. Sie merkt sich die Stelle und sagt immer Nein.
    // So braucht es keine gedrückte Taste, und alles darunter bekommt die Bewegung trotzdem.
    Component {
        id: hover
        Item {
            id: layer
            property point last: Qt.point(-1, -1)
            anchors.fill: parent
            z: 1000001
            containmentMask: QtObject {
                function contains(point: point): bool {
                    if (point.x !== layer.last.x || point.y !== layer.last.y) {
                        layer.last = point;
                        root.moved(layer.mapToItem(null, point.x, point.y));
                    }
                    return false;
                }
            }
            HoverHandler {}     // ohne ihn fragt Qt diese Ebene nicht
        }
    }
    Component {
        id: press
        Item {
            anchors.fill: parent
            z: 1000000
            PointHandler {
                acceptedButtons: Qt.LeftButton
                onPointChanged: {       // mit gedrückter Taste meldet Qt keine Hover-Bewegung, also von hier
                    if (active) {
                        root.moved(point.scenePosition);
                    }
                }
                onActiveChanged: {
                    if (active) {
                        const p = root.at(point.scenePosition);
                        root.call("down(" + p.x + "," + p.y + ")");
                    }
                }
            }
        }
    }
    Timer {                 // höchstens eine Meldung je Bild, auch bei Mäusen mit 1000 Hertz
        id: send
        interval: 16
        onTriggered: root.call("move(" + root.pointer.x + "," + root.pointer.y + ")")
    }
    Timer {                 // Zeiger ruht oder ist woanders
        id: idle
        interval: 1500
        onTriggered: root.call("leave()")
    }
}
