# The full image rather than -slim: Prisma's schema engine needs the system's OpenSSL.
ARG NODE_IMAGE=node:22-bookworm

# --- Dependencies: only reinstalled when the lockfile changes ------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# --- Build --------------------------------------------------------------------
FROM deps AS build
# Next.js writes these into the browser bundle and the security headers, so they have
# to be known now. They come from liara.json; everything else is set in Liara's panel
# and read when the app starts.
ARG NEXT_PUBLIC_SITE_URL=""
ARG NEXT_PUBLIC_GA_MEASUREMENT_ID=""
ARG NEXT_PUBLIC_CLARITY_PROJECT_ID=""
COPY . .
# The build cannot reach the database, so the homepage it renders is empty (see isBuild
# in src/lib/db.ts). That page is thrown away: the first visit renders the real one.
RUN export DATABASE_URL=postgresql://not-used-by-the-build SESSION_SECRET=only-for-the-build \
  && npx prisma generate \
  && npm run build \
  && rm -rf .next/cache .next/server/app/index.*

# --- Runtime ------------------------------------------------------------------
# Built on `deps` because scripts/start.sh takes the Prisma CLI and tsx.
FROM deps AS runtime
ENV NODE_ENV=production
COPY prisma ./prisma
COPY scripts ./scripts
COPY next.config.ts prisma.config.ts tsconfig.json ./
COPY --from=build /app/src/generated ./src/generated
COPY --from=build /app/public ./public
# Next.js keeps rendered pages and resized photos in here while it runs.
COPY --from=build --chown=node:node /app/.next ./.next
USER node
EXPOSE 3000
CMD ["sh", "scripts/start.sh"]
