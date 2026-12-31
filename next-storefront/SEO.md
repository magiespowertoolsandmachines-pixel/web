# SEO setup

## What the storefront does automatically
- **Indexing:** public pages are `index, follow`. Account, admin, search and maintenance pages are `noindex`, and `/admin`, `/account/` and `/search/` are blocked in `robots.txt`. A product, category, brand or page with **Noindex** ticked in the admin is left out.
- **Canonical host:** `https://www.magiespowertoolsandmachines.co.ke`. The bare domain answers with a 301 to `www`. Every page has a self-referencing canonical; paginated pages use `/page/N/`.
- **Sitemaps:** `/sitemap.xml` is an index of these sitemaps:
  - `/sitemaps/products.xml` (with images)
  - `categories.xml`
  - `brands.xml`
  - `pages.xml`
  - `blog.xml`

  Only published, indexable, self-canonical URLs are listed, with real `lastmod` dates from the `updated_at` and `modified_at` columns. Empty categories and the internal Generic and Total buckets are left out.
- **Structured data (JSON-LD):**

  | Page | Types |
  | --- | --- |
  | Homepage | HardwareStore (Organization) and WebSite with SearchAction |
  | Product | Product with Offer, BreadcrumbList, and ProductGroup for product families |
  | Category, brand, deals and shop | CollectionPage/ItemList and BreadcrumbList |
  | Pages | WebPage, AboutPage or ContactPage |
  | Blog | BlogPosting |
- **Redirects:**
  - When staff change a product, category, brand or page slug, a database trigger adds a 301 from the old URL to the new one and removes redirect chains.
  - A missing URL checks the `seo_redirects` table before answering 404.
  - Fixed redirects live in `next.config.ts`.
- **Product families:** set **Product family** and **Model / variant label** on products that are models of one line, for example the Aico deep well pumps. Each model keeps its own URL, price, stock and SEO fields. The product page links the models together and outputs ProductGroup data.
- **Internal links:**
  - Mega menu and footer
  - Breadcrumbs
  - Category to sub-category, related category and brand
  - Brand to its categories and other brands
  - Product to category, brand, family and related products
  - Blog posts automatically link the categories and products they mention

## Environment variables (optional)
| Variable | Purpose |
| --- | --- |
| `GOOGLE_SITE_VERIFICATION` | Overrides the Search Console HTML-tag code built into app/layout.tsx |
| `BUSINESS_EMAIL` | Adds the business email to the Organization structured data |
| `SITE_URL` | Override the canonical host (default `https://www.magiespowertoolsandmachines.co.ke`) |
| `SEO_NOINDEX=1` | Make a staging copy fully noindex with an empty sitemap |

## Health check
```
npm run seo:audit -- https://www.magiespowertoolsandmachines.co.ke --json seo-report.json
```
The audit crawls the site and its sitemaps. It reports:
- broken internal links
- orphan pages
- sitemap URLs that are not 200, noindex or non-canonical
- missing or duplicate titles and descriptions
- H1 problems
- pages without structured data
- images without alt text
- indexable pages missing from the sitemaps

It exits non-zero when broken links or bad sitemap entries are found.

## Admin: automatic but editable fields
- **SEO title, meta description and image alt text:** the automatic value appears in grey as you type the product name and price. Leave the field blank to keep the automatic value, or type to override it. A character counter shows the length.
- **URL slug:** filled in from the name for new records. Changing it later adds a 301 redirect from the old address automatically.
- **Database defaults:** a trigger fills in a blank slug, internal product ID (SKU, `MAG-…`) and image alt text. SKUs are unique.
- **Required before publishing a product:** name, category, description, price and a featured image. A product missing any of them can still be saved as a Draft.
- **Categories and brands:** a description is required. The brand logo is optional (upload or paste a URL).
- **Indexing:** new products, categories, brands, pages and blog posts are indexable by default. Tick "Exclude from search indexing" to hide one.

## llms.txt
`/llms.txt` is a plain-Markdown guide to the site for AI assistants. It lists:
- the main products with their price today (edit the list in `lib/ai-guide.mjs`; prices come from the catalogue)
- short answers on opening hours, ordering, delivery, payment, warranty and returns (keep these the same as the policy pages)
- the shop, deals and category pages, with the number of products and price range of each category
- brands that have products
- the policy pages and guides

`/llms-full.txt` lists every published product with its price and link. Both are generated from live data and refresh about every 10 minutes.

## Automatic internal links (lib/autolink.mjs)
Product descriptions (max 3) and blog / knowledge-centre articles (max 8) get in-text links to category pages, brand pages and the electricity calculator. Rules, following Google's link best practices:
- The anchor is wording already in the sentence; nothing is inserted or keyword-stuffed.
- Each target is linked once per page, at the first natural mention, and at most one automatic link per paragraph or list item, so links are spaced out with context.
- About one link per 150 words, capped per page type; never in headings, existing links, the page's own name, or to the page itself.
- Product pages never auto-link their own category or brand (the breadcrumb and "More from Magies" links already do).
- Only indexable categories with products and brands with descriptions are targets; ambiguous words (for example the brand "Total", single words like "drill") are never linked.
Plus the structural links: breadcrumbs, mega menu, category and brand grids, product families, "You may also like", and the "Shop the tools in this article" block on blog posts. Run `npm run seo:audit -- <url>` to check broken links and orphan pages.

## Floating Call / WhatsApp bar (components/ContactFloat.tsx)
Shown on blog posts and the blog, knowledge-centre and glossary hubs. Call dials +254 728 901605; WhatsApp opens a chat with the page title and URL already in the message. Visitors can close it for the session.

## Checkout and Paystack
"Buy now" and the cart go to /checkout/ (noindex). The order is created by the database function `create_checkout_order`, which sets every price itself; the shopper then pays on Paystack (M-Pesa or card) and returns to /checkout/complete/, where the payment is verified with Paystack and recorded.
Hosting environment variables (never commit them):
- `PAYSTACK_SECRET_KEY`: from Paystack, Settings, API Keys & Webhooks (sk_live_... for real payments, sk_test_... for testing).
- `SUPABASE_SERVICE_ROLE_KEY`: from Supabase, Project Settings, API keys (secret key). Used only to mark orders paid.
In Paystack, set the Webhook URL to https://www.magiespowertoolsandmachines.co.ke/api/paystack/webhook/ and the Callback URL to https://www.magiespowertoolsandmachines.co.ke/checkout/complete/.
Checkout via WhatsApp is always available next to the Pay button: the order is saved (source "whatsapp-checkout", not paid) and WhatsApp opens on +254 728 901605 with the order reference, items, total and delivery details written out; the shopper lands on /checkout/sent/. Without PAYSTACK_SECRET_KEY only the WhatsApp option shows. Orders from both appear in the admin under Sales, Orders, with their items. Upsells are managed under Sales, Checkout upsells.

## Google Merchant Center feed

- URL: `https://www.magiespowertoolsandmachines.co.ke/feeds/google-merchant.xml` (RSS 2.0, `g:` namespace).
- Built live from Supabase on each request (`lib/merchant-feed.mjs`, route `app/feeds/google-merchant.xml/route.ts`), so new, repriced and unpublished products follow automatically on Google's scheduled fetch.
- `g:id` is the product's database UUID, so it never changes when a product is renamed.
- Products are left out when Google would reject them: price 0, no image, or noindex.
- Descriptions are converted to plain text. Lines with phone numbers or WhatsApp ordering text are removed, because Google treats them as promotional.
- Brand + model number gives `identifier_exists=yes`, otherwise `no`. Add GTIN barcodes in the admin to improve matching.
- If Supabase is unreachable the route returns 503 (not an empty feed), so Google keeps the last good copy instead of delisting everything.
- In Merchant Center: Products → Add product source → "Add products from a file" → "Enter a link to your file", paste the URL, and set a daily fetch. Shipping (Kenya) and returns are set in Merchant Center settings.
