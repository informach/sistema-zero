# Imagem do serviço @sistemazero/ai (único serviço que chama os fornecedores de IA).
# IMPORTANTE: o contexto de build é a RAIZ do monorepo (não esta pasta), pois o
# Bun precisa do workspace inteiro para instalar as dependências (inclui @sistemazero/core e @sistemazero/ai-contracts).
FROM oven/bun:1.3.11

WORKDIR /app
ENV NODE_ENV=production

# Copia o workspace (o .dockerignore exclui node_modules/.git/.env etc.).
COPY . .

# Instala exatamente o que está no lockfile (inclui devDeps: drizzle-kit é
# necessário para rodar as migrations no pre-deploy).
RUN bun install --frozen-lockfile

# Documental: o app escuta em env.PORT (o Railway injeta $PORT em runtime).
EXPOSE 3017

# Roda como usuário sem privilégios (a imagem oven/bun já provê o usuário `bun`).
USER bun

CMD ["bun", "run", "--filter", "@sistemazero/ai", "start"]
