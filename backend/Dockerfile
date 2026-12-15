FROM node:24.24.0-bookworm-slim AS base
WORKDIR /app

# Bookworm supplies glibc. Prisma's migration engine also needs OpenSSL, zlib, and libgcc.
RUN apt-get update \
    && apt-get install -y --no-install-recommends --only-upgrade \
        bsdutils libc-bin libc6 libblkid1 libmount1 libpam-modules libpam-modules-bin \
        libpam-runtime libpam0g libsmartcols1 libuuid1 libzstd1 mount util-linux util-linux-extra \
    && apt-get install -y --no-install-recommends ca-certificates libgcc-s1 openssl zlib1g \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build-dependencies
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

FROM build-dependencies AS build
COPY nest-cli.json tsconfig.json tsconfig.build.json prisma7.config.ts ./
COPY prisma/ ./prisma/
COPY src/ ./src/
RUN npm run build

FROM base AS production-dependencies
COPY package.json package-lock.json ./
# Prisma Client declares the Prisma CLI and TypeScript as optional peers.
# Install Argon2 with npm inside the target Linux image so it selects the matching native addon.
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --omit=optional

FROM build-dependencies AS migration
COPY prisma7.config.ts ./
COPY prisma/ ./prisma/
COPY docker-entrypoint.sh ./docker-entrypoint.sh
USER node
CMD ["npm", "run", "prisma:migrate:deploy"]

FROM base AS runtime
ENV NODE_ENV=production \
    UPLOADS_DIR=/app/storage/uploads

RUN install -d -o node -g node "$UPLOADS_DIR"
COPY package.json ./
COPY docker-entrypoint.sh ./docker-entrypoint.sh
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

USER node
CMD ["node", "dist/main.js"]
