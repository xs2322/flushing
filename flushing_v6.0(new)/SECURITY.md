# FLUSHING v6.0 (6f, deploy build): security and data notes

For a reviewer at the City (OTI) or anyone hosting the file.

## What the page is
One static HTML file (`dist/index.html`, built from `src/` by `python3 build.py`). There is no server, no login, no cookies, no analytics and no tracking. Settings are kept in the browser's localStorage (view choices only, no personal data). Every number on the map is computed in the browser from data embedded in the file.

## Network
A Content-Security-Policy in `src/index.html` allows network calls only to these public read-only APIs. Each call is triggered by a button or a lens the reader opens:

| Host | Used for |
|---|---|
| data.cityofnewyork.us | Public Restrooms list refresh, City property (COLP), restaurant inspections (DOHMH), MapPLUTO shopping centres, POPS, Parks districts, outdoor dining, district builder |
| data.ny.gov, health.data.ny.gov | MTA dataset dates, NYS Disadvantaged Communities 2023 (Environmental justice areas and Health indicators lenses), licensed health facilities |
| geosearch.planninglabs.nyc | Address search |
| data.cdc.gov | CDC PLACES tract estimates (Health indicators lens) |
| arcgis.netl.doe.gov | U.S. DOE public copy of CEJST 1.0 (Environmental justice areas lens, federal designation) |
| tigerweb.geo.census.gov, services.arcgis.com | District builder (custom areas) |

No API keys or tokens are used or stored. Other links in the page (ZoLa, council.nyc.gov, sources) are ordinary links the reader opens; they are not fetched. The policy also blocks plugins (`object-src 'none'`), form posts (`form-action 'none'`) and `<base>` rewrites. Inline script and style are allowed because the tool ships as one offline file.

## Reader input
- **Settings:** walk standard 4–20 min, speed 40–90 m/min, detour 1–2, share of passers-by 0.1–10%, uses 20–600/day, cost $10K–$1M. A typed value outside its range, or blank, is pulled back into range and outlined. Tier thresholds typed out of order are sorted, with a warning (v5.3b).
- **Files:** restroom CSV ≤ 20 MB (.csv), boundary ≤ 50 MB (.geojson/.json/.shp), points ≤ 20 MB (.csv/.geojson/.json), district pack ≤ 60 MB (.json). Anything larger or of another type is refused before it is read. Files are read in the browser only and never uploaded.
- Text from searches and Open Data is escaped before it is shown.

## Personal and sensitive information
- Contact and feedback go to the lab address, wagner.impactlab@nyu.edu. No personal address is in the file.
- One restroom is added to the City list by hand, clearly labelled in its card: the Staten Island Ferry Whitehall Terminal (Manhattan CD 1).
- The embedded data are public: Census blocks, ACS, NYC Open Data, DOT, MTA, and NYC Parks records released under FOIL (building inventory and work-order status, no staff names). BID and community board contact emails come from their public directories.
- No internal City systems, file paths, credentials or non-public network addresses are in the file. `src/` was searched for emails, keys, tokens, passwords, private IP ranges, intranet hosts and local paths.

## Rebuild check
`python3 build.py` prints the md5. Run `tests/check_v60f.js` (behaviour) and `tests/check_v53b.js` (tier rule on all 36,915 blocks) with Playwright.
