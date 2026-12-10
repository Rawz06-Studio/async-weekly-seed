# ---- Build ----
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# ---- Runtime ----
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    NUXT_MIGRATIONS_DIR=/app/migrations

# Nitro output is self-contained (dependencies traced into .output/server/node_modules)
COPY --from=build /app/.output ./.output
# SQL migrations are applied automatically on boot
COPY --from=build /app/server/database/migrations ./migrations

USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
