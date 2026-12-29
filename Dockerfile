FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_SUPABASE_URL=https://uqnwusplfgrziuhmvjwi.supabase.co
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci2G8oCzQRBnXuy_oRBYNw_Q01SQAsn
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN VITE_SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL" VITE_SUPABASE_PUBLISHABLE_KEY="$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" npm exec vite -- build --config vite.admin.config.ts
WORKDIR /app/next-storefront
RUN npm install --no-audit --no-fund
RUN mkdir -p public/admin-static && cp -a /app/dist-admin/. public/admin-static/
ARG SEO_NOINDEX=0
RUN MAGIES_CONTAINER_BUILD=1 NEXT_PUBLIC_SUPABASE_URL="$NEXT_PUBLIC_SUPABASE_URL" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=80 MALLOC_ARENA_MAX=2
COPY --from=build --chown=node:node /app/next-storefront/.next/standalone ./
COPY --from=build --chown=node:node /app/next-storefront/.next/static ./.next/static
COPY --from=build --chown=node:node /app/next-storefront/public ./public
USER node
EXPOSE 80
# Keeps the server small, so the host does not run out of memory and restart it.
CMD ["node","--max-old-space-size=192","--max-semi-space-size=4","server.js"]
