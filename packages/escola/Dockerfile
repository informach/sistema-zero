# Imagem do app Escola @sistemazero/escola (Next.js 16, output standalone), só no staging por
# enquanto. Mesma receita do Família: contexto de build na RAIZ do monorepo (workspace bun), o bun
# entra só para instalar o workspace (bun.lock) e o runtime é Node (`next build`/`next start` sob o
# Bun não são suportados oficialmente).

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS build
COPY --from=oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile
ENV NODE_ENV=production
# O verificador TypeScript passa pelo grafo inteiro do member-shell (o mesmo do Família): a mesma
# folga de memória do build do Família.
ENV NODE_OPTIONS=--max-old-space-size=8192
# Origens públicas que a CSP do `next.config.ts` grava no routes-manifest durante o build (o Python
# e o Pro publicado da aula), como no Família. O Railway só encaminha essas variáveis ao Docker
# quando o estágio declara ARG; no runtime a CSP já está fixa.
ARG RAILWAY_GIT_COMMIT_SHA
ARG STUDIO_PYTHON_FRAME_ORIGINS
ARG STUDIO_PRO_RUNTIME_URL
ARG MULTIPLAYER_SOCKET_URL
# Build PACKAGE-LOCAL com runtime Node (o `--filter` da raiz quebra a resolução do React nos
# workers de static-export; ver o CLAUDE.md do Família).
RUN cd packages/escola && npm run build

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS runner
WORKDIR /app
ENV NODE_ENV=production
# O Railway injeta $PORT em runtime; a porta canônica do Escola fica de reserva.
ENV PORT=3018
# `::` para a rede privada IPv6 do Railway.
ENV HOSTNAME=::
# O standalone espelha a árvore do monorepo (outputFileTracingRoot = raiz): o server.js fica em
# packages/escola/, com o node_modules traçado na raiz.
COPY --from=build /app/packages/escola/.next/standalone ./
COPY --from=build /app/packages/escola/.next/static ./packages/escola/.next/static
COPY --from=build /app/packages/escola/public ./packages/escola/public
# O mesmo fail-fast de ambiente dos apps do member-shell (JWT, gateway, emissor, HMAC do BFF),
# antes do server.js.
COPY --from=build /app/packages/member-shell/scripts/boot-check.mjs ./packages/escola/boot-check.mjs
# Cache do otimizador de imagens do Next: a árvore é copiada como root e o processo roda como node.
RUN mkdir -p packages/escola/.next/cache && chown -R node:node packages/escola/.next
COPY --from=build /app/scripts/release/start.mjs ./scripts/release/start.mjs
USER node
EXPOSE 3018
CMD ["node","scripts/release/start.mjs","packages/escola/boot-check.mjs","--app=@sistemazero/escola"]
