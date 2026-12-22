#!/usr/bin/env bash
# Installiert oder aktualisiert den Hintergrund „Platsch“ für KDE Plasma 6. Darf beliebig oft laufen.
set -euo pipefail

ID="io.github.axsel1eins.platsch"
TYPE="Plasma/Wallpaper"
HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"

say()  { printf '\033[1;35m▸\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m✗\033[0m %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -ne 0 ] || fail "Bitte ohne sudo starten. Nach dem Passwort wird gefragt, falls Pakete fehlen."
[ -f "$HERE/package/metadata.json" ] || fail "Der Ordner package fehlt. Bitte das ganze Repo klonen."

# Plasma 6?
command -v plasmashell >/dev/null || fail "KDE Plasma wurde nicht gefunden."
version="$(plasmashell --version 2>/dev/null | grep -oE '[0-9]+(\.[0-9]+)+' | head -n 1 || true)"
case "$version" in
  6.*) say "Plasma $version gefunden." ;;
  *)   fail "Plasma 6 wird gebraucht, gefunden: ${version:-unbekannt}." ;;
esac

# Fehlende Pakete: Webansicht, Werkzeug zum Installieren, Fensterliste für die Pause
needed=(qt6-webengine kpackage plasma-workspace)
if command -v pacman >/dev/null; then
  missing="$(pacman -T "${needed[@]}" || true)"
  if [ -n "$missing" ]; then
    mapfile -t list <<<"$missing"
    say "Es fehlen: ${list[*]}. pacman fragt gleich nach deinem Passwort."
    sudo pacman -S --needed "${list[@]}" || fail "pacman konnte nicht alles installieren. Meist hilft zuerst: sudo pacman -Syu"
  else
    say "Alle Abhängigkeiten sind schon da."
  fi
else
  say "Kein pacman gefunden. Bitte selbst sicherstellen, dass QtWebEngine für Qt 6 (QML-Modul) installiert ist."
fi
command -v kpackagetool6 >/dev/null || fail "kpackagetool6 fehlt (Paket kpackage)."

# Installieren oder aktualisieren
if kpackagetool6 --type "$TYPE" --show "$ID" >/dev/null 2>&1; then
  say "Platsch wird aktualisiert."
  kpackagetool6 --type "$TYPE" --upgrade "$HERE/package"
  updated=1
else
  say "Platsch wird installiert."
  kpackagetool6 --type "$TYPE" --install "$HERE/package"
  updated=0
fi

echo
say "Fertig. Dein jetziger Hintergrund ist unverändert."
echo "  Nächster Schritt: Rechtsklick auf den Desktop → „Arbeitsfläche und Hintergrundbild einrichten“"
echo "  → oben bei Typ „Platsch“ wählen → Anwenden. Dort stehen auch alle Einstellungen."
if [ "$updated" -eq 1 ]; then
  echo "  Läuft Platsch schon, zeigt sich die neue Fassung nach dem Neuanmelden oder mit:"
  echo "    systemctl --user restart plasma-plasmashell.service"
fi
