#!/usr/bin/env bash
set -euo pipefail

echo "🔨 Building all packages..."
pnpm turbo run build
echo "✅ All packages built successfully."
