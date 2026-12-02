# Magies Admin
Derived from the supplied TailwindAdmin React free template; original MIT notice in LICENSE.template.md. Urbanist replaces the template fonts. The sidebar and dashboard are adapted to Magies with shadcn controls and live Supabase records.

Run npm install, copy .env.example to .env.local and provide the project publishable key, then npm run dev. npm run build checks TypeScript and creates dist. Use Node 22. No secrets or customer data in source.

Create a verified staff Auth user in the Supabase dashboard and enroll that specific user in staff_members via the SQL editor; never grant staff automatically at signup. RLS is the authorization boundary. Login is not a substitute for testing RLS. The application does not provide public registration.

Admin foundation: live totals, paginated lists, search, selected create/edit forms, light/dark mode. Remaining: product category/brand assignment, upload controls, charts, payment integration, storefront, order fulfillment workflows, document generation, fine-grained roles, end-to-end testing, hosting. Do not treat this as production-ready.
