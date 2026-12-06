# Build stage: install all dependencies, generate the Prisma client, compile TypeScript
FROM node:26-bookworm-slim AS build
WORKDIR /app

# openssl is required by Prisma, python3/make/g++ are needed to compile bcrypt when no prebuilt binary is available
RUN apt-get update \
     && apt-get install -y --no-install-recommends openssl python3 make g++ \
     && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# Runtime stage: only the build output and production dependencies
FROM node:26-bookworm-slim
WORKDIR /app

RUN apt-get update \
     && apt-get install -y --no-install-recommends openssl \
     && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production

COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
