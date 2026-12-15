#!/bin/bash
# Démarrage de session (cloud) : installe Graphify s'il manque, puis remet la
# carte du thème (graphify-out/) à jour sur le code actuel du dépôt.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"
export PATH="$HOME/.local/bin:$PATH"

GRAPHIFY_VERSION="0.9.130"

# Outil global : installé seulement s'il manque ou n'est pas à la bonne version
if ! graphify --version 2>/dev/null | grep -q "$GRAPHIFY_VERSION"; then
  if command -v uv >/dev/null 2>&1; then
    uv tool install --force "graphifyy==$GRAPHIFY_VERSION" -q
  else
    python3 -m pip install -q "graphifyy==$GRAPHIFY_VERSION"
  fi
fi

# Carte du thème : mise à jour incrémentale, code seulement (AST local, sans IA ni coût).
# Un échec ne doit jamais bloquer la session.
graphify update . >/dev/null 2>&1 || true
