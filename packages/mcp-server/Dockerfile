FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json ./
COPY src ./src

RUN npm install --no-audit --no-fund && \
    npx --yes tsup@8.4.0 src/index.ts --format esm --target node20 --clean

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --from=builder /app/dist ./dist

ENTRYPOINT ["node", "dist/index.js"]
