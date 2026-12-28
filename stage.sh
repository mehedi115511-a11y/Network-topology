set -eu
cd "$DATA"
dir=$(mktemp -d "$DATA/.stage.XXXXXX")
trap 'rm -rf "$dir"' EXIT
cd "$dir"
cat > ask <<'ASK'
#!/bin/sh
case "$1" in *Username*) echo x-access-token;; *) printf '%s\n' "$TOKEN";; esac
ASK
chmod 700 ask
GIT_ASKPASS="$PWD/ask" GIT_TERMINAL_PROMPT=0 git -c credential.helper= clone --depth=1 -b main "$REPO" code
unset TOKEN
cd code
test -s dist/index.html && test -s dist/app.js || exit 1
/opt/linkview/env/bin/python -m py_compile server.py sources.py
/opt/linkview/env/bin/python -c "import cryptography.fernet,librouteros"
git rev-parse HEAD > VERSION
mv "$PWD" "$DATA/pending"
