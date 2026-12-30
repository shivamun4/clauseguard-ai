FROM node:22-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY server/package.json server/
COPY client/package.json client/

RUN pnpm install --frozen-lockfile

COPY server/ server/
COPY client/ client/

RUN pnpm build

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

CMD ["node", "server/dist/index.js"]
