#!/bin/bash
# À chaque message : remet la carte du thème (graphify-out/) à jour sur le code
# actuel. Incrémental et local (environ une seconde) ; silencieux, ne bloque jamais.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
export PATH="$HOME/.local/bin:$PATH"
command -v graphify >/dev/null 2>&1 || exit 0
graphify update . >/dev/null 2>&1 || true
exit 0
