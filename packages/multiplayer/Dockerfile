# Imagem do serviço @sistemazero/multiplayer (salas das partidas).
# IMPORTANTE: o contexto de build é a RAIZ do monorepo (não esta pasta), pois o Bun precisa do
# workspace inteiro para instalar as dependências (core, multiplayer-client, multiplayer-sim).
FROM oven/bun:1.3.11@sha256:0733e50325078969732ebe3b15ce4c4be5082f18c4ac1a0f0ca4839c2e4e42a7

WORKDIR /app
ENV NODE_ENV=production

# Copia o workspace (o .dockerignore exclui node_modules/.git/.env etc.).
COPY . .

# Instala exatamente o que está no lockfile, sem scripts de instalação.
RUN bun install --frozen-lockfile --ignore-scripts

# Documental: o app escuta em env.PORT (o Railway injeta $PORT em runtime).
EXPOSE 3019

# Roda como usuário sem privilégios (a imagem oven/bun já provê o usuário `bun`).
USER bun

# O Bun é o processo principal: o SIGTERM do Railway chega ao servidor, que drena as salas
# (`app.drained`). Por `bun run --filter … start` o sinal não chegava (medido no staging em 11/12).
CMD ["bun", "packages/multiplayer/src/index.ts"]
