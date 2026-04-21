#!/usr/bin/env bash
set -e

echo ""
echo "  ✦  Nexus — Setup"
echo "  ─────────────────"
echo ""

echo "  📦  Installing backend dependencies..."
cd backend && npm install
cd ..

echo "  📦  Installing frontend dependencies..."
cd frontend && npm install
cd ..

echo ""
echo "  ✅  Done! Start the project:"
echo ""
echo "     Terminal 1 →  cd backend  && npm start"
echo "     Terminal 2 →  cd frontend && npm run dev"
echo ""
echo "     Then open http://localhost:5173"
echo ""
