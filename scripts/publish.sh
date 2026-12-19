#!/usr/bin/env bash
# Push the site to GitHub org "taraban-website" and turn on GitHub Pages.
set -euo pipefail
cd "$(dirname "$0")/.."
ORG="${ORG:-taraban-website}"
REPO="${REPO:-$ORG.github.io}"          # gives the root URL https://$ORG.github.io/
gh auth status >/dev/null 2>&1 || { echo "Run: gh auth login"; exit 1; }
ME="$(gh api user --jq .login)"

if ! gh api "orgs/$ORG" >/dev/null 2>&1; then
  echo "GitHub organization '$ORG' does not exist yet."
  echo "Create it (free plan): https://github.com/account/organizations/new?plan=free  — name: $ORG"
  exit 2
fi

[ -d .git ] || git init -b main
git add -A
git commit -m "Taraban Farms website v1" >/dev/null 2>&1 || true

# 1) public site repo under the org
if ! gh api "repos/$ORG/$REPO" >/dev/null 2>&1; then
  gh api "orgs/$ORG/repos" -f name="$REPO" -f description="Taraban Farms — Black Bengal mutton & organic food shop" -F private=false >/dev/null
fi
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$ORG/$REPO.git"
git push -u origin main --force

# 2) GitHub Pages from main /
gh api -X POST "repos/$ORG/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 \
  || gh api -X PUT "repos/$ORG/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true

# 3) public backup in the user's own account
if gh api "repos/$ME/taraban-website" >/dev/null 2>&1; then
  gh api -X PATCH "repos/$ME/taraban-website" -F private=false >/dev/null || true
else
  gh api user/repos -f name=taraban-website -F private=false >/dev/null
fi
git remote remove backup 2>/dev/null || true
git remote add backup "https://github.com/$ME/taraban-website.git"
git push backup main --force

echo
echo "Site repo : https://github.com/$ORG/$REPO"
echo "Backup    : https://github.com/$ME/taraban-website"
echo "Live site : https://$ORG.github.io/   (first build takes about a minute)"
