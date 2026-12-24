#!/usr/bin/env bash
set -euo pipefail

echo "🧪 Running all tests..."
pnpm turbo run test
echo "✅ All tests passed."
