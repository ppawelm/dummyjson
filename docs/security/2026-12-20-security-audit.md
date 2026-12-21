# Security audit: 1 finding

Status (2026-12-21): finding 1 is fixed in commit `c785b3d`, following
`docs/superpowers/plans/2026-12-21-security-audit-page-count.md`. `THREAT-MODEL.md` records it as invariant I14.

- Findings 1 (critical 0, high 0, medium 0, low 1). Primitives 0. Facts for the owners 0. Refuted and not security 0.
- Commit `108adbf6082c142e0ea317b1dc56596cc590e134`. Model `claude-opus-5-5`. Skill `095116d14429`.
- Steps: unit review (19 of 19 units); second check; cross-unit pass; lifecycle pass; dependency check.
- Not run: cross-unit pass, round 2; entry-point pass; history lens; dependency reachability.
- Ran, nothing to do (the script wrote no prompt): variant search (no confirmed finding of severity medium or above and no unchecked high or critical finding); dependency parsers (no locked public parser dependency is on a path that a finding, lead, open condition, or entry point names); chain step (0 primitives; the chain step needs 2).
- Lenses: companion sections in 15 of 19 unit packets; stated invariants: 24 in round 1.
- Location check against the checkout: 1 ok, 0 soft, 0 bad.
- Each finding is a source claim of a model; the second check is a model too. Read the code at the cited line before you act.
- For important code, run the audit again into another directory and merge: `final-report.cjs --out <this dir> --also <other dir>`.

## Findings

### 1. Page-number loop runs once per page with no upper bound, so a huge \`total\` from the API freezes the tab

low · confidence high · second check: confirmed · `src/components/ui/pagination/get-page-numbers.ts:8` · unit review · F-7e62f98a61

- Attacker: P2 \(DummyJSON API, or anyone who controls its responses\), through the \`total\` field of a product page response.
- Path: \`productPageSchema.total\` is a \`z.number\(\)\` with no upper bound \(src/lib/api-client/products/schemas.ts:25\) -&gt; passed on unchanged \(src/features/products/api/products-query.ts:22,32\) -&gt; \`pageInfo\(total, ...\)\` computes \`Math.ceil\(total / pageSize\)\` without a cap \(src/features/products/model/product-list.ts:65,83; src/features/products/model/product-filters.ts:70\) -&gt; \`pageCount={data.pageCount}\` \(src/features/products/components/product-list/product-list.tsx:158\) -&gt; \`getPageNumbers\(page, pageCount\)\` \(src/components/ui/pagination/pagination.tsx:68\) -&gt; \`for \(number = 1; number &lt;= pageCount; number++\)\` \(get-page-numbers.ts:8\).
- Missing control: getPageNumbers runs one iteration for every page up to \`pageCount\`, but it only ever outputs about seven numbers. No code bounds \`pageCount\` or \`total\` on this path.
- Impact: A tiny response such as \`{"products":\[\],"total":1e300}\` passes the schema and puts the main thread into an endless loop. The signed-in user's tab hangs on the product list. The effect is limited to availability in that one tab.
- Fix: Build the numbers directly instead of looping over every page: take 1, pageCount, page-1..page+1 and the single-gap cases, clamped to \[1, pageCount\]. As a second layer, give \`total\` a bound in the schema, for example \`z.number\(\).int\(\).nonnegative\(\).max\(1e6\)\`.
- Second check: confirmed. No step bounds \`total\` or \`pageCount\`. The schema accepts any finite number, \`pageInfo\` takes the ceiling of \`total/pageSize\` with no cap, and \`getPageNumbers\` loops once for every page even though it outputs only about seven numbers. The gain over what P2 can already do is small: it only hangs the one user's tab, where P2 could already break the app with errors. (`src/lib/api-client/products/schemas.ts:25; src/features/products/model/product-list.ts:65,83; src/features/products/model/product-filters.ts:70; src/features/products/components/product-list/product-l`) Gain: A tiny response such as \`total: 1e300\` passes \`z.number\(\)\`, which accepts any finite number, and makes \`getPageNumbers\` loop about \`total/pageSize\` times on the main thread. Past 2^53, \`number++\` no longer changes the value, so the loop never ends. P2 gets a hard freeze of the user's tab instead of only an error or bad data.. Blast radius: own.

## Sources

- report\findings.json
- report\cross-unit.json
- report\lifecycle\cross-unit.json

<sub>Automated review. It does not replace human review.</sub>
