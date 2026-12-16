FROM node:24.24.0-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends --only-upgrade \
        bsdutils libc-bin libc6 libblkid1 libmount1 libpam-modules libpam-modules-bin \
        libpam-runtime libpam0g libsmartcols1 libuuid1 libzstd1 login mount passwd \
        util-linux util-linux-extra zlib1g \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build-dependencies
ENV HUSKY=0
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --include=optional

FROM build-dependencies AS build
COPY next.config.ts tsconfig.json ./
COPY public/ ./public/
COPY src/ ./src/
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
RUN install -d -o node -g node /app/.next/cache

USER node
EXPOSE 3000
CMD ["node", "server.js"]
