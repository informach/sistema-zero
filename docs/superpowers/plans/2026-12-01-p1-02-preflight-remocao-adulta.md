# Inventário atual da remoção adulta V2 — P1-02

> **For agentic workers:** usar executing-plans; implementar nesta sessão, revisar/corrigir e continuar a etapa autorizada.

**Goal:** fornecer o inventário Auth real necessário para preparar uma remoção adulta sem enviar perfis infantis à cascata antiga.

**Architecture:** contrato Core/account-removal e leitura privada Auth sob própria sessão regular superadmin. Snapshot RRreadonly com janela<=2s, pedido ecoado e hash versionado. Cada coleção tem paginação UUID independente e total antes do cursor: perfis a preservar (origem ou histórico de guardaA), guardasA, famílias cujo principal éA, associações familiaresA e vínculos institucionais explicitamente accountA. PerfilA com UUIDigualcontaA fica separado. A resposta é inventário, não autorização de remoção, classificação de legado ou confirmação durável.

**Tech Stack:** TypeScript/Zod, Auth/Elysia/PostgreSQL/Drizzle/Bun1.3.11; sem DDL.

**Spec:** ADR007/008, continuidade-recuperacao-financeira.md, regra P1-02 de preservar criança/guarda/fontes ao excluir comprador.

## Regras

- Nenhum efeito: não bloquear adulto, terminar sessão/guarda, soltar FK financeira, materializar criança ou criar ledger no GET/leitura.
- Apenas superadmin regular próprio atual: senha/sessão/role/version/activeAccount, sem Kids/desktop/impersonação/revogação/remoção. Prova de equipe/recurso não fornecida pelo browser.
- Token interno configurado obrigatório; recusar Bearer/x-auth; private,no-store; DI real do produtor e teste de registro no servidor.
- Só fatos mínimos/ref/versões/estados/permissões/datas UTC6. Sem nomes privados, email, telefone, DOB, conteúdo de consentimento/declaração ou segredos. Origem histórica não depende de UserA existir.
- Coleções1..200/cursores independentes, total antescursor/nextCursor, ausência explícita da conta; limite não sugere inventário inteiro. Hash cobre o pedido e fatos; nenhuma capability de apagar é produzida.
- Separar subject_kindaccount deprofile nos vínculos. Não usar OR pelo criador como predicado de purga; o OR do inventário apenas encontra perfis a preservar.
- Reusar fatos da própria sessão sem fabricar finalidade de conversa: tornar o contrato do helper factual somente actor, conservando SQL e provas anteriores.
- Sem rota de execução V2/Gateway/consumer/produção. Ledger/confirm/purgas externas/corte ainda necessários; P1-02/021001 abertos.

## Entregas

- [x] Core: schemas estritos, cursores/correlação/privacidade/lease/hash versionado e testes.
- [x] Auth: port/serviço/reader/sourceHTTP/DI/erro503, fatos reais e paginação, prazo até o fim, nenhum efeito.
- [x] SQL real: origemA+guardaB, perfilUUIDigualA, referências de A como guardião de perfilcriadoB, contaAausente comperfispreservados, principalFK emfamíliasclosed/active, linksaccount vsprofileUUIDigual, paginação e µs, atualautoridade/timeout/privacidade. HTTP privado e composição real no servidor.
- [x] Regressões Core/Auth apropriadas, reviewindependente/correções, Biome/diff e documentação/checkpoint/execução. Staging; tipos/globais no GitHub. Sem alegar V2 implementada por inventário.

Evidências: SQL218/1099 (novos6/53), HTTP138/543, Core16/92 em5files(novos4/22), Biome20files/diffcheck. Revisão independente limpa. Fonte real DI noAuth, semDDL/consumer/Gateway/V2operacional. Guia preflight-remocao-adulta.md. NovoSHAremoto pendente; e334tipos46669436952/SQL46669436817 verdes.
