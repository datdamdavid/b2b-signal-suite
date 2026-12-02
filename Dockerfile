FROM node:22-alpine AS builder
WORKDIR /app

COPY packages/mcp-server/package.json ./
COPY packages/mcp-server/src ./src

RUN npm install --no-audit --no-fund && \
    npm install --no-save --no-audit --no-fund tsup@8.4.0 typescript@5.8.2 && \
    ./node_modules/.bin/tsup src/index.ts --format esm --target node22 --clean

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY packages/mcp-server/package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --from=builder /app/dist ./dist

ENTRYPOINT ["node", "dist/index.js"]
