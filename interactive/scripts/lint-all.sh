#!/usr/bin/env bash
set -euo pipefail

echo "🔍 Linting all packages..."
pnpm turbo run lint
echo "✅ All packages linted successfully."
