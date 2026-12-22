# Platsch als Hintergrund für KDE Plasma 6

![Vorschau](docs/vorschau.jpg)

Ein lebendiges Farbbecken für den Desktop: Strahlen fallen von oben, Farben mischen sich in langsamen Wirbeln, Kleckse hüpfen herum, und ein Oktopus wohnt im Wasser. Fährst du mit der Maus durchs Wasser, rührst du es um, ganz ohne Taste. Ein Linksklick auf den Desktop spritzt neue Farbe hinein.

Gemacht für CachyOS und andere Arch-Systeme mit **Plasma 6**. Die Flüssigkeit stammt aus dem Startmenü des Spiels [„Platsch“](https://github.com/Axsel1-eins/water-sort-puzzle). Alles läuft auf deinem Rechner, ohne Internet.

> **Stand der Prüfung:** Die Animation und die Bedienlogik sind unter Windows mit echtem Qt getestet, die Plasma-Teile dabei nachgebaut. Auf einem echten Plasma-Desktop ist das Plugin noch nicht gelaufen. Wenn etwas hakt, bitte ein [Issue](https://github.com/Axsel1-eins/platsch-wallpaper/issues) schreiben.

## Installieren

```bash
git clone https://github.com/Axsel1-eins/platsch-wallpaper.git
cd platsch-wallpaper
./install.sh
```

Fehlen Pakete, meist nur `qt6-webengine`, installiert das Skript sie mit `pacman` und fragt dafür nach deinem Passwort. Dein jetziger Hintergrund bleibt, bis du selbst wechselst:

**Rechtsklick auf den Desktop → „Arbeitsfläche und Hintergrundbild einrichten“ → Typ „Platsch“ → Anwenden**

**Aktualisieren:** im selben Ordner `git pull && ./install.sh`, danach neu anmelden oder `systemctl --user restart plasma-plasmashell.service`.

**Entfernen:** zuerst einen anderen Hintergrund wählen, dann `./uninstall.sh`.

## Einstellungen

Alle stehen im selben Fenster, in dem du den Hintergrund auswählst.

| Einstellung | Bedeutung | Vorgabe |
|---|---|---|
| Füllhöhe | wie hoch das Becken steht | 45 % |
| Mischstärke | 0 %: Farben bleiben getrennt, auch unter der Maus; je höher, desto stärker und weicher mischen Wirbel und Maus | 25 % |
| Strahlen | so viele fallen gleichzeitig, ohne Obergrenze; die Zahl lässt sich eintippen. Über 40 kommen nur so viele dazu, wie das Gerät flüssig schafft | 8 |
| Kleckse, Oktopus | Bewohner an oder aus | an |
| Maus | auf Bewegung und Linksklick reagieren | an |
| Bilder je Sekunde | 20 bis 144 | 60 |
| Leistung | wie sparsam gerechnet wird, siehe unten | Automatisch |
| Pause | hält an, solange ein maximiertes oder Vollbild-Fenster den Bildschirm bedeckt | an |

## Auf dem Notebook

Bei „Automatisch“ misst Platsch ständig mit. Kommt der Prozessor oder die Grafik nicht nach, wird die Flüssigkeit nach ein paar Sekunden schrittweise gröber und geht zuletzt auf 30 Bilder je Sekunde. Du musst also nichts einstellen.

Willst du den Akku schonen, wähle bei Leistung „Notebook-Akku“ und lass die Pause eingeschaltet.

## Wenn etwas nicht klappt

| Problem | Lösung |
|---|---|
| „Platsch“ fehlt in der Liste | Das Einstellungsfenster schließen und neu öffnen, sonst neu anmelden |
| Nur eine violette Fläche | `pacman -Q qt6-webengine` prüfen, dann neu anmelden. Danach hilft `journalctl --user -b -u plasma-plasmashell.service` |
| `pacman` findet Dateien nicht (404) | erst das System aktualisieren: `sudo pacman -Syu`, dann `./install.sh` |
| Ruckelt trotz allem | Leistung auf „Notebook-Akku“. Ohne Grafikbeschleunigung rechnet der Prozessor allein, dann hilft ein passender Grafiktreiber |
| Maus wirkt nicht | „Maus“ in den Einstellungen prüfen. Über Fenstern und Leisten reagiert Platsch absichtlich nicht |
| Plasma startet nach einem Absturz ohne Desktop | `systemctl --user restart plasma-plasmashell.service` |

Ein Klick auf ein Symbol spritzt auch dahinter. Das ist Absicht, das Symbol funktioniert normal.

## Aufbau

```
install.sh, uninstall.sh
package/metadata.json             Beschreibung für Plasma
package/contents/config/main.xml  Einstellungen und Vorgaben
package/contents/ui/              Einbindung in Plasma, Einstellungsdialog, Fenstererkennung
package/contents/web/             die Animation, läuft auch allein im Browser
```

Zum Ausprobieren ohne Plasma `package/contents/web/index.html` im Browser öffnen. Einstellungen gehen dort über die Adresse: `index.html?fill=60&jets=4&mix=80&quality=3`.
