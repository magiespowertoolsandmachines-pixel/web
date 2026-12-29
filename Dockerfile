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
# jemalloc gives memory back after busy moments; the standard allocator keeps most of it after photo work.
RUN apt-get update && apt-get install -y --no-install-recommends libjemalloc2 && rm -rf /var/lib/apt/lists/* && ln -s "$(find /usr/lib -name libjemalloc.so.2 | head -n1)" /usr/local/lib/libjemalloc.so
ENV LD_PRELOAD=/usr/local/lib/libjemalloc.so MALLOC_CONF=background_thread:true,narenas:2,dirty_decay_ms:1000,muzzy_decay_ms:0 UV_THREADPOOL_SIZE=2
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=80 MALLOC_ARENA_MAX=2
COPY --from=build --chown=node:node /app/next-storefront/.next/standalone ./
COPY --from=build --chown=node:node /app/next-storefront/.next/static ./.next/static
COPY --from=build --chown=node:node /app/next-storefront/public ./public
COPY --chown=node:node next-storefront/page-queue.cjs ./page-queue.cjs
USER node
EXPOSE 80
# Keeps the server small, so the host does not run out of memory and restart it.
CMD ["node","--require","./page-queue.cjs","--max-old-space-size=128","--max-semi-space-size=2","server.js"]
