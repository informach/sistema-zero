# Revisão integral da proposta Família e perfis pedagógicos

## Escopo e fontes

- Proposta: `C:/Users/tocha/Downloads/Sistema_Zero_Familia_Proposta_Completa.pdf`, 76 páginas.
- Guia: `C:/Users/tocha/Downloads/Guia_Perfis_Pedagogicos_Sistema_Zero (1).docx`, edição de 06/12/2026.
- A Jornada do Criador foi substituída por faixas. Preservar os direitos e registros históricos; não restaurar travas antigas de progressão.
- Base de revisão: `12fe1e65117c2c9e641e0799536d09bd6f5288b0`, origin/staging em 10/12/2026.
- Revisão e correções em `qa/full-review-familia-20261210`. Arquivos não rastreados encontrados antes do trabalho: `packages/community/` e `packages/studio-runtime/.runtime-release.wrangler.jsonc`; preservar.

## Plano de execução

- [x] Identificar contratos de CI, topologia, documentação e fontes originais.
- [ ] Comparar proposta integral e guia com implementação e pendências anteriores, por requisito.
- [ ] Revisar faixas, capacidades, trilhas, identidade, guarda, fontes de acesso e histórico; reproduzir e corrigir problemas na fonte.
- [ ] Revisar Família/Kids/Escola/Admin, BFFs, bibliotecas, autoria, comunidade, dispositivos e acessibilidade.
- [ ] Revisar financeiro, crédito, extras, consentimento, continuidade e reversões; preservar gates comerciais explícitos da proposta.
- [ ] Remover duplicações e caminhos substituídos comprovadamente sem consumidores, preservando compatibilidade de implantação e dados históricos.
- [ ] Auditar Railway e Cloudflare: estado efetivo, SHAs, variáveis sem valores, migrações, rotas, buckets, CORS, cron e isolamento de ambientes.
- [ ] Medir fluxos afetados em staging e conferir equivalência funcional, incluindo acesso e retomada.
- [ ] Rodar CI remoto e bancos descartáveis; integrar sem perder mudanças concorrentes; publicar staging pelo fluxo oficial.
- [ ] Conferir artefatos implantados e fluxos reais e registrar resultados e limites.

## Critérios de validação

Testes focais leves locais sem `.env`; suítes, builds e perfis pesados no GitHub/serviços remotos, conforme `docs/ambientes-e-fluxo.md`. SQL pulado não conta como validado. Saúde de container não substitui navegação e ações do produto. Toda correção exige reprodução, causa e evidência. Não considerar pendências de conteúdo, revisão pedagógica ou decisão comercial como aprovadas por testes técnicos.

## Infraestrutura inicial

Leitura Railway em 10/12/2026: projeto `415d5a1c-5f75-432c-8445-b395d0977ce3`, ambiente staging `f634cff6-aafb-4804-8b69-172fad4e946e`, 25 serviços com último deployment `SUCCESS`, sem alterações de infraestrutura pendentes. Família usa a chave legada `community`. Essa leitura ainda não qualifica versões, fluxos ou desempenho.

## Achados, correções e evidências

### F01 — faixa de outro dia marcada como atual (corrigido; implantação pendente)

`LearnerBandService` ignorava `today` do Auth e aceitava retratos com instante futuro como frescos. Na virada de São Paulo ou com relógios divergentes, podia persistir uma idade calculada noutro dia, com efeito em ferramentas, IA e ranking. A leitura agora exige o mesmo dia na origem, no início e no fim da consulta; inconsistência conserva o retrato anterior como `stale`, sem escrita. Instante futuro exige nova leitura. Quatro regressões falharam antes da correção e passaram depois.

### F02 — Admin de staging sem bucket UGC (configuração preparada; deploy pendente)

Código exige `R2_UGC_BUCKET` para anexos da moderação, revisão de trabalhos e remoção de dados. A variável existia só na lista de produção e não estava configurada no Admin de staging. Nome movido para a lista comum sem mudar produção. Regressão da declaração falhou antes e passou depois. Em staging foi configurado `testes-ugc`, o mesmo dos apps e do Members, com `skipDeploys=true`; passa a valer no próximo deployment. CORS e operação ainda em conferência.

Focais F01/F02: `bun --no-env-file test packages/members/tests/unit/learner-band.test.ts scripts/ci/railway-config.test.ts`, 78 testes, 425 verificações, zero falhas.

CORS de `testes-ugc`: leitura real confirmou ausência do Admin. Acrescentada regra exclusiva GET/HEAD para Admin de staging e localhost:3005, conservando integralmente a regra anterior. Nova leitura confirmou a política exata. Recibo em investigação operacional, sem alterar buckets de produção.

### F03 — recados canônicos publicados com fonte ainda legada (aberto)

No navegador real, `GET /api/members/teacher-threads/unread-count` retorna 503 `CONVERSATION_SOURCE_UNAVAILABLE`, repetidamente pelo polling do menu. Consulta SQL somente leitura no Members implantado em `12fe1e6511` confirmou `conversation_source_controls`: `teacher-conversations-v1`, modo `legacy`, versão 0. O leitor canônico exige ativação formal. Investigar captura, classificação, backup, importação e reconciliação antes de ativar; não retirar a guarda nem inventar caixa vazia.

Não há aceite final de aderência, deploy ou desempenho.

### F04 — gamificação recusa histórico legítimo depois da ancoragem (corrigido; SQL remoto pendente)

O SQL da base `12fe1e6511` falhou no cenário adulto com XP zero e sem perfil (`48509363357`, job Members): 1.813 testes passaram e um falhou. A revisão histórica já distinguia saldo de marco; `DrizzleNativeOwnGamificationRepository.qualify` ainda tratava qualquer XP/medalha como saldo órfão. `hasGamificationValueSql` passa a ser compartilhado entre revisão e leitor nativo: XP não zero, moeda ou missão resgatada exigem perfil; XP zero, liga e medalha não. A revisão factual e a âncora continuam obrigatórias. A regressão SQL também confere que XP com valor inserido depois da ancoragem permanece recusado. Domínio puro: 7 testes, 17 verificações, zero falhas; isso não substitui SQL real.
