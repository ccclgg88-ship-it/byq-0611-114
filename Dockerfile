FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/api ./api
COPY --from=builder /app/src/types ./src/types
COPY --from=builder /app/src/lib ./src/lib

RUN npm install tsx --no-save

EXPOSE 3001

CMD ["npx", "tsx", "api/server.ts"]
