#!/bin/sh
# Installs the privacy check (check.py) as this clone's pre-commit, commit-msg and pre-push hooks.
# Run once per clone: sh patches-tools/privacy-check/install.sh
hooks=$(git rev-parse --git-path hooks)
mkdir -p "$hooks"
for h in pre-commit commit-msg pre-push; do
  case $h in
    pre-commit) args='staged' ;;
    commit-msg) args='msg "$1"' ;;
    pre-push)   args='push' ;;
  esac
  cat > "$hooks/$h" <<EOF
#!/bin/sh
# privacy check (patches-tools/privacy-check/install.sh)
exec python "\$(git rev-parse --show-toplevel)/patches-tools/privacy-check/check.py" $args
EOF
  chmod +x "$hooks/$h"
done
echo "privacy check installed: pre-commit, commit-msg, pre-push"
