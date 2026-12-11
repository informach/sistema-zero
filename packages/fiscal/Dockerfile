# Imagem do serviço @sistemazero/fiscal (emissão automática de NFS-e).
# IMPORTANTE: o contexto de build é a RAIZ do monorepo (não esta pasta), pois o
# Bun precisa do workspace inteiro para instalar as dependências (inclui
# @sistemazero/core). O certificado A1 NUNCA entra na imagem — vai por env
# (NFSE_CERT_PFX_BASE64 + NFSE_CERT_PASSWORD).
FROM oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18

WORKDIR /app
ENV NODE_ENV=production

# Copia o workspace (o .dockerignore exclui node_modules/.git/.env/certs etc.).
COPY . .

# Instala exatamente o que está no lockfile (inclui devDeps: drizzle-kit é
# necessário para rodar as migrations no pre-deploy).
RUN bun install --frozen-lockfile

# Documental: o app escuta em env.PORT (o Railway injeta $PORT em runtime).
EXPOSE 3009

# Roda como usuário sem privilégios (a imagem oven/bun já provê o usuário `bun`).
USER bun

CMD ["bun", "run", "--filter", "@sistemazero/fiscal", "start"]
