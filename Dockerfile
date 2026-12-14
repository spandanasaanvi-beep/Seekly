FROM node:22-bookworm-slim

ENV NODE_ENV=production
ENV PORT=8080

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package-lock.json ./apps/api/
COPY apps/api/tsconfig.json ./apps/api/
COPY apps/api/src ./apps/api/src
COPY packages ./packages

RUN npm ci --ignore-scripts
RUN npm ci --prefix apps/api --ignore-scripts
RUN npm run build --prefix apps/api

EXPOSE 8080

CMD ["node", "apps/api/dist/apps/api/src/server.js"]
