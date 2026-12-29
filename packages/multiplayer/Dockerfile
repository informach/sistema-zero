# Imagem do serviço @sistemazero/multiplayer (salas das partidas).
# IMPORTANTE: o contexto de build é a RAIZ do monorepo (não esta pasta), pois o Bun precisa do
# workspace inteiro para instalar as dependências (core, multiplayer-client, multiplayer-sim).
# MP-22: o uv fixado instala o CPython 3.14.2 do analisador Python (a árvore do programa Turtle,
# sem executar o código da criança). O uv confere o arquivo baixado pelo hash que ele conhece.
FROM ghcr.io/astral-sh/uv:0.13.7@sha256:96f40d3904aad8d0bd010539001d36c8e2188b981e1334471a90c4a1d93bb490 AS uv

# `analisador`: a base com o Python; o CI constrói até aqui e confere (job multiplayer-online-browser).
FROM oven/bun:1.3.11@sha256:0733e50325078969732ebe3b15ce4c4be5082f18c4ac1a0f0ca4839c2e4e42a7 AS analisador

# O Python do analisador num caminho fixo, fora do PATH do serviço; o build falha se a versão não
# for exatamente a do compilador (o analisador também confere ao rodar).
COPY --from=uv /uv /usr/local/bin/uv
RUN UV_PYTHON_INSTALL_DIR=/opt/python uv python install 3.14.2 --no-bin \
  && ln -s "$(UV_PYTHON_INSTALL_DIR=/opt/python uv python find --managed-python 3.14.2)" /opt/python/python3.14.2 \
  && /opt/python/python3.14.2 -I -B -c "import sys; assert sys.version_info[:3] == (3, 14, 2), sys.version" \
  && rm /usr/local/bin/uv
ENV MP_PYTHON_EXECUTABLE=/opt/python/python3.14.2

FROM analisador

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
