# Release readiness — Next.js migration
Existing main Vite application remains the active fallback; do not replace it just because preview CI passes.

| Area | Status |
|---|---|
| TailwindAdmin React admin | Preserved; no admin rewrite |
| Next.js information, nested blog and resource pages | Implemented; published CMS content required |
| Local Urbanist font | Bundled |
| Next.js native caching and compression | Implemented |
| Approved image optimization | Implemented for public project storage; original images not supplied |
| Public demo list and detail | Implemented for 12 sample identities, not for sale |
| Customer account | Ported; auth email redirect and real RLS session tests still required |
| Published resource search | Implemented; first 200 records only |
| Homepage CMS sections | Implemented; approved sections required |
| Household electricity calculator | Ported |
| Complete commercial catalogue/collection routes | Not migrated |
| Full URL parity, redirect registry and all CMS paths | Not verified |
| Private end-to-end tests | Blocked by no staff account and no test customer |
| Genuine published content | 0 pages, 0 real products at last check |
| Production hosting | Not configured or verified |
| Lighthouse mobile and desktop measurements | Not measured |
| Dependency lockfiles | Still required before cutover |
| Indexing | Preview remains blocked; do not submit sitemaps |

No Cloudflare, no Phase 10, no new phases. Complete authorized testing, verify hosting, confirm all route coverage and factual content, obtain a rollback plan and verify actual deployment before calling migration complete.

Canonical metadata, staged empty sitemap, loading/error states, and a CMS export route-coverage audit are now included. The audit does not claim full commercial route parity. A verified production domain, genuine published content and real authenticated testing are still required.

## Route and functionality audit
Added explicit legacy route classification, sample-only search, sorting and pagination, and a searchable approved-reference metadata library. The route report distinguishes implemented routes, publication-dependent CMS paths, and deferred commercial paths. It does not mark the commercial catalogue, quotation flow, hazardous equipment discovery, product details or promotional collections as migrated. Original Vite fallback unchanged. Do not cut over until the remaining route and functionality decisions are resolved. No new phases, Cloudflare or Google integrations.

## Sample module templates
Sample product metadata/breadcrumbs, category hierarchy and fictional brand collections, and a fixed printable quotation document are implemented in the Next.js demo namespace. These reuse the existing 12 sample identities and do not implement live purchasing, real commercial brand pages or quote submission. No database writes. Existing staff document management remains in TailwindAdmin. Production commercial parity is still not achieved.
