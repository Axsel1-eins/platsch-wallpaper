import QtQuick
import org.kde.taskmanager as TaskManager

// Gibt es auf diesem Bildschirm und dieser Arbeitsfläche ein maximiertes oder Vollbild-Fenster?
Item {
    id: watch
    property rect screenGeometry
    property bool covered: false

    function check() {
        const role = TaskManager.AbstractTasksModel;
        let found = false;
        for (let i = 0; i < tasks.count && !found; i++) {
            const at = tasks.index(i, 0);
            found = tasks.data(at, role.IsWindow) === true && tasks.data(at, role.IsMinimized) !== true
                 && (tasks.data(at, role.IsMaximized) === true || tasks.data(at, role.IsFullScreen) === true);
        }
        covered = found;
    }

    TaskManager.VirtualDesktopInfo { id: desktops }
    TaskManager.ActivityInfo { id: activities }
    TaskManager.TasksModel {
        id: tasks
        groupMode: TaskManager.TasksModel.GroupDisabled
        screenGeometry: watch.screenGeometry
        filterByScreen: true
        activity: activities.currentActivity
        filterByActivity: true
        virtualDesktop: desktops.currentDesktop
        filterByVirtualDesktop: true
        onDataChanged: later.restart()
        onCountChanged: later.restart()
    }
    Timer {
        id: later
        interval: 200
        running: true
        onTriggered: watch.check()
    }
}
