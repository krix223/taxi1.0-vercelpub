#!/bin/bash
# Script to push to new private GitHub repo "taxi-1.0"
# Usage: ./push-to-new-repo.sh YOUR_GITHUB_USERNAME

GITHUB_USERNAME="$1"

if [ -z "$GITHUB_USERNAME" ]; then
  echo "❌ Error: GitHub username required"
  echo ""
  echo "Usage: ./push-to-new-repo.sh YOUR_GITHUB_USERNAME"
  echo "Example: ./push-to-new-repo.sh krix223"
  echo ""
  echo "Or manually:"
  echo "1. Create private repo 'taxi-1.0' on GitHub"
  echo "2. Run: git remote remove origin"
  echo "3. Run: git remote add origin https://github.com/YOUR_USERNAME/taxi-1.0.git"
  echo "4. Run: git push -u origin main"
  exit 1
fi

echo "🚀 Setting up remote for taxi-1.0 repository..."
echo ""

# Remove old remote if exists
if git remote get-url origin &>/dev/null; then
  echo "📝 Removing old remote..."
  git remote remove origin
fi

# Add new remote
echo "➕ Adding new remote: https://github.com/$GITHUB_USERNAME/taxi-1.0.git"
git remote add origin "https://github.com/$GITHUB_USERNAME/taxi-1.0.git"

echo ""
echo "✅ Remote configured!"
echo ""
echo "⚠️  IMPORTANT: Make sure you've created the private repo 'taxi-1.0' on GitHub first!"
echo ""
read -p "Press Enter to push to GitHub (or Ctrl+C to cancel)..."
echo ""

echo "📤 Pushing to GitHub..."
git push -u origin main

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Successfully pushed to https://github.com/$GITHUB_USERNAME/taxi-1.0"
  echo ""
  echo "🔗 View your repo: https://github.com/$GITHUB_USERNAME/taxi-1.0"
else
  echo ""
  echo "❌ Push failed. Make sure:"
  echo "   1. The repo 'taxi-1.0' exists on GitHub"
  echo "   2. The repo is set to Private"
  echo "   3. You have push access"
  echo "   4. You're authenticated with GitHub"
  exit 1
fi

