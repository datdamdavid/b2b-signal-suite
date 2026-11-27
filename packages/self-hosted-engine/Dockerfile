FROM node:22-alpine

WORKDIR /app

# Copy package descriptors and built standalone bundle
COPY package.json ./
RUN npm install --omit=dev --omit=optional --no-audit --no-fund

COPY dist ./dist

ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:8080/health || exit 1

CMD ["node", "dist/server.js"]
