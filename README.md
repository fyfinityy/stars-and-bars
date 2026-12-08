# Stars & Bars — Allocation Explorer

Math 1071 Final Project Part II. An interactive tool for distributing identical integer units across labeled groups with a shared minimum and optional shared maximum.

## Run locally
Extract the ZIP, keep `index.html`, `style.css`, and `script.js` together, and double-click `index.html`. No dependencies, accounts, build tools, or backend are required. A modern browser supporting JavaScript BigInt is needed.

## Use
1. Choose a scenario or use generic items/groups.
2. Enter 0–200 identical units and 1–20 labeled groups.
3. Optionally expand **Customize category names** and enter labels (up to 60 characters each). Blank names use the scenario defaults; click Calculate to apply them. Names appear in the chart, star tooltips and accessibility labels, table, and CSV. Reset to example clears custom names. Names are not saved after a page reload.
4. Enter a common minimum and an optional common maximum (inclusive).
5. Calculate. Read the formula, move between visualized allocations, or browse 12 allocations per page. CSV export saves only the currently displayed page. Category headings are CSV-escaped; names beginning with spreadsheet formula characters receive a protective apostrophe in the CSV.

The groups are distinct; items are indistinguishable and indivisible. Every item must be allocated. The app counts all valid distributions exactly; only the current page is materialized.

## Mathematics
For `n` units, `k` groups, and minimum `m`, reserve `km` units. The remaining `s = n-km` units have nonnegative allocations. If `s < 0`, no solution exists. With no maximum, choose `k-1` bar positions among `s+k-1` positions: `C(s+k-1,k-1)`.

For a maximum `M`, the shifted upper bound is `u=M-m`. Inclusion-exclusion gives the count as the sum of `(-1)^j C(k,j) C(s-j(u+1)+k-1,k-1)` for `j=0` through `min(k,floor(s/(u+1)))`. If `n > kM`, the answer is zero. A separate suffix dynamic programming table supports exact rank-based pagination and cross-checks the formula.

## Publish using GitHub Pages
Create a public repository named `stars-and-bars`. Upload the four files in this folder to the repository root, commit to `main`, then open Settings → Pages → Build and deployment → Deploy from a branch. Select `main` and `/(root)`, then Save. The Pages settings screen will show the live URL when deployment completes. The usual URL is `https://YOUR-USERNAME.github.io/stars-and-bars/`.

## Files
- `index.html`: page structure and controls
- `style.css`: responsive presentation
- `script.js`: math engine, visualizations, navigation, input handling
- `README.md`: instructions

## Assignment note
The group's independent handwritten verification cases, signed contribution statement, AI build log, and video are separate deliverables. Automated tests do not replace handwritten work.
