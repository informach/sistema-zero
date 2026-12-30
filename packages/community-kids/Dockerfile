# Imagem da área do aluno @sistemazero/community-kids (Next.js 16, output standalone).
# IMPORTANTE: o contexto de build é a RAIZ do monorepo (workspace bun: @sistemazero/ui).
# O runtime é NODE (não Bun): `next build`/`next start` sob o runtime do Bun não é
# suportado oficialmente — o bun entra SÓ p/ instalar o workspace (bun.lock).

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS build
# Binário do bun emprestado da imagem oficial (instalação do workspace).
COPY --from=oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile
ENV NODE_ENV=production
# O verificador TypeScript do monorepo ultrapassa o heap automático de 2 GB
# em builders de 8 GB. Reservar até 8 GB só no build; o runtime mantém seu padrão.
ENV NODE_OPTIONS=--max-old-space-size=8192
# Origens públicas usadas na CSP que o Next grava no routes-manifest durante o build.
# Railway só encaminha essas variáveis ao Docker quando o estágio declara ARG.
ARG RAILWAY_GIT_COMMIT_SHA
ARG STUDIO_PYTHON_FRAME_ORIGINS
ARG STUDIO_PRO_RUNTIME_URL
ARG MULTIPLAYER_SOCKET_URL
# Build PACKAGE-LOCAL com runtime Node (gotcha do monorepo: `--filter` da raiz
# quebra a resolução do React nos workers de static-export — ver CLAUDE.md).
RUN cd packages/community-kids && npm run build

FROM node:22.24.0-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070 AS runner
WORKDIR /app
ENV NODE_ENV=production
# Railway injeta $PORT em runtime; fallback p/ a porta canônica do community-kids.
ENV PORT=3008
# `::` p/ a rede privada IPv6 do Railway (mesma lição do HOST :: dos serviços Bun).
ENV HOSTNAME=::
# Este app assina o cookie curto da Área dos Pais; a chave precisa sobreviver a
# restarts e múltiplas réplicas. O launcher compartilhado valida a env no boot.
ENV PARENT_GATE_REQUIRED=1
# O standalone espelha a árvore do monorepo (outputFileTracingRoot = raiz):
# server.js fica em packages/community-kids/, com o node_modules traçado na raiz.
COPY --from=build /app/packages/community-kids/.next/standalone ./
COPY --from=build /app/packages/community-kids/.next/static ./packages/community-kids/.next/static
COPY --from=build /app/packages/community-kids/public ./packages/community-kids/public
# Launcher com fail-fast de env (em prod o Next NÃO roda o register() da
# instrumentation no boot — ver comentário no próprio script). Fonte ÚNICA no
# member-shell (compartilhado com o community-kids); o `import('./server.js')`
# é relativo ao DESTINO da cópia — funciona igual.
COPY --from=build /app/packages/member-shell/scripts/boot-check.mjs ./packages/community-kids/boot-check.mjs
# Cache do otimizador de imagens do Next: a árvore é copiada como root e o
# processo roda como `node` — sem isso todo next/image loga EACCES em prod.
RUN mkdir -p packages/community-kids/.next/cache && chown -R node:node packages/community-kids/.next
COPY --from=build /app/scripts/release/start.mjs ./scripts/release/start.mjs
USER node
EXPOSE 3008
CMD ["node","scripts/release/start.mjs","packages/community-kids/boot-check.mjs","--require-creation-cleanup"]
