FROM node:22-slim AS builder
WORKDIR /app

COPY apps/client/package*.json ./apps/client/
RUN npm --prefix apps/client ci

COPY apps/client ./apps/client
RUN npm --prefix apps/client run build

FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0

COPY apps/realtime-server/package*.json ./apps/realtime-server/
RUN npm --prefix apps/realtime-server ci --omit=dev

COPY apps/realtime-server ./apps/realtime-server
COPY --from=builder /app/apps/client/dist ./apps/client/dist

EXPOSE 8080
CMD ["node", "apps/realtime-server/src/server.mjs"]
