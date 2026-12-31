#!/usr/bin/env bash
# Renames this template: display name, bundle/application id, iOS project and Android package folders.
# Usage: ./setup.sh --name "My App" --id com.example.myapp
set -euo pipefail
export LC_ALL=C

OLD_NAME="SyzygyBase"
OLD_ID="com.syzygyhub.base"

fail() {
  echo "Error: $*" >&2
  exit 1
}

usage="Usage: ./setup.sh --name \"My App\" --id com.example.myapp"

NAME=""
ID=""
while [ $# -gt 0 ]; do
  case "$1" in
    --name) [ $# -ge 2 ] || fail "--name needs a value. $usage"; NAME="$2"; shift 2 ;;
    --id) [ $# -ge 2 ] || fail "--id needs a value. $usage"; ID="$2"; shift 2 ;;
    -h | --help) echo "$usage"; exit 0 ;;
    *) fail "unknown argument '$1'. $usage" ;;
  esac
done
[ -n "$NAME" ] && [ -n "$ID" ] || fail "$usage"

name_rule='^[A-Za-z]([A-Za-z0-9 ]{0,38}[A-Za-z0-9])?$'
[[ "$NAME" =~ $name_rule ]] ||
  fail "--name must start with a letter and use only letters, digits and spaces (40 at most)."
[[ "$ID" =~ ^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$ ]] ||
  fail "--id must look like com.example.myapp (lowercase letters and digits, dot separated)."
RESERVED=" abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for fun goto if implements import in instanceof int interface is long native new null object package private protected public return short static super switch this throw throws try typealias val var void volatile when while "
for segment in ${ID//./ }; do
  [[ "$RESERVED" != *" $segment "* ]] || fail "--id segment '$segment' is a reserved word."
done

# Identifier used for the iOS project and the React Native component.
TARGET="${NAME// /}"
case "$(echo "$TARGET" | tr '[:upper:]' '[:lower:]')" in
  *syzygybase* | react | pods) fail "--name '$NAME' is reserved." ;;
  syzygyfoundation | syzygycore | syzygyservices | syzygyui | syzygyai | \
    syzygyfoundationrn | syzygycorern | syzygyservicesrn | syzygyuirn | syzygyairn)
    fail "--name \"$NAME\" collides with a Syzygy package" ;;
esac
case ".$ID." in
  ".$OLD_ID".* | .com.aks.* | *.syzygy.* | *.syzygyhub.*) fail "--id '$ID' is reserved." ;;
esac

cd "$(dirname "${BASH_SOURCE[0]}")"

grep -q "\"name\": \"$OLD_NAME\"" app.json 2>/dev/null ||
  fail "app.json has no \"name\": \"$OLD_NAME\". This project has already been renamed."

OLD_ID_PATH="${OLD_ID//.//}"
ID_PATH="${ID//.//}"
JAVA_ROOT="android/app/src/main/java"
XCODEPROJ="ios/$OLD_NAME.xcodeproj"
SCHEME="$XCODEPROJ/xcshareddata/xcschemes/$OLD_NAME.xcscheme"
STRINGS="android/app/src/main/res/values/strings.xml"

# "file|pattern": every one must be present before anything is changed.
EXPECTED=(
  "app.json|\"displayName\": \"$OLD_NAME\""
  "package.json|\"name\": \"$OLD_NAME\""
  "package-lock.json|\"name\": \"$OLD_NAME\""
  "android/settings.gradle|$OLD_NAME"
  "android/app/build.gradle|namespace \"$OLD_ID\""
  "android/app/build.gradle|applicationId \"$OLD_ID\""
  "$STRINGS|>$OLD_NAME<"
  "$JAVA_ROOT/$OLD_ID_PATH/MainActivity.kt|package $OLD_ID"
  "$JAVA_ROOT/$OLD_ID_PATH/MainActivity.kt|\"$OLD_NAME\""
  "$JAVA_ROOT/$OLD_ID_PATH/MainApplication.kt|package $OLD_ID"
  "ios/Podfile|target '$OLD_NAME'"
  "$XCODEPROJ/project.pbxproj|PRODUCT_BUNDLE_IDENTIFIER = $OLD_ID;"
  "$SCHEME|$OLD_NAME.app"
  "ios/$OLD_NAME.xcworkspace/contents.xcworkspacedata|$OLD_NAME.xcodeproj"
  "ios/$OLD_NAME/Info.plist|<string>$OLD_NAME</string>"
  "ios/$OLD_NAME/LaunchScreen.storyboard|text=\"$OLD_NAME\""
  "ios/$OLD_NAME/SceneDelegate.swift|\"$OLD_NAME\""
)
for entry in "${EXPECTED[@]}"; do
  file="${entry%%|*}"
  pattern="${entry#*|}"
  [ -f "$file" ] || fail "expected file $file not found. Nothing was changed."
  grep -qF -- "$pattern" "$file" || fail "expected '$pattern' in $file. Nothing was changed."
done

# Works with both BSD (macOS) and GNU sed.
edit() {
  local file="$1"
  shift
  sed "$@" "$file" >"$file.tmp"
  cat "$file.tmp" >"$file"
  rm "$file.tmp"
}

ID_PATTERN="${OLD_ID//./\\.}"

# Places that show the display name (may contain spaces).
edit app.json -e "s/\"displayName\": \"$OLD_NAME\"/\"displayName\": \"$NAME\"/"
edit "$STRINGS" -e "s/>$OLD_NAME</>$NAME</"
edit "ios/$OLD_NAME/Info.plist" -e "s|<string>$OLD_NAME</string>|<string>$NAME</string>|"
edit "ios/$OLD_NAME/LaunchScreen.storyboard" -e "s/text=\"$OLD_NAME\"/text=\"$NAME\"/"

# Everything else: identifiers.
for entry in "${EXPECTED[@]}"; do
  edit "${entry%%|*}" -e "s/$ID_PATTERN/$ID/g" -e "s/$OLD_NAME/$TARGET/g"
done

# Android package folders (via a temporary folder, in case the old and new paths overlap).
mkdir "$JAVA_ROOT/.rename"
mv "$JAVA_ROOT/$OLD_ID_PATH"/* "$JAVA_ROOT/.rename/"
dir="$JAVA_ROOT/$OLD_ID_PATH"
while [ "$dir" != "$JAVA_ROOT" ]; do
  rmdir "$dir" 2>/dev/null || break
  dir="$(dirname "$dir")"
done
mkdir -p "$JAVA_ROOT/$ID_PATH"
mv "$JAVA_ROOT/.rename"/* "$JAVA_ROOT/$ID_PATH/"
rmdir "$JAVA_ROOT/.rename"

# iOS folders and project files.
mv "$SCHEME" "$XCODEPROJ/xcshareddata/xcschemes/$TARGET.xcscheme"
mv "ios/$OLD_NAME" "ios/$TARGET"
mv "$XCODEPROJ" "ios/$TARGET.xcodeproj"
mv "ios/$OLD_NAME.xcworkspace" "ios/$TARGET.xcworkspace"

echo "Renamed to '$NAME' ($ID)."
echo "Next: npm install, then 'npm run ios' (runs pod install) or 'npm run android'."
