#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
nodepath=$(command -v node)
app="$HOME/Applications/LOM Server Launcher.app"
mkdir -p "$HOME/Applications"
if [ -e "$app" ] && [ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$app/Contents/Info.plist")" != com.tanisperez.lom-launcher ]; then
  echo "Another app already uses that name."; exit 1
fi
tmp=$(mktemp -d)
# Exact URL only. No caller-provided data is passed to the shell.
cat > "$tmp/launcher.applescript" <<'APP'
on open location requestedURL
  if requestedURL is not "lomserver://host" and requestedURL is not "lomserver://host/" then return
  set resourcesDir to POSIX path of (path to resource "start-host")
  do shell script "/bin/bash " & quoted form of resourcesDir
end open location
APP
/usr/bin/osacompile -o "$tmp/Launcher.app" "$tmp/launcher.applescript"
plist="$tmp/Launcher.app/Contents/Info.plist"
/usr/bin/plutil -replace CFBundleIdentifier -string com.tanisperez.lom-launcher "$plist"
/usr/bin/plutil -insert CFBundleURLTypes -json '[{"CFBundleURLName":"LOM Server","CFBundleURLSchemes":["lomserver"]}]' "$plist"
/usr/bin/plutil -replace LSUIElement -bool YES "$plist"
printf 'exec %q %q\n' "$nodepath" "$PWD/lom-server/open-host.mjs" > "$tmp/Launcher.app/Contents/Resources/start-host"
/usr/bin/codesign --force --sign - "$tmp/Launcher.app"
/usr/bin/ditto "$tmp/Launcher.app" "$app"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$app"
echo 'Website hosting enabled. Keep the extracted LOM Server folder in place.'
