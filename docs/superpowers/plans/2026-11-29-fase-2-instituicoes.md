# Fase 2 — Instituições parceiras completas · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar contrato, equipe, vínculos, atividades, mediação, módulos e oficinas institucionais em um portal próprio, preservando famílias.

**Architecture:** Evoluir os serviços da main por domínio e integrar as experiências por contexto. Contratos compartilhados antecipam os públicos seguintes; cada fase termina com produto utilizável, conteúdo publicado e operação pronta. Não criar duplicação de identidade, cobrança, agenda ou motor de atividade.

**Tech Stack:** Bun/TypeScript, Elysia, Drizzle/PostgreSQL, Zod, Next.js, Astro, R2, ferramentas e mídia existentes; versões do lockfile da main registrada.

**Spec:** [Proposta técnica completa](../../familias-e-escolas/proposta-tecnica/README.md), capítulos01–09 e contratos.ts; [fonte comercial](../../familias-e-escolas/proposta-recomendada/precificacao.py), guia bibliotecas.py e páginas da revisão7. [Índice e precedência](2026-11-29-implantacao-por-publico.md).

## Global Constraints

- Base exclusiva: `origin/main@7fe1073a8f918782aa55369b885a5bfe5d4441fe`, atualizada remotamente em 29/11/2026; worktree limpo. Na execução, atualizar e registrar o novo SHA antes de aplicar tarefas. A staging não foi analisada e não é referência deste plano.
- Identidade visual obrigatória por espaço: Kids, responsáveis no Kids e portal community/instituições conservam cada qual o padrão atual. Reutilizar tokens/componentes/fontes/shells existentes; sem estilos isolados ou redesign de marca. Aplicar diretrizes-visuais.md e V01–V12 em todo gate, com inspeção humana, acessibilidade e tablet físico.
- Produto completo por público, sem piloto/MVP comercial. Conteúdo prometido, formação, implantação e suporte acompanham F1/F2/F3; F4 amplia o que já funciona.
- Um perfil infantil estável; múltiplos vínculos simultâneos. Principal é preferência de ajuda geral por perfil, não plano, pagador ou moderador universal. Um programa de preço por família/competência.
- Área dos responsáveis permanece no Kids `/pais`, com melhorias e cursos/guias para responsáveis. `packages/community` será portal institucional em F2 e escolar em F3; área de aluno adulto sai após cumprir ou acordar direitos vigentes.
- Informação da direção: oficinas ao vivo, Arquipélago e Python nunca usados em produção. Neles é permitido substituir modelos, APIs e persistência, remover legado e dados de teste sem criar compatibilidade artificial. Conferir dependências compartilhadas e destino dos dados de teste; não excluir dados ou direitos de funcionalidades produtivas por arrasto.
- Famílias, pagamentos, notas e projetos já em uso conservam IDs e direitos efetivamente vendidos. Compatibilidade só onde há consumidor/dado/promessa produtiva; sem proxy, dual writer ou segundo motor para esconder modelo incorreto.
- Core contém schemas/DTOs/funções puras; Auth identidade/guarda/consentimento; Institutions organização/contrato/designação; Members conteúdo/direitos/aprendizagem/bolsas/agenda; Payments razão/cobrança; Fiscal obrigação fiscal; Hub comunidades; Helpdesk atendimento formal; Messaging entrega.
- Reutilizar Bun/TypeScript, Elysia, Drizzle/PostgreSQL, Zod, Next.js/Kids/community, Astro/Funnel, R2 e executor/mídia existentes. Sem segundo ORM, Effect ou motor paralelo de jogos. Versões são as fixadas no lockfile da main na execução, sem upgrade gratuito neste escopo.
- Preços em centavos BRL, competências em `America/Sao_Paulo`, instantes UTC, intervalo semiaberto e relógio injetado. Configuração comercial única versionada; quote/aceite/snapshot não se recalculam pelo catálogo mutável.
- Biblioteca Escolar e Autonomia e Convivência: catálogo contratado atual + adições na vigência, sem limite seis e sem frequência futura garantida. Autoria/publicação de curso e atividade só Sistema Zero.
- Avatar/quarto são nativos, sem SKU. Base institucional: Jornada completa publicada, ferramentas nas aulas e Mural/Clube local. Demais módulos independentes; pacote organizador exige alunos e fonte compatíveis. Ingresso oficial inclui somente uso local dos encontros comprados.
- Presencial: tablet principal, layout adaptativo conforme tarefa, sem mídia; desktop secundário/celular terciário. Gravado/online: desktop principal e tablet adaptado. Qualificar iPad/Android físicos; emulação não substitui ensaio.
- Capacidade: institucional presencial40/classroom40, guided_group8; oficial online8 e presencial20. Até4 educadores/unidade, 1 sala simultânea, 8 encontros de até60min/mês; extra por formato. Classroom usa palco docente, fila e um áudio por vez, não40câmeras.
- Sem diagnóstico, prontuário, garantia de aquisição humana ou pontuação clínica. Evidência distingue declaração/check/partida/ajuda; biblioteca não concede XP/posto. Atividade funciona sem IA ou publicação social.
- Financeiro usa operações duráveis e conservação de saldo por fonte. Provedor aceitar pedido não significa estorno liquidado; resultado desconhecido não é reenviado cegamente. Não inventar `payment.paid` para bolsa, contrato B2B, saldo zero ou crédito interno.
- Migrações: expandir/backfill/verificar/trocar/restringir somente para dados produtivos; journal real por pacote, sem número de migração futuro. RLS com papel runtime sem bypass, autorização atual também em arquivo/export/mídia e nenhum SQL cross-service no runtime.
- Deploy não é executado por este documento. Na implementação usar `.railway/` e `.github/workflows/deploy-production.yml`, SHA main/CI/plano aprovados e Auth/Members coordenados. Conteúdo e bundle do jogo têm publicação própria. Credenciais, domínios, certificados e capacidade fiscal/mídia precisam de preflight real.

---

## Resultado contratado e fronteira desta fase

F2: parceira contrata e fatura CNPJ, admite equipe/criança, atribui Jornada ou biblioteca licenciada, atende, modera, organiza oficina40/8, encerra e exporta; família não perde direitos independentes.

Este plano especifica trabalho futuro; o levantamento foi somente leitura na main. Presença de código não comprova deploy nem qualidade operacional. Os testes e probes abaixo são para construir/executar durante a implementação, não resultados já obtidos.

**Entrada:** gate F1 aprovado, contratos compartilhados estabilizados, evidências e runbooks da fase anterior disponíveis. Uma fase pode iniciar preparação editorial/design antes do gate anterior, mas sua liberação não antecipa dependências.

**Equipe e aceites:** Engenharia de instituições, Auth/Members, finanças/fiscal, portal community, operação de mídia, profissionais/pedagogia, QA e segurança. Gestão da parceira participa do aceite operacional.

**Ordem principal:** P2-01 → equipe/vínculos → contratos e programa parceiro → financeiro/módulos → atribuições/ajuda/laboratório → oficinas/quota40 → portal, conteúdo/formação → P2-15.

**Trabalho paralelo:** Estrutura do portal e conteúdo profissional podem avançar com contratos estáveis. Não testar RLS somente por mocks; mídia40 e CNPJ são pré-condições de venda dessas capacidades.

**Dimensionamento:** o plano não inventa duração ou equipe disponível. Após P1-01 e verificação do delta da main, dimensionar cada tarefa por análise, código, integração, teste, conteúdo, formação, homologação externa e implantação. Dependências e caminho principal estão definidos; datas só são compromisso após capacidade nominal e riscos externos conhecidos.

## Mapa das unidades revisáveis

| Tarefa | Entrega | Dependências diretas | Dono |
|---|---|---|---|
| [P2-01](#p2-01) | Criar o domínio institucional comum e isolamento real | P1-21 | Institutions + Core + infraestrutura |
| [P2-02](#p2-02) | Equipe, delegações e revogação de autoridade | P2-01 / P1-02 | Institutions + Auth + segurança |
| [P2-03](#p2-03) | Vínculos simultâneos, matrícula e custódia | P2-01 / P2-02 / P1-02 / P1-03 | Institutions + Auth + Members |
| [P2-04](#p2-04) | Programa familiar parceiro e condição de preço | P2-03 / P1-04 / P1-06 | Institutions + Catalog + Payments + Funnel |
| [P2-05](#p2-05) | Contratos B2B, vagas e expansão aceita | P2-03 / P1-04 / P1-05 | Institutions + financeiro |
| [P2-06](#p2-06) | Fechamento, Pix, CNPJ e encerramento contratual | P2-05 / P1-07 / P1-08 | Institutions + Payments + Fiscal |
| [P2-07](#p2-07) | Módulos opcionais e bibliotecas profissionais completas | P2-05 / P1-10 / P1-11 | Institutions + Members + Catalog |
| [P2-08](#p2-08) | Atribuições, plano combinado e relatórios factuais | P2-02 / P2-03 / P2-07 / P1-11 / P1-12 | Institutions + Members + profissionais |
| [P2-09](#p2-09) | Roteamento institucional, recados e comunidades locais | P2-02 / P2-03 / P2-08 / P1-14 | Institutions + Members + Helpdesk + Hub |
| [P2-10](#p2-10) | Laboratório e sessões em aparelhos institucionais | P2-03 / P2-08 / P1-12 | Auth + Institutions + member-shell |
| [P2-11](#p2-11) | Oficina institucional por seleção e delegação | P2-02 / P2-07 / P2-08 / P2-10 / P1-15 / P1-17 | Members/live + Institutions + portal |
| [P2-12](#p2-12) | Unidades, quota e capacidade institucional de quarenta | P2-06 / P2-11 / P1-04 | Members/live + Institutions + mídia + operação |
| [P2-13](#p2-13) | Converter community em portal e retirar aluno adulto | P2-02 / P2-03 / P2-05 / P2-08 / P2-09 / P2-11 | Community + Auth + produto + operação |
| [P2-14](#p2-14) | Conteúdo profissional, formação, oferta e bolsas patrocinadas | P2-07 / P2-08 / P2-09 / P2-11 / P2-12 / P2-13 / P1-09 | Pedagogia + comercial + instituições + operação |
| [P2-15](#p2-15) | Homologar e implantar instituições parceiras completas | P2-04 / P2-06 / P2-09 / P2-10 / P2-12 / P2-13 / P2-14 | QA + direção + engenharia + financeiro + coordenação |

Âncoras do leitor HTML usam os IDs das tarefas. No Markdown, use a busca pelo ID se seu visualizador gerar slugs diferentes. Cada tarefa é um pacote de trabalho revisável; seus passos são ações de execução. Dividir internamente em commits menores quando necessário, mantendo o mesmo aceite e sem liberar fluxo pela metade.

## Contratos, HTTP e erros

Copiar schemas e tipos de `docs/familias-e-escolas/proposta-tecnica/contratos.ts` para os módulos donos em Core e testar runtime/serialização. Esse arquivo documental não é import de produção. A tabela de APIs do capítulo05 e as regras do capítulo08 são o catálogo de comandos/consultas; esta fase ativa apenas seus recortes. DTOs novos não podem trocar nomes de campos dos contratos sem atualizar proposta, consumidores e teste na mesma unidade revisável.

Erros seguem a taxonomia `ApiError` do contrato: validação de entrada, autorização, conflito de versão/estado, capacidade, elegibilidade/licença, dependência indisponível e operação em processamento. Mensagem pública não revela outro perfil/tenant. HTTP/BFF/Gateway têm testes das rotas exatas e dos headers de autoridade. Operações assíncronas retornam `OperationView`; sucesso de transporte não é conclusão financeira, editorial ou de admissão.

## Tarefas detalhadas

## Design e UX: parte obrigatória da execução

Aplicar [diretrizes visuais e V01–V12](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) em cada tarefa que afete interface, fluxo, texto ou estados. Usar o sistema visual atual de cada espaço: Kids para criança, shell dos pais para responsáveis e identidade community para portal institucional. Não aplicar uma aparência uniforme aos três nem criar identidades diferentes por módulo dentro do mesmo espaço.

P1-01 inventaria tokens, componentes e capturas de referência; P1-18 entrega os fluxos Kids/pais com revisão visual; P2-13 transforma o portal; P3-06 qualifica o tablet escolar; P4-01/P4-06 mantêm coerência na expansão. O HTML fornecido pela direção é orientação visual, com regras antigas substituídas pela proposta atual. Não copiar seu texto comercial como requisito novo.

Todo PR de UI identifica pessoa/tarefa, identidade do espaço, componentes reutilizados, estados, navegação, layouts e evidências. Gate visual exige fonte/ícone carregados, espaçamento/alinhamento, cor/contraste, hierarquia, acessibilidade, responsividade e continuidade das ferramentas. Screenshot automático não substitui revisão de acabamento/uso; build verde não aprova visual.

<a id="p2-01"></a>

### P2-01 · Criar o domínio institucional comum e isolamento real

**Responsável:** Institutions + Core + infraestrutura. **Depende de:** `P1-21`

**Cobertura:** R24 · R25 · R26 · R55 · R56 · R57 · R78; E03; T05/T06/T20/T27.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/package.json` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/composition-root.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/domain/institution/institution.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/infrastructure/persistence/drizzle/schema.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/interfaces/http/institutions.routes.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/institutions/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/api-gateway/gateway.config.ts` | Alterar arquivo existente na main |
| `.railway/services/institutions.json` | Criar arquivo alvo (ausente na main) |
| `.railway/variables.ts` | Alterar arquivo existente na main |
| `packages/institutions/tests/proposta/p2-01.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Institutions é dono de organização/unidade/turma/registro/designação/contrato; Auth de identidade/vínculos/consentimento; Members de aprendizagem/direitos/agenda. kind partner|school no mesmo domínio. HTTP /institutions e contratos Core versionados.

**Implementação e invariantes:** Criar pacote inexistente na main com Bun/Elysia/Drizzle/PostgreSQL e padrões hexagonais dos demais serviços. Organização, unidade e turmas têm tenantId consistente, chaves compostas e RLS; papel SQL runtime não pode bypassar. Actor/contexto confiáveis entram por Gateway/BFF, nunca por header livre do browser. Pool limpa contexto e transações usam tenant efetivo. Configurar serviço Railway canônico, secrets por consumidor, readiness, métricas, deploy/CI e workers. Não criar segundo serviço para escolas ou consultar tabelas Auth/Members diretamente.

**Persistência, efeitos e migração:** Novo schema/journal Institutions: institutions, units, classes, staff_assignments, operations/outbox/inbox. Adotar papel SQL sem bypass e migração com RLS ensaiada em PostgreSQL real.

Criar também `packages/institutions/tsconfig.json`, `drizzle.config.ts`, `Dockerfile`, diretório de migrações e scripts `test`, `typecheck`, `check`, `db:generate`, `db:migrate` compatíveis com os serviços existentes. Conectar `.railway/railway.ts`, `.railway/production-sources.ts` e a lista/plano de serviços de `scripts/ci/production-release.mjs`. Adicionar testes Gateway e CI antes de registrar o novo upstream. Infraestrutura nova tem plano revisável de variáveis/domínio/volume/papel SQL e publicação explícita; não contornar o gate dos serviços existentes.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP201 = {
  attemptCrossTenantReadWrite(): Promise<{rowsRead:number; writesCommitted:number; leakedPoolTenant:boolean}>
}

export async function assertP201(sut: ProbeP201) {
  const r = await sut.attemptCrossTenantReadWrite();
  expect(r.rowsRead).toBe(0);
  expect(r.writesCommitted).toBe(0);
  expect(r.leakedPoolTenant).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-01.test.ts` depois de registrar `assertP201` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-01 criar o domínio institucional comum e isolamento real`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. SELECT sem filtro não vê outro tenant.
2. INSERT com FK cruzada é negado.
3. Conexão devolvida ao pool não carrega tenant anterior.
4. Export e views respeitam RLS.
5. Gateway não aceita tenant forjado.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-02"></a>

### P2-02 · Equipe, delegações e revogação de autoridade

**Responsável:** Institutions + Auth + segurança. **Depende de:** `P2-01`, `P1-02`

**Cobertura:** R24 · R25 · R26 · R50 · R64 · R78 · R79; E03/E04/E17; T05/T06/T12/T21/T27.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/domain/staff/institution-staff.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/staff/staff.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/authorization/institution-authority.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/institutions/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/live/contracts.ts` | Alterar arquivo existente na main |
| `packages/institutions/tests/proposta/p2-02.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** InstitutionPermission, InstitutionStaffGrant e EducatorDelegation; autoridade por instituição/unidade/turma/ação e authorizationVersion. staff global não é pré-requisito para professor/tutor/monitor.

**Implementação e invariantes:** Entregar convite/aceite/remoção de gestor, coordenador, financeiro, professor, profissional, tutor e monitor. Separar gestão contratual de condução, leitura de relatório e publicação editorial. Substituição tem vigência e escopo, não conta compartilhada. Remoção revoga consulta/export/assistência e conexões ativas imediatamente, mesmo com JWT válido, e invalida cache de autoridade. Gestão/profissionais possuem canal SZ e support_escalate. Menor privilégio impede financeiro ler conteúdo pedagógico e professor contratar dívida sem poder financeiro.

**Persistência, efeitos e migração:** Institutions: staff_invitations e scoped_grants com histórico. Auth materializa versão de autorização; evento não reativa revogação mais nova por replay.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP202 = {
  revokeStaffWithValidJwt(): Promise<{reportAllowed:boolean; mediaConnected:boolean; otherTeacherAllowed:boolean}>
}

export async function assertP202(sut: ProbeP202) {
  const r = await sut.revokeStaffWithValidJwt();
  expect(r.reportAllowed).toBe(false);
  expect(r.mediaConnected).toBe(false);
  expect(r.otherTeacherAllowed).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-02.test.ts` depois de registrar `assertP202` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-02 equipe, delegações e revogação de autoridade`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Profissional removido com sessão aberta recebe negação.
2. Substituto vê só turma designada.
3. Financeiro não lê relato da criança.
4. Educador externo conduz sem staff.
5. Revogação não depende de expiração do JWT.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-03"></a>

### P2-03 · Vínculos simultâneos, matrícula e custódia

**Responsável:** Institutions + Auth + Members. **Depende de:** `P2-01`, `P2-02`, `P1-02`, `P1-03`

**Cobertura:** R08 · R19 · R21 · R22 · R23 · R24 · R25 · R27 · R33 · R35 · R77 · R78 · R94 · R95; E02/E04; T03/T04/T06/T07/T27/T36.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/enrollments/enrollment.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/registrations/registration-import.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/affiliations/profile-affiliation.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/profiles/profile-admission.service.ts` | Alterar arquivo existente na main |
| `packages/core/src/institutions/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/familia/page.tsx` | Alterar arquivo existente na main |
| `packages/institutions/tests/proposta/p2-03.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** ProfileAffiliation representa vínculo; principal por perfil só roteia ajuda geral. Registro→aprovação de pertença→aceite familiar/autoridade aplicável→fonte/capacidade→ativação durável. Código comercial, bilhete de claim e crachá são objetos distintos.

**Implementação e invariantes:** Permitir perfil em clínica e futura escola simultaneamente; escolha de principal não move projeto, preço familiar ou consentimento. Convidar família existente sem duplicar conta/perfil. Importação tem dry run, chave externa, relatório de erros e reexecução; dados mínimos e deduplicação assistida, nunca merge de XP. Custódia provisória apenas com autorização institucional aplicável e escopo restrito; sem fakeemail/conta adulta. Claim preserva ID, evidências e fontes. Família pode retirar vínculo; profissional perde acesso no ato, histórico financeiro permanece. Com vínculos mas sem principal válida, ajuda geral fica route_pending privada.

**Persistência, efeitos e migração:** Institutions: registrations, enrollments, import_batches e recipient links operacionais; Auth: affiliations, principal_preferences, custody/claim proofs. Eventos só ativam após fonte compatível, sem ciclo de admissão.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP203 = {
  endOneOfTwoAffiliations(): Promise<{activeLinks:number; profileCount:number; closedInstitutionCanRead:boolean; generalRoute:string}>
}

export async function assertP203(sut: ProbeP203) {
  const r = await sut.endOneOfTwoAffiliations();
  expect(r.activeLinks).toBe(1);
  expect(r.profileCount).toBe(1);
  expect(r.closedInstitutionCanRead).toBe(false);
  expect(r.generalRoute).toBe('route_pending');
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-03.test.ts` depois de registrar `assertP203` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-03 vínculos simultâneos, matrícula e custódia`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Compra por código não prova pertença.
2. Mesmo perfil mantém dois vínculos e dois recortes.
3. Claim com duas contas não duplica criança.
4. Saída de uma instituição preserva a outra.
5. Replay antigo não reativa vínculo encerrado.
6. Principal encerrada não escolhe destinatário arbitrário.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-04"></a>

### P2-04 · Programa familiar parceiro e condição de preço

**Responsável:** Institutions + Catalog + Payments + Funnel. **Depende de:** `P2-03`, `P1-04`, `P1-06`

**Cobertura:** R29 · R30 · R34 · R37 · R38 · R39 · R74 · R75 · R76 · R78 · R88 · R92; E09/E20; T14/T15/T26/T27/T33/T34.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/pricing-programs/pricing-program.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/catalog/src/domain/pricing/pricing-table.ts` | Criar arquivo alvo (ausente na main) |
| `packages/payments/src/domain/family-agreement/family-agreement.ts` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/src/server/family-plan-change.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/conta/page.tsx` | Alterar arquivo existente na main |
| `packages/institutions/tests/proposta/p2-04.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** pricing_program_id único por familyId/competência; snapshot de volume com cutoff/watermark em São Paulo. Elegibilidade e programa financeiro não são a preferência principal de ajuda.

**Implementação e invariantes:** Aplicar mensal 89,90/79,90/69,90/59,90 e seis meses 499/449/399/349 nas faixas 1–9/10–29/30–99/100+. Programa novo com zero pagantes usa primeira faixa sem inventar família. Contar família uma vez, base com financiamento confirmado e cobertura paga no corte; antecipado ativo conta, bolsa/carência sem pagamento/addon isolado não contam. Corte considera último instante do mês anterior e snapshot no dia 1. Família escolhe um programa financeiro por competência, mesmo com irmãos e instituições diferentes. Parceira mantém Jornada/ferramentas livres; jogo avulso. Último vínculo encerra elegibilidade futura sem trocar cobrança automaticamente para 97.

**Persistência, efeitos e migração:** Institutions: pricing_programs e program_volume_snapshots; Payments guarda acordo/aceite. Fechamento de volume imutável com correção por ajuste auditado, sem reescrever compra.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP204 = {
  countFamilyWithTwoChildrenAndTwoLinks(): Promise<{paidFamilyCount:number; pricingPrograms:number; helpPrincipalAffectsPrice:boolean}>
}

export async function assertP204(sut: ProbeP204) {
  const r = await sut.countFamilyWithTwoChildrenAndTwoLinks();
  expect(r.paidFamilyCount).toBe(1);
  expect(r.pricingPrograms).toBe(1);
  expect(r.helpPrincipalAffectsPrice).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-04.test.ts` depois de registrar `assertP204` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-04 programa familiar parceiro e condição de preço`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Irmãos em duas instituições não contam duas famílias.
2. Programa sem pagantes começa primeira faixa.
3. Antecipado pago conta durante cobertura.
4. Carência não paga não infla volume.
5. Alterar principal não altera preço.
6. Perda de vínculo não cria aumento sem aceite.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-05"></a>

### P2-05 · Contratos B2B, vagas e expansão aceita

**Responsável:** Institutions + financeiro. **Depende de:** `P2-03`, `P1-04`, `P1-05`

**Cobertura:** R24 · R27 · R33 · R41 · R43 · R44 · R74 · R75 · R80 · R88; E11/E20; T07/T17/T26/T29/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/domain/contracts/institutional-contract.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/contracts/contract.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/domain/seats/seat-occupancy.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/seats/seat-allocation.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/family-commerce/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p2-05.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** InstitutionalContractPolicy; quantidade contratada, reserva, ocupação, direito e quantidade faturável são conceitos separados. Contrato assinado origina obrigação e grant, não payment.paid fictício.

**Implementação e invariantes:** Flex mínimo dez×49,90; reserva anual mínimo cinquenta com blocos marginais 39,90/34,90/29,90. Aceite congela escopo, vigência, tabela, mínimos, aviso e compensação. Capacidade financiadora existe antes do ingresso. Expansão exige cotação/aditivo pelo representante financeiro e obrigação proporcional antes de grant; professor/importação não contraem dívida. Parceira Flex reduz pagantes institucionais no próximo corte quando há plano familiar confirmado, preservando piso dez; reserva não reduz compromisso. Saída de vínculo não apaga ocupação financeira histórica. Não confundir capacidade de vagas com limite da sala de oficina.

**Persistência, efeitos e migração:** Institutions: contracts, contract_revisions, commercial_acceptances, seat_reservations e seat_occupancies. Constraints de intervalos/capacidade e aditivos; contrato/obrigação persistidos antes do pedido de licença.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP205 = {
  admitBeyondCapacityWithoutAcceptance(): Promise<{granted:boolean; createdDebtCents:number; pendingApproval:boolean}>
}

export async function assertP205(sut: ProbeP205) {
  const r = await sut.admitBeyondCapacityWithoutAcceptance();
  expect(r.granted).toBe(false);
  expect(r.createdDebtCents).toBe(0);
  expect(r.pendingApproval).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-05.test.ts` depois de registrar `assertP205` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-05 contratos b2b, vagas e expansão aceita`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Sem capacidade/aditivo, aluno fica pendente sem débito oculto.
2. 50/100/250 vagas custam 1995/3740/8225 por mês.
3. Plano familiar reduz Flex parceira no próximo corte até piso.
4. Reserva mantém quantidade comprometida.
5. Troca de principal não altera contrato.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-06"></a>

### P2-06 · Fechamento, Pix, CNPJ e encerramento contratual

**Responsável:** Institutions + Payments + Fiscal. **Depende de:** `P2-05`, `P1-07`, `P1-08`

**Cobertura:** R40 · R41 · R42 · R43 · R44 · R46 · R47 · R54 · R56 · R82 · R88 · R89; E10/E11/E15; T15/T16/T17/T28/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/billing/billing-closure.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/domain/billing/billing-segment.ts` | Criar arquivo alvo (ausente na main) |
| `packages/payments/src/application/obligations/payment-obligation.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/fiscal/src/domain/dps/dps-builder.ts` | Alterar arquivo existente na main |
| `packages/fiscal/src/application/reconcile-funding/reconcile-funding.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p2-06.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** InstitutionalBillingSegment, InstitutionalInvoice, PaymentObligation e FiscalObligation. Chave única contrato/segmento/competência/fato comercial; reemissão Pix cria tentativa, não nova dívida.

**Implementação e invariantes:** Competência civil São Paulo: corte dia 1, demonstrativo até 3, vencimento 10. Ativação/aditivo entre cortes geram pró-rata de intervalo real e vencimento dez dias corridos da emissão; inicial e ordinária disputam mesma unicidade. Fim conhecido limita segmento e impede 13ª mensalidade. Término natural anual reconcilia exatamente total aceito, incluindo fevereiro/bissexto/resíduo. Saída antecipada apura serviço e compensação máxima de uma mensalidade, com avisos Flex30/anual60 e renovação explícita. Recebimento Pix tardio/excedente vai ao ledger, saldo zero não cria pagamento. CNPJ automático homologado antes da liberação B2B; emitir/receber/reconciliar são estados próprios. Atraso avisa no dia após vencimento, caso financeiro no oitavo; suspensão administrativa comunicada preserva fontes familiares.

**Persistência, efeitos e migração:** Institutions: billing_closures, immutable_invoice_lines, billing_segments e disputes. Payments ledger/attempts; Fiscal obrigação única por origem. Banco e relógio realista de calendário nos testes; efeitos externos só em homologação configurada.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP206 = {
  closeNaturalAnnualInLeapYear(): Promise<{acceptedAnnualCents:number; finalDueCents:number; thirteenthFullMonth:boolean}>
}

export async function assertP206(sut: ProbeP206) {
  const r = await sut.closeNaturalAnnualInLeapYear();
  expect(r.finalDueCents).toBe(r.acceptedAnnualCents);
  expect(r.thirteenthFullMonth).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-06.test.ts` depois de registrar `assertP206` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-06 fechamento, pix, cnpj e encerramento contratual`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Ativação exatamente no corte não duplica segmento.
2. Pix antigo pago após reemissão liquida uma vez.
3. Ano bissexto termina no valor anual aceito.
4. Saída antecipada não cobra saldo anual inteiro.
5. CNPJ diferente do titular de cartão é emitido corretamente.
6. Inadimplência não bloqueia automaticamente turma inteira.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-07"></a>

### P2-07 · Módulos opcionais e bibliotecas profissionais completas

**Responsável:** Institutions + Members + Catalog. **Depende de:** `P2-05`, `P1-10`, `P1-11`

**Cobertura:** R02 · R06 · R15 · R16 · R28 · R32 · R33 · R34 · R35 · R61 · R65 · R69 · R74 · R80 · R81 · R88; E04/E07/E08/E18/E19/E20; T01/T02/T07/T13/T17/T23/T26/T29/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/modules/module-contract.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/activity-library/library-catalog.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/access-rights/access-decision.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/catalog/src/domain/pricing/pricing-table.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p2-07.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** LibraryLicense por perfil/audiência e módulos independentes. Base institucional = Jornada inteira publicada + ferramentas na aula + Mural/Clube local. Pacote organizador não financia licença dos participantes.

**Implementação e invariantes:** Entregar contratação independente de Escolar/Autonomia, ferramentas livres, Arquipélago e organizador. Biblioteca por perfil 9,90/8,90/7,90, ferramentas14,90/12,90/10,90 e jogo19,90/17,90/14,90 nos blocos1–9/10–49/50+; anuais avulsos12 meses=10×total mensal graduado. Mínimo de addon um perfil; não herdar mínimo dez/cinquenta da base. Cancelamento mensal no fim do período pago sem aviso30 da base. Catálogo profissional completo atual+adições na vigência, com guia por papel. Sem biblioteca, profissional atribui cursos da Jornada; não fica sem ação. Direito familiar equivalente evita compra duplicada, mas não entrega guia profissional ou cobertura de irmão automaticamente.

**Persistência, efeitos e migração:** Institutions: module_agreements e beneficiários por período; Members grants/LibraryLicense. Coleção histórica fixa continua identificada, sem transformar catálogo dinâmico em lista congelada de seis.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP207 = {
  inspectBaseInstitutionalRights(): Promise<{journey:boolean; lessonTool:boolean; freeTool:boolean; library:boolean; game:boolean; avatar:boolean}>
}

export async function assertP207(sut: ProbeP207) {
  const r = await sut.inspectBaseInstitutionalRights();
  expect(r).toEqual({journey:true, lessonTool:true, freeTool:false, library:false, game:false, avatar:true});
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-07.test.ts` depois de registrar `assertP207` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-07 módulos opcionais e bibliotecas profissionais completas`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Base nega biblioteca/jogo/editor livre e permite aula.
2. Biblioteca inclui nova publicação durante vigência.
3. Um perfil de addon pode ser comprado.
4. Guia profissional exige designação atual.
5. Fim de addon preserva base.
6. Sem biblioteca atribuição de curso funciona.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-08"></a>

### P2-08 · Atribuições, plano combinado e relatórios factuais

**Responsável:** Institutions + Members + profissionais. **Depende de:** `P2-02`, `P2-03`, `P2-07`, `P1-11`, `P1-12`

**Cobertura:** R08 · R09 · R10 · R11 · R12 · R14 · R15 · R16 · R17 · R18 · R24 · R50 · R83 · R85 · R86; E07; T07/T09/T11/T12/T30/T31.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/assignments/assignment.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/support-plans/support-plan.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/reports/participation-report.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/journey-executions/journey-execution.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/activity-attempts/activity-attempt.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p2-08.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** PublishAssignmentCommand fixa destinatários, ContentRef, variante, prazo e apoios; Members resolve origin/recipient e publica evidência. SupportPlan mistura cursos, atividades e partidas, sem campo clínico.

**Implementação e invariantes:** Atribuir turma/indivíduo, alterar prazo e apoios por revisão e admitir aluno posterior com decisão explícita. Curso já concluído permite aproveitamento ou variação sem duplicar XP. Plano do profissional combina Jornada, construir/completar/adaptar e jogar com mediação; variar por criança sem trocar baseline silenciosamente. Relatórios paginados mostram fatos/prática/ajuda/versão e critérios, nunca score diagnóstico ou aquisição garantida. Relato do adulto mantém proveniência. Trabalho compartilhado identifica participantes e contribuições; profissional só lê seu recorte atual, não outros espaços da criança.

**Persistência, efeitos e migração:** Institutions: assignments, assignment_revisions, recipients, support_plans e session_records. Members conserva tentativas/execuções/evidências e emite projeção mínima; não duplicar motor pedagógico em Institutions.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP208 = {
  assignCompletedCourseWithVariation(): Promise<{newGlobalCompletions:number; variationResponseCreated:boolean; foreignContextVisible:boolean}>
}

export async function assertP208(sut: ProbeP208) {
  const r = await sut.assignCompletedCourseWithVariation();
  expect(r.newGlobalCompletions).toBe(0);
  expect(r.variationResponseCreated).toBe(true);
  expect(r.foreignContextVisible).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-08.test.ts` depois de registrar `assertP208` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-08 atribuições, plano combinado e relatórios factuais`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Mesma criança faz mesmo conteúdo em dois contextos separados.
2. Atribuição verifica licença no publish e no start.
3. Aluno novo após publish não herda tarefa silenciosamente.
4. Curso concluído não gera XP repetido.
5. Relatório não revela projeto de outra instituição.
6. Troca de variante cria sucessora rastreada.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-09"></a>

### P2-09 · Roteamento institucional, recados e comunidades locais

**Responsável:** Institutions + Members + Helpdesk + Hub. **Depende de:** `P2-02`, `P2-03`, `P2-08`, `P1-14`

**Cobertura:** R24 · R25 · R50 · R51 · R54 · R57 · R78 · R79 · R94 · R96; E14/E15; T06/T12/T19/T27/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/support/support-routing.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/teacher-threads/teacher-threads.service.ts` | Alterar arquivo existente na main |
| `packages/hub/src/application/spaces/institution-space.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/hub/src/interfaces/http/routes/moderation.routes.ts` | Alterar arquivo existente na main |
| `packages/helpdesk/src/interfaces/http/routes/customer-tickets.routes.ts` | Alterar arquivo existente na main |
| `packages/institutions/tests/proposta/p2-09.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Atividade/oficina→educador/designação da origem; geral→principal escolhida; sem vínculos→SZ; vínculos sem principal válida→route_pending sem owner. Escalonamento SZ apenas por profissional/gestão ou canal protegido.

**Implementação e invariantes:** Família vinculada usa responsável da turma/instituição, inclusive em compra própria quando pergunta geral; ingresso oficial mantém educador SZ daquela oficina. Biblioteca doméstica sem mediador usa rota geral e compartilhamento mínimo opcional, sem obrigar principal a comprar biblioteca ou ganhar guia. Coordenador só recebe origem/destino previamente resolvidos; não usar fallback amplo. Reatribuição conserva thread e histórico, corta profissional antigo e mantém guardião autorizado. Clube/Mural são espaços separados por owner; criança escolhe espaço permitido, principal não define postagem. Moderação local não ganha staff SZ nem vê denúncia contra si. Gestão/profissionais têm conversa direta SZ.

**Persistência, efeitos e migração:** Destinos versionados e trilha de handoff no Members/Institutions; Hub dono das ACLs dos espaços; Helpdesk recebe somente ticket formal/escalonamento com recorte mínimo.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP209 = {
  routeGeneralWithLinksWithoutPrincipal(): Promise<{state:string; ownerId:string|null; broadcastCount:number}>
}

export async function assertP209(sut: ProbeP209) {
  const r = await sut.routeGeneralWithLinksWithoutPrincipal();
  expect(r.state).toBe('route_pending');
  expect(r.ownerId).toBeNull();
  expect(r.broadcastCount).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p2-09.test.ts` depois de registrar `assertP209` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-09 roteamento institucional, recados e comunidades locais`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Família com escola+clínica pergunta da tarefa à origem.
2. Principal pendente conserva mensagem privada.
3. Comprar 97 não desvia ajuda para SZ se vínculo ativo.
4. Moderador local não acessa outro espaço.
5. Denúncia protegida não chega ao acusado.
6. Responsável lê recado pedagógico permitido.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-10"></a>

### P2-10 · Laboratório e sessões em aparelhos institucionais

**Responsável:** Auth + Institutions + member-shell. **Depende de:** `P2-03`, `P2-08`, `P1-12`

**Cobertura:** R21 · R22 · R25 · R48 · R49 · R52 · R53 · R54 · R73 · R96; E13/E14; T04/T10/T18/T19/T25/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/auth/src/application/institution-devices/institution-device.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/domain/study-access/institutional-study-session.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/devices/device-admission.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/member-shell/src/components/institutions/learner-switch.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/learning-context/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/tests/proposta/p2-10.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Credencial de aparelho institucional e crachá individual não são grants domésticos. Sessão restrita referencia tenant/coorte/perfil/origem e vigência atual, sem acesso à área de responsáveis ou financeiro.

**Implementação e invariantes:** Admitir/revogar aparelhos e crachás, expirar sessão, trocar aluno e recuperar trabalho com segurança. Isolar caches, URLs assinadas, tokens, histórico de navegação, IA e uploads por contexto. Antes da troca, concluir envio ou selar fila privada recuperável ao proprietário; não descartar revisão e não expor ao seguinte. Tratar rede intermitente, aparelho perdido e retomada sem prometer plataforma inteira offline. Controle temporal permite salvar ao encerrar. Essa fundação já atende presencial em instituição e é reutilizada pela escola.

**Persistência, efeitos e migração:** Auth: institution_devices, badges, scoped_sessions e revocation_versions. Armazenamento local segregado com chave/namespace de sessão; logout elimina autoridade e exposição, não apaga o único trabalho pendente.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP210 = {
  switchLearnerDuringUpload(): Promise<{previousProjectVisible:boolean; previousWorkRecoverable:boolean; parentAreaAllowed:boolean}>
}

export async function assertP210(sut: ProbeP210) {
  const r = await sut.switchLearnerDuringUpload();
  expect(r.previousProjectVisible).toBe(false);
  expect(r.previousWorkRecoverable).toBe(true);
  expect(r.parentAreaAllowed).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/auth/tests/proposta/p2-10.test.ts` depois de registrar `assertP210` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-10 laboratório e sessões em aparelhos institucionais`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Crachá usado em aparelho não admitido é negado.
2. Troca durante upload não mostra projeto anterior.
3. Revogar dispositivo corta sessão ativa.
4. Aluno não acessa /pais.
5. Offline não publica fila privada para próximo aluno.
6. Suspensão e rotação retomam projeto salvo.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-11"></a>

### P2-11 · Oficina institucional por seleção e delegação

**Responsável:** Members/live + Institutions + portal. **Depende de:** `P2-02`, `P2-07`, `P2-08`, `P2-10`, `P1-15`, `P1-17`

**Cobertura:** R24 · R25 · R61 · R62 · R63 · R64 · R65 · R66 · R68 · R71 · R72 · R73 · R83 · R84 · R87 · R96; E17; T09/T21/T24/T25/T30/T32/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/application/live/live.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/live/workshop-content-plan.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/workshops/workshop-request.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/member-shell/src/components/institutions/workshop-builder.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/oficinas/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/proposta/p2-11.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** WorkshopOwner institutional e EducatorDelegation usam o mesmo motor oficial; Institutions solicita agenda segundo contrato, Members/live é autoridade de publicação/ocorrência/workspace.

**Implementação e invariantes:** Portal permite selecionar curso ou atividade já publicados e permitidos, modo, formato, educadores e turma; nenhuma autoria de curso/atividade pela instituição. Verificar pacote organizador, direito institucional à fonte e licença compatível de cada participante. Falta de biblioteca não é resolvida por compra do pacote de oficinas. Presencial sem mídia e online com palco preservam partes/etapas e projetos. Assistência adulta tem lease/autor real; revogação fecha acesso e gravação ativa. Conteúdo por ocorrência e itens estáveis impedem ticket abrir curso inteiro ou duas oficinas compartilharem o mesmo projeto.

**Persistência, efeitos e migração:** Reutilizar modelos de oficina fase 1; acrescentar owner/delegação/solicitação com FK de contrato e content plan. Não criar segunda agenda em Institutions.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP211 = {
  startOrganizerWithoutParticipantLicense(): Promise<{started:boolean; sourceCourseCreated:boolean; staffPromoted:boolean}>
}

export async function assertP211(sut: ProbeP211) {
  const r = await sut.startOrganizerWithoutParticipantLicense();
  expect(r.started).toBe(false);
  expect(r.sourceCourseCreated).toBe(false);
  expect(r.staffPromoted).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p2-11.test.ts` depois de registrar `assertP211` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-11 oficina institucional por seleção e delegação`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Professor sem staff cria agenda autorizada, não curso.
2. Organizador sem licença do aluno nega início.
3. Presencial não pede câmera.
4. Fonte não licenciada é recusada na seleção/start.
5. Substituto só assume delegação válida.
6. Revogação corta assistência aberta.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-12"></a>

### P2-12 · Unidades, quota e capacidade institucional de quarenta

**Responsável:** Members/live + Institutions + mídia + operação. **Depende de:** `P2-06`, `P2-11`, `P1-04`

**Cobertura:** R57 · R61 · R67 · R68 · R74 · R75 · R84 · R87 · R90 · R91 · R92; E18/E20/E21; T20/T22/T26/T30/T32/T34/T35.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/domain/live/workshop-quota.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/live/workshop-quota.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/live/classroom-floor.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/modules/module-contract.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/live-supervisor/src/index.ts` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/live/live-classroom.tsx` | Alterar arquivo existente na main |
| `packages/members/tests/proposta/p2-12.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** WorkshopQuotaScope = componente/unidade/modalidade/formato/período; reserva→consumo/liberação idempotentes. WorkshopFloorGrant identifica aluno, ocorrência e expiresAt; revogação real no SFU.

**Implementação e invariantes:** Unidade inclui quatro educadores, uma sala simultânea, oito encontros de até60min/mês. Presencial40:149/129/109 por unidades1–4/5–9/10+; online guided_group8:349/329/319; classroom40:1049/999/969. Blocos adicionais quatro encontros:49/129/459. Cálculo progressivo marginal nunca diminui total na fronteira. Quota não migra entre formatos ou competências, reposição conserva fonte. Agenda futura sem período financiado fica pendente, sem reservar serviço infinito após fim do plano. Classroom40 usa palco docente, câmera/mic dos alunos desligados, fila de mão e um turno de áudio por vez com expiração efetiva. Uma conexão infantil efetiva por ocorrência, atéquatro educadores. Medir preparação/espera/mídia e negar 41º; não extrapolar ensaio antigo de oito.

**Persistência, efeitos e migração:** Members: quota_periods, quota_reservations, room_leases, floor_grants e consumption_ledger. Capacidade40 e orçamento SFU/TURN/executor/R2 medidos antes de vender formato; nenhum aceite por mock ou teste de cem sessões distribuídas apenas.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP212 = {
  expireClassroomFloorGrant(): Promise<{activeStudentPublishers:number; fortyFirstAllowed:boolean; reservationsDuplicated:number}>
}

export async function assertP212(sut: ProbeP212) {
  const r = await sut.expireClassroomFloorGrant();
  expect(r.activeStudentPublishers).toBe(0);
  expect(r.fortyFirstAllowed).toBe(false);
  expect(r.reservationsDuplicated).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p2-12.test.ts` depois de registrar `assertP212` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-12 unidades, quota e capacidade institucional de quarenta`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Reservas simultâneas não excedem quota/sala.
2. Cancelamento libera uma vez.
3. Bloco extra não serve outro formato.
4. 41º aluno recusado e guided_group recusa 9º.
5. Turno expirado perde publisher ativo.
6. 40 alunos+4 educadores e quarenta inícios em dez segundos em rede representativa.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-13"></a>

### P2-13 · Converter community em portal e retirar aluno adulto

**Responsável:** Community + Auth + produto + operação. **Depende de:** `P2-02`, `P2-03`, `P2-05`, `P2-08`, `P2-09`, `P2-11`

**Cobertura:** R19 · R20 · R24 · R25 · R54 · R57 · R59 · R60 · R64 · R78 · R79 · R96; E02/E03/E07/E14/E16/E17; T03/T04/T06/T12/T19/T20/T21/T27/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/community/src/app/layout.tsx` | Alterar arquivo existente na main |
| `packages/community/src/app/instituicoes/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/equipe/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/contrato/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/member-shell/src/components/institutions/institution-shell.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/page.tsx` | Alterar arquivo existente na main |
| `docs/implantacao/fase-2/retirada-aluno-adulto.md` | Criar arquivo alvo (ausente na main) |
| `packages/community/tests/proposta/p2-13.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Community passa a portal de gestores/profissionais e depois escolas; seleção de organização é contexto servidor, não fonte de privilégio. Kids /pais continua área central dos responsáveis e não é removida.

**Implementação e invariantes:** Reaproveitar estrutura útil do aplicativo community e substituir navegação/rotas de aluno adulto por portal: equipes, turmas, planos, atribuições, biblioteca, oficinas, recados, relatórios, contratos/módulos e suporte conforme papel. No início da fase1 apenas levantar compradores adultos reais, oferta/validade/extensões, dependências e custo; número quatro e prazo30 dias são hipóteses da direção, não fatos bancários confirmados. Na fase2 cumprir acessos restantes até expirar ou registrar alternativa aceita individualmente antes de retirada antecipada. Não transferir compradores a instituição fictícia nem cortar direito unilateralmente. Encerrar vendas adultas antes de desativar; manter recibos/notas/export e URLs de orientação. Remover infraestrutura exclusiva adulta apenas após provar ausência de dependência Kids/parental/shared; responsáveis, guias para pais e ferramentas comuns permanecem.

**Persistência, efeitos e migração:** Decisão de sunset por compra e data efetiva, acordos privados e mapa de dependências. Não apagar pessoas/pagamentos para retirar interface. Se houver direito ainda válido sem acordo, manter caminho mínimo temporário até cumpri-lo; portal institucional não depende de interrompê-lo.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP213 = {
  retireAdultLearnerSurface(): Promise<{parentsAreaWorks:boolean; outstandingRightsLost:number; fakePartnerLinks:number}>
}

export async function assertP213(sut: ProbeP213) {
  const r = await sut.retireAdultLearnerSurface();
  expect(r.parentsAreaWorks).toBe(true);
  expect(r.outstandingRightsLost).toBe(0);
  expect(r.fakePartnerLinks).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/community/tests/proposta/p2-13.test.ts` depois de registrar `assertP213` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-13 converter community em portal e retirar aluno adulto`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Conta com papel responsável e professor chega às duas áreas corretas.
2. Gestor não vira aluno adulto nem staff.
3. Acesso adulto válido não é cortado sem acordo.
4. Remover rota adulta não quebra /pais/cursos.
5. Logout/selector não vaza tenant.
6. Custo removido é medido, não presumido por número de usuários.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-14"></a>

### P2-14 · Conteúdo profissional, formação, oferta e bolsas patrocinadas

**Responsável:** Pedagogia + comercial + instituições + operação. **Depende de:** `P2-07`, `P2-08`, `P2-09`, `P2-11`, `P2-12`, `P2-13`, `P1-09`

**Cobertura:** R02 · R03 · R04 · R12 · R16 · R45 · R57 · R58 · R61 · R65 · R74 · R76 · R81 · R86 · R92 · R96; E05/E12/E16/E18/E20; T08/T12/T17/T21/T22/T26/T29/T34/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/funnel/src/pages/instituicoes/index.astro` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/formacao/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/scholarships/sponsorship.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/scholarships/scholarship.service.ts` | Criar arquivo alvo (ausente na main) |
| `docs/conteudo/fase-2/matriz-editorial.json` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-2/formacao.md` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p2-14.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Institutions solicita patrocínio ao ScholarshipOwner institutional do Members; orçamento/aprovação/grant são os mesmos da bolsa SZ. Catálogo profissional publicado e habilitação de mediador têm evidência, versão e responsável.

**Implementação e invariantes:** Produzir guias profissionais e variantes dos doze briefs, especialmente Autonomia/Convivência, com repertório, apoios, teste/partida e alternativas sem promessa terapêutica. Plano combinado pode usar a Biblioteca Escolar se módulo/guia/perfil cobertos. Formação de quatro horas inclui materiais, presença, ensaio real, plano validado e canal de gestão SZ; login não comprova habilitação. Comercial explica base versus módulos, quantidades/mínimos, fontes, suporte local e privacidade, sem comissão ou prontuário. Simulador e termo mostram preços/condições aprovados. Patrocínio não dá guarda nem permissão pedagógica adicional e não se confunde com bolsa dependente de vendas.

**Persistência, efeitos e migração:** Manifesto profissional com publicações, direito de ativos, habilitações e patrocínios. Aprovação educacional não é automática por indicação/faturamento; finalidade clínica documental permanece fora da plataforma.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP214 = {
  auditProfessionalLaunchCatalog(): Promise<{missingGuides:number; untrainedActiveMediators:number; salesLinkedScholarships:number}>
}

export async function assertP214(sut: ProbeP214) {
  const r = await sut.auditProfessionalLaunchCatalog();
  expect(r.missingGuides).toBe(0);
  expect(r.untrainedActiveMediators).toBe(0);
  expect(r.salesLinkedScholarships).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p2-14.test.ts` depois de registrar `assertP214` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-14 conteúdo profissional, formação, oferta e bolsas patrocinadas`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Guia profissional completo antes de vender biblioteca.
2. Profissional realiza ensaio e recebe habilitação rastreada.
3. Bolsa patrocinada não conta família pagante.
4. Página/preço/contrato/quote coincidem.
5. Alerta de tarefa não é promessa de resultado clínico.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p2-15"></a>

### P2-15 · Homologar e implantar instituições parceiras completas

**Responsável:** QA + direção + engenharia + financeiro + coordenação. **Depende de:** `P2-04`, `P2-06`, `P2-09`, `P2-10`, `P2-12`, `P2-13`, `P2-14`

**Cobertura:** R24 · R25 · R26 · R44 · R46 · R57 · R58 · R59 · R60 · R78 · R79 · R91 · R93 · R96; E15/E16/E21; T01/T02/T03/T04/T05/T06/T07/T08/T09/T10/T11/T12/T13/T14/T15/T16/T17/T18/T19/T20/T21/T22/T23/T24/T25/T26/T27/T28/T29/T30/T31/T32/T33/T34/T35/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-2/aceite.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-2/publicacao.json` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-2/runbook.md` | Criar arquivo alvo (ausente na main) |
| `.github/workflows/ci.yml` | Alterar arquivo existente na main |
| `.github/workflows/deploy-production.yml` | Alterar arquivo existente na main |
| `.railway/services/institutions.json` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p2-15.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Gate F2 aplica G0–G7 ao público parceiro, incluindo 40 presencial/classroom, oito guided_group e CNPJ. F1 permanece operacional; escolas não são anunciadas como prontas.

**Implementação e invariantes:** Executar contratação→CNPJ→equipe→família existente/provisória→vínculo→atividade→mediação→ajuda→oficina→saída/continuidade/exportação. Provar isolamento entre duas instituições e fontes familiares, cadastro sem biblioteca, programa parceiro, expansão aceita e término anual simulado. Homologar40 tablets e40 online+4educadores, rede e custos. Implantar serviço/configurações e portal nas ondas da infraestrutura canônica; publicar conteúdos/guias e treinar gestão antes de ativar contratos. Qualificação é completa, sem venda como piloto. Registrar regressão da família e comprovação de retirada adulta ou caminho temporário de direito ainda válido.

**Persistência, efeitos e migração:** Aceite anexa relatório por cenário/ambiente, hashes de conteúdo, custo e SHA. Deploy com retorno compatível, backups e compensações testadas; sem restauração destrutiva para desfazer cobrança.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP215 = {
  exercisePartnerEndToEnd(): Promise<{rls:boolean; cnpj:boolean; assignments:boolean; support:boolean; capacity40:boolean; familyRegression:boolean}>
}

export async function assertP215(sut: ProbeP215) {
  const r = await sut.exercisePartnerEndToEnd();
  expect(Object.values(r).every(Boolean)).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p2-15.test.ts` depois de registrar `assertP215` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p2-15 homologar e implantar instituições parceiras completas`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Um perfil em duas parceiras não expõe dados entre elas.
2. Encerramento financeiro e pedagógico convergem sem apagar histórico.
3. CNPJ automático passa em homologação.
4. 40+4 realmente sustentados.
5. Família direta continua funcionando.
6. Portal não contém rotas adultas sem propósito vigente.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

## Verificação técnica executável da fase 2

**Repositório/ambiente:** rodar a partir do checkout de implementação derivado da main registrada, com `bun install --frozen-lockfile` e versões do repositório. Não usar o workspace da staging para inferir pronto. Bancos de teste são descartáveis, nunca URLs produtivas; segredos não entram em arquivos versionados ou saída de comandos.

```powershell
bun run --filter @sistemazero/core typecheck
bun run --filter @sistemazero/core test
bun run test:auth
bun run test:catalog
bun run test:payments
bun run test:funnel
bun run test:fiscal
bun run test:members
bun run --filter @sistemazero/member-shell test
bun run --filter @sistemazero/hub test
bun run --filter @sistemazero/helpdesk test
bun run --filter @sistemazero/messaging test
bun run typecheck:kids
bun run test:kids
bun run build:kids
bun run typecheck:admin
bun run build:admin
bun run build:funnel
```

Usar esta bateria no gate de fase e, por tarefa, limitar aos pacotes alterados e dependentes. Executar também `bun run --filter @sistemazero/auth check`, `bun run --filter @sistemazero/members check`, `bun run --filter @sistemazero/ui typecheck` e `bun run --filter @sistemazero/ui test`; Auth/check inclui migration-safety. Os demais pacotes afetados seguem seus scripts typecheck/check existentes. No novo Institutions, P2-01 cria scripts equivalentes antes de usá-los:

```powershell
bun run --filter @sistemazero/institutions typecheck
bun run --filter @sistemazero/institutions test
bun run typecheck:community
bun run test:community
bun run build:community
```

No diretório `packages/community-kids`, usar `bun run e2e:smoke` e `bun run e2e:lesson-layout` para fixtures locais; adicionar os E2E da fase à configuração correspondente. Esses E2E locais não substituem fluxo integrado contra serviços/DB reais nem tablets físicos. `packages/community/playwright.config.ts` também exige origem local sintética. Nunca apontar fixture/parity para cliente real.

**Banco real:** configurar explicitamente as variáveis exigidas pelas suítes, incluindo `MEMBER_COMMERCE_TEST_DATABASE_URL`, `CATALOG_SEED_TEST_DATABASE_URL`, `TEST_DATABASE_URL` e as variáveis específicas indicadas nos testes Auth/Members. Conferir ambiente por pacote; não herdar fallback silencioso de banco. Rodar migrações reais com `db:generate`/`db:migrate` dos pacotes alterados, validar diffs, journal e dry run. Na execução, selecionar migrações pela lista gerada no PR; nenhum número futuro é fixado aqui.

**Integrações externas:** homologação fiscal e de cobrança usa credenciais/ambiente explicitamente separados; suíte comum não executa spikes ou scripts de emissão/cobrança reais. Mídia precisa confirmar SFU/TURN/revogação ativa e custos. Certificado fiscal expirado ou ausência de credencial deixa gate bloqueado; build verde não homologa provedor.

**UI/acessibilidade:** estados loading/vazio/pendente/erro/recuperação, foco e navegação por teclado, leitura de labels/erros, contraste, zoom, touch e alternativa ao arraste. Coletar capturas de desktop/tablet/celular e ensaio físico dos contextos presenciais. Segurança inclui JWT ainda válido após revogação, IDOR, enumeração, arquivo/export e tenant cruzado.

**Evidência mínima:** comando, commit, ambiente, data UTC, responsável, resumo do caso, saída/artefato privado, resultado e skips. Grupo T é escopo de comportamento, não nome de um teste já existente. Só marcar R como concluído quando todas as tarefas/recortes desse requisito liberados até esta fase estiverem comprovados.

## Implantação, operação e aceite F2

1. **Fechar prontidão:** P2-15 reúne produto, engenharia, QA, financeiro, pedagogia e operação. Conferir conteúdo/publicações, preços aprovados, suporte, formação, contratos, licença/capacidade, privacidade e métricas. Exigir V01–V12, comparação visual por espaço e aceite de acabamento/UX em desktop/tablet/celular. Zero P0/P1 aberto em dinheiro, isolamento, custódia, execução, salvamento ou fluxo visual essencial. Risco material não é escondido por flag.
2. **Ensaiar a onda:** backup e recuperação, migrações idempotentes, variáveis/certificados/segredos, matriz de produtores/consumidores e plano de retorno. Para produtivo, publicar leitores compatíveis antes de writers; para live/jogo/Python ainda sem uso, substituir o modelo de forma única e remover o caminho velho, preservando dependências compartilhadas. Auth/Members coordenados conforme regra canônica.
3. **Promover código:** PR/CI aprovados e SHA main exato. Seguir `.railway/` e o workflow `deploy-production.yml`; novo serviço e mudanças de infraestrutura exigem plano explícito, sem burlar a lista de serviços/variáveis. Essa etapa só é executada quando a implantação estiver autorizada no trabalho de implementação, não por abrir este documento.
4. **Publicar conteúdo e ofertas:** usar `packages/members/scripts/publish-course.ts` com arquivo JSON de ação `preview/view/approve/cancel/resume`, versão/hash/ambiente. Publicar catálogo/termos/preços aprovados. Não considerar seed equivalente a publicação editorial. Quando jogo mudar, preparar/enviar/promover bundle no canal `estavel` pelo script `packages/arquipelago/scripts/publicar.ts`, com plano real gerado e versão existente, depois de qualificação do host/API.
5. **Verificar o ambiente publicado:** health/readiness e smoke de negócio por todos os papéis/fluxos afetados, sem mensagens externas ou compras reais não autorizadas. Conferir domínio, versão de serviço, conteúdo e bundle. Operação tem alerta e fila com responsável; medir erros/direitos/dinheiro/salvamento/mídia desde a abertura.
6. **Ativar o público:** somente após aceite integral do recorte. Implantação controlada pode ordenar ondas/organizações, mas não vender versão incompleta como produto final. Confirmar primeira utilização acompanhada sem depender de intervenção em banco.
7. **Reverter com preservação:** se gate falhar, fechar novas vendas/ativações/inícios da capacidade afetada, manter leitura/salvamento/export e obrigações pagas, revogar mídia insegura e compensar financeiramente efeitos confirmados. Voltar à imagem compatível sem DROP/downgrade destrutivo; filas reprocessam a mesma operação, sem repetir cobrança/refund/publicação.
8. **Registrar passagem:** preencher `docs/implantacao/fase-2/aceite.md` e os registros de publicação da tarefa de gate, ligar PRs/migrações/testes/conteúdo aos requisitos e nomear mantenedores. Falha em outro público provoca regressão bloqueante, não aceite isolado desta fase.

**Riscos que bloqueiam a liberação:** capacidade/credencial fiscal não homologada; saldo ou estorno incerto sem controle; falta de conteúdo anunciado; formação ausente; mídia sem revogação; tenant/perfil cruzado; salvamento sem recuperação; acesso adulto produtivo removido sem solução; preço divergente; suporte sem destino. O tratamento já está nas tarefas — não é trabalho opcional de F4.

**Entrega desta fase:** código, contratos, schemas/migrações, interfaces, conteúdo/material de formação, termos/ofertas/tabela, operação/runbooks/monitoramento, implantação e provas de saída. [Voltar ao índice e matriz](2026-11-29-implantacao-por-publico.md).
