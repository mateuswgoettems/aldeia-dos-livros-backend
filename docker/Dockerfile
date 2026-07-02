# ---- Base ----
FROM node:22-alpine AS base
WORKDIR /usr/src/app
COPY package.json .yarnrc.yml yarn.lock ./
COPY prisma/schema.prisma ./prisma/schema.prisma

# ---- Builder ----
FROM base AS builder
RUN corepack enable && yarn install --immutable
COPY . .
RUN npx prisma generate
RUN yarn build

# ---- Release ----
FROM node:22-alpine AS release
WORKDIR /usr/src/app

RUN apk add --no-cache openssl && corepack enable

COPY --from=builder /usr/src/app/package.json ./package.json
COPY --from=builder /usr/src/app/.yarnrc.yml ./.yarnrc.yml
COPY --from=builder /usr/src/app/yarn.lock ./yarn.lock
COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/prisma ./prisma

RUN addgroup -S app && adduser -S app -G app
RUN chown -R app:app /usr/src/app
USER app

EXPOSE 3000
CMD ["node", "dist/main"]
