FROM node:24-alpine

WORKDIR /app
COPY server.ts ui-apps.ts /app/

ENV BIND=0.0.0.0
ENV PORT=3335
ENV PEARL_API_BASE=https://api.pearl.observer
ENV PEARL_WEB_BASE=https://pearl.observer

USER node
EXPOSE 3335

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3335/healthz >/dev/null || exit 1

CMD ["node", "/app/server.ts"]
