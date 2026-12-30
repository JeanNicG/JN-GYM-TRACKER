FROM node:24-alpine
WORKDIR /app
RUN apk add --no-cache libqrencode-tools
COPY server.mjs connect.html ./
RUN mkdir /data && chown node:node /data
USER node
CMD ["node", "server.mjs"]
