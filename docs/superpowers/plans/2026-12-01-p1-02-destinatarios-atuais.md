# Fontes atuais dos destinatários da equipe — P1-02

> **For agentic workers:** usar executing-plans, implementar nesta sessão,
> revisar/corrigir e continuar a etapa principal. Sem delegar implementação.

**Goal:** substituir a dependência do diretório antigo em uma conta criadora
ativa por fatos atuais explícitos dos perfis, sem inferir pagador ou guarda.

**Architecture:** contrato Core/staff separa busca paginada e seleção de IDs.
Auth confere sessão própria global da equipe e lê fatos mínimos em RRreadonly,
na mesma janela<=2s. Members recebe gateway preparado, que correlaciona pedido,
operador, hash e prazo. O consumidor de broadcasts aplicará licença e roteamento
separadamente; o diretório não é autorização de estudo ou classificação histórica.

**Tech Stack:** Bun1.3.11, TypeScript/Zod, Elysia, Drizzle/PostgreSQL; sem DDL.

**Spec:** ADR007/008; caixa-equipe-conversas.md e regras de continuidade da criança.

## Regras e arquivos

- Auth0044/Members0196 imutáveis. Nenhum Gateway público ou UI é ativado aqui.
- Core/staff/recipient-directory.ts: request estrito ator/SID e query search
  (q<=200, afterUUIDnullable, limit1..100) ou select (1..100IDs únicos). IDs
  normalizados; resposta mesma consulta, operador read próprio e registros
  mínimos. Busca ordenada por UUID; seleção conserva ordem e ausência explícita.
- Registro profileId/profile nullable; fatos contêm origem do cadastro, nome de
  exibição, status, admissionState, detailsVersion, createdAtSQLUTC6, custódia
  explícita nullable e estado familiar quando pertinente. Não consultar usuário
  criador para decidir existência; não trocar origem por guardião ou principal.
- Nome de exibição segue a regra existente: publicNickname ou 'Criador(a)', nunca
  nome privado como fallback. Busca interna pode usar name, como o diretório atual.
  Sem email/telefone/nascimento/financeiro/
  senha, lista de guardiões ou identificação de principal. Nome/UGC permanece
  não confiável para renderização. Não regularizar custódiaNULL implicitamente.
- Search lista perfis ativos incluindo admissão pendente, sem converter em
  elegibilidade. Select devolve também archived e missing para revalidação.
  total precede cursor; nextCursor conserva última referência quando há cauda.
- Digest versionado dos fatos+paginação; não é assinatura/bearer/grant. Core
  valida relações, paginação e correlação. Falha/timeouts não simulam vazio.
- Auth domain port, application/internal/read-staff-recipient-directory.service,
  repository Drizzle, rota POST privada /auth/internal/staff-recipient-directory.
  Token configurado obrigatório, sem Bearer/x-auth/no-store; DI real no servidor.
  Reutilizar readCurrentStaffSession com todas as restrições existentes; reduzir
  timeout à expiração real da sessão e conferir janela após projeção.
- Members port/gateway dedicado consulta Auth por operação, valida request/hash/
  operador/prazo antes de retornar. Sem DI operacional antes de confirmar novo
  produtor implantado. Não reaproveitar a inspeção histórica para finalidade nova.

## Entregas e provas

- [x] Core: schemas estritos, serialização versionada e testes de limites,
  duplicatas, correlação, campos privados, namespace e seleção ausente.
- [x] Auth: produtor/rota/DI reais e provas SQL/HTTP de criador bloqueado/ausente,
  guardiãoB sem assumir origem, UUID adultoigual, search literal/paginação,
  pending/archived/missing, custódiaNULL/real, operador/SID atual e timeout/prazo.
- [x] Members: gateway preparado e testes de correlação/hash/janela/falha e
  captura imutável. Sem grants, materialização, mensagens ou configuração pública.
- [x] Revisão independente/correções, Biome/diffcheck, regressões focadas Core,
  Auth família e interfaces afetadas; docs/checkpoint/execucao e staging. Tipos/
  globais/browser no GitHub. Broadcasts/efeitos/V2/UX/corte continuam obrigatórios.

Evidências finais: AuthSQL202/973 (7novos/45), HTTP136/530 (registroservidor
incluído), Core+3gateways26/133/novos10/42. Revisão independente inicial/delta
sem novo achado; Biome/diffcheck limpos. Sem DDL. Tipos/globais/browser no
GitHub, consumidor Members semDI até confirmar produtor realmente implantado.
