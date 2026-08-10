FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
RUN npx playwright install --with-deps chromium

COPY tsconfig.json eslint.config.js ./
COPY src ./src
COPY scripts ./scripts
RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
CMD ["node", "dist/src/index.js"]
