# Preservação da configuração de armazenamento do Members

CI46530856511 doed367238c passou nas verificações de código, mas a implantação
foi bloqueada antes de aplicar configuração ou criar deployments. O plano propôs
remover members.STUDIO_GALLERY_STORAGE_BASE_URL e
members.STUDIO_LESSON_MODEL_STORAGE_BASE_URL, ausentes da lista de preservação.
Log: ci-ed367-failure.log no diretório de evidências da fase1.

A leitura dos nomes da configuração confirmou ambas em staging e produção,
sem imprimir seus valores. O runtime antigo de staging ainda não contém essas
duas variáveis; o runtime de produção contém ambas. Configuração atual e processo
antigo são estados diferentes. STUDIO_GALLERY_STORAGE_BASE_URL é consumida pelo
Members; a outra é configuração histórica que não deve ser apagada implicitamente.

`.railway/variables.ts` passa a preservar os dois nomes nos ambientes existentes,
sem definir valor, referência ou nova regra do aplicativo. A remoção eventual de
configuração histórica exige procedimento próprio. A proteção contra planos
destrutivos permanece intacta. Seus10testes focados/57asserções e Biome passaram.

O plano real readonly com CLI5.62.1 e árvore commitada
cf3a9d7ebb19dceaa49a043bf4b61da0a92e6be5 confirmou **zero alterações**, sem
destrutividade. Executado pelo wrapper canônico em4ea7d21a3 após instalar somente
o SDK pelo lockfile existente em.railway, como faz a ação do GitHub. Nenhum
typecheck/build local, apply, configpatch, redeploy manual ou alteração de variáveis.
Resumo sem valores em evidencias/p1-02/railway-storage-preservation-plan.json;
plano bruto somente no diretório externo de evidências. O novo CI global continua
obrigatório antes de qualquer alegação de implantação.
