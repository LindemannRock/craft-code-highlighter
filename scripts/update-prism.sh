#!/usr/bin/env bash
# @copyright Copyright (c) 2026 LindemannRock
# In src/web/assets, run npm install prismjs@<version> --save first.
# This updates only npm-owned assets. Community themes and CSS variables
# are maintained separately. Review any obsolete copies before removing them.
set -euo pipefail
cd "$(dirname "$0")"
exec node prism-assets.mjs --write
