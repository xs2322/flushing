# Deploying FLUSHING v6.0

The whole tool is one file: `dist/index.html`. No server code, build step on the host or API keys.

1. (Optional) rebuild and check the md5 against CHANGES_v6f.md: `python3 build.py`
2. In the GitHub repository behind xs2322.github.io/flushing, replace `index.html` with `dist/index.html` (same name, `index.html`), then commit.
3. GitHub Pages republishes in about a minute. Open the site and hard-refresh (Ctrl+F5).
4. Spot-check: hero shows **v6.0**; pick "Entire city" in the district list; open a lens; press "Nearest restroom to me". The Environmental justice areas, Health indicators and Informal restrooms lenses load live data. If one shows "Could not load", that publisher's site is down or blocking the request; the rest of the map still works.

To roll back, put the previous `index.html` back.
