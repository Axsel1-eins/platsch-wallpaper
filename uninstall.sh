#!/usr/bin/env bash
# Entfernt den Hintergrund „Platsch“. Installierte Pakete wie qt6-webengine bleiben, andere Programme brauchen sie vielleicht.
set -euo pipefail

ID="io.github.axsel1eins.platsch"
TYPE="Plasma/Wallpaper"

[ "$(id -u)" -ne 0 ] || { echo "Bitte ohne sudo starten." >&2; exit 1; }
command -v kpackagetool6 >/dev/null || { echo "kpackagetool6 fehlt (Paket kpackage)." >&2; exit 1; }

if kpackagetool6 --type "$TYPE" --show "$ID" >/dev/null 2>&1; then
  echo "Ist Platsch gerade dein Hintergrund, wähle am besten zuerst einen anderen."
  read -r -p "Platsch jetzt entfernen? [j/N] " answer || answer=""
  case "$answer" in
    j|J|ja|Ja) kpackagetool6 --type "$TYPE" --remove "$ID"; echo "Entfernt." ;;
    *) echo "Nichts geändert." ;;
  esac
else
  echo "Platsch ist nicht installiert."
fi
