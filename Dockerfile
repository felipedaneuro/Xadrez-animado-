FROM node:22-alpine
# O health check do Coolify roda curl dentro do contêiner
RUN apk add --no-cache curl
WORKDIR /app
COPY index.html sw.js manifest.webmanifest ./
COPY css ./css
COPY js ./js
COPY fonts ./fonts
COPY icons ./icons
COPY dist ./dist
COPY vendor ./vendor
COPY tools/uci.js ./tools/uci.js
COPY server ./server
RUN mkdir -p /data && chown node:node /data
USER node
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD wget -qO- http://127.0.0.1:3000/api/saude || exit 1
CMD ["node", "server/server.js"]
