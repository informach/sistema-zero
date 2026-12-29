# syntax=docker/dockerfile:1.20.0
# Contexto: raiz do monorepo. Mesma base observada e fixada no Auth.
FROM oven/bun:1.4.4@sha256:1d22548f177f4ff38e0c15baa3c2c46c6c2060ba2d1bc573bb4720b407548f1d AS base

WORKDIR /app
ENV NODE_ENV=production

FROM base AS dependencies
# O lock congelado precisa dos manifests de todos os workspaces, não dos fontes.
COPY package.json bun.lock ./
COPY --parents packages/*/package.json ./
COPY patches ./patches
# "..." inclui também os contratos puros do Arquipélago, nunca o pacote do jogo.
# drizzle-kit permanece instalado para o pre-deploy real db:migrate.
RUN bun install --frozen-lockfile --production --filter '@sistemazero/members...' \
    && mkdir -p packages/members/node_modules packages/core/node_modules \
       packages/studio/node_modules packages/pinta/node_modules packages/ui/node_modules \
       packages/arquipelago-contracts/node_modules packages/molda-cenarios-core/node_modules \
       packages/molda-cenarios-motor/node_modules packages/molda/node_modules

FROM base AS runtime
# Preserva a store e os links do Bun, sem copiar o cache global do instalador.
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/packages/members/node_modules ./packages/members/node_modules
COPY --from=dependencies /app/packages/core/node_modules ./packages/core/node_modules
COPY --from=dependencies /app/packages/studio/node_modules ./packages/studio/node_modules
COPY --from=dependencies /app/packages/pinta/node_modules ./packages/pinta/node_modules
COPY --from=dependencies /app/packages/ui/node_modules ./packages/ui/node_modules
COPY --from=dependencies /app/packages/arquipelago-contracts/node_modules ./packages/arquipelago-contracts/node_modules
COPY --from=dependencies /app/packages/molda-cenarios-core/node_modules ./packages/molda-cenarios-core/node_modules
COPY --from=dependencies /app/packages/molda-cenarios-motor/node_modules ./packages/molda-cenarios-motor/node_modules
COPY --from=dependencies /app/packages/molda/node_modules ./packages/molda/node_modules
COPY package.json tsconfig.base.json ./
COPY packages/members/package.json packages/members/tsconfig.json packages/members/drizzle.config.ts ./packages/members/
# Inclui schema, SQL e journal das migrations, além do grafo real de inicialização.
COPY packages/members/src ./packages/members/src
COPY packages/core/package.json packages/core/tsconfig.json ./packages/core/
COPY packages/core/src ./packages/core/src
COPY packages/studio/package.json packages/studio/tsconfig.json ./packages/studio/
COPY packages/studio/src ./packages/studio/src
COPY packages/pinta/package.json packages/pinta/tsconfig.json ./packages/pinta/
COPY packages/pinta/src ./packages/pinta/src
COPY packages/ui/package.json packages/ui/tsconfig.json ./packages/ui/
COPY packages/ui/src ./packages/ui/src
COPY packages/arquipelago-contracts/package.json packages/arquipelago-contracts/tsconfig.json ./packages/arquipelago-contracts/
COPY packages/arquipelago-contracts/src ./packages/arquipelago-contracts/src
# Molda Cenários: o documento do cenário e os comandos, que o members roda a cada lote do editor.
COPY packages/molda-cenarios-core/package.json packages/molda-cenarios-core/tsconfig.json ./packages/molda-cenarios-core/
COPY packages/molda-cenarios-core/src ./packages/molda-cenarios-core/src
# Validador de conteúdo usado pelo Studio no servidor; não carrega o renderer.
COPY packages/molda-cenarios-motor/package.json packages/molda-cenarios-motor/tsconfig.json ./packages/molda-cenarios-motor/
COPY packages/molda-cenarios-motor/src ./packages/molda-cenarios-motor/src
# A inspeção GLB do validador reutiliza o importador puro já existente do Molda, e a entrega do
# bloco de Molda na aula passa pelo leitor puro `@sistemazero/molda/scene-document`.
COPY packages/molda/package.json packages/molda/tsconfig.json ./packages/molda/
COPY packages/molda/src ./packages/molda/src
# Entradas operacionais existentes; não são executadas durante o build.
COPY packages/members/scripts/adopt-arquipelago-gallery.ts \
     packages/members/scripts/production-schema-a.ts \
     packages/members/scripts/pensa-maintenance.ts \
     packages/members/scripts/pensa-cutover-migrations.ts \
     packages/members/scripts/rollout-molda-entitlements.ts \
     packages/members/scripts/audit-lost-studio-submissions.ts \
     packages/members/scripts/restore-studio-submissions.ts \
     packages/members/scripts/backfill-materials-block.ts \
     packages/members/scripts/backfill-pedagogical-events.ts \
     packages/members/scripts/rebase-lesson-draft-revisions.ts \
     packages/members/scripts/reorganize-desafio-primeiro-jogo.ts \
     packages/members/scripts/migrate-studio-project-examples.ts \
     packages/members/scripts/swap-avatar.ts \
     packages/members/scripts/swap-morada.ts \
     packages/members/scripts/conceder-morada.ts \
     packages/members/scripts/avatar-swap-bank.json ./packages/members/scripts/
# Corte explícito das demos: executado pelo operador somente após os gates.
COPY packages/members/scripts/initialize-activity-demo-private.ts \
     packages/members/scripts/activity-demo-private-context.ts ./packages/members/scripts/
COPY packages/members/scripts/publish-course.ts ./packages/members/scripts/
# Prévia de hospedagem do Mural (MP-28) e plano/conferência da virada (MP-61), chamados
# manualmente com as duas conexões em modo de leitura.
COPY packages/members/scripts/preview-hosting-rule.ts packages/members/scripts/hosting-rule-sources.ts \
     packages/members/scripts/hosting-rule-migration-cli.ts ./packages/members/scripts/
COPY scripts/multiplayer/preview-hosting-rule.ts scripts/multiplayer/hosting-rule-migration.ts ./scripts/multiplayer/
COPY packages/members/scripts/journal-preflight.ts packages/members/scripts/journal-state.ts \
     packages/members/scripts/journal-historical-lineage.ts packages/members/scripts/journal-historical-facts.ts ./packages/members/scripts/
COPY packages/members/scripts/journal-history ./packages/members/scripts/journal-history
COPY packages/members/scripts/lib ./packages/members/scripts/lib
COPY scripts/release/start.mjs ./scripts/release/

# Documental: o app escuta em env.PORT (o Railway injeta $PORT em runtime).
EXPOSE 3004

# Roda como usuário sem privilégios (a imagem oven/bun já provê o usuário `bun`).
USER bun

CMD ["bun","scripts/release/start.mjs","packages/members/src/index.ts"]
