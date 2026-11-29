# Fase 3 — Escolas completas · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Especializar o domínio institucional para escolas, com calendário, matrícula em lote, docentes, currículo e aula em quarenta tablets.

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

F3: escola contrata, importa e associa alunos, planeja o ano, realiza aula40tablets/classroom40 quando contratado, atende a origem escolar, acompanha, fatura e transfere/encerra sem duplicar a criança.

Este plano especifica trabalho futuro; o levantamento foi somente leitura na main. Presença de código não comprova deploy nem qualidade operacional. Os testes e probes abaixo são para construir/executar durante a implementação, não resultados já obtidos.

**Entrada:** gate F2 aprovado, contratos compartilhados estabilizados, evidências e runbooks da fase anterior disponíveis. Uma fase pode iniciar preparação editorial/design antes do gate anterior, mas sua liberação não antecipa dependências.

**Equipe e aceites:** Coordenação escolar, secretaria, docentes, pedagogia, portal/Kids, Auth/Institutions/Members, financeiro/fiscal, QA de aparelhos/rede e operação.

**Ordem principal:** P3-01 → P3-02 → P3-03 → P3-04/P3-05 → P3-06 → P3-07/P3-08 → P3-09.

**Trabalho paralelo:** Planejamento editorial por segmento e preparação comercial começam cedo; publicação/venda dependem de conteúdo, formação, financeiro e qualificação física prontos. Reutilizar o domínio da fase2, sem fork escolar.

**Dimensionamento:** o plano não inventa duração ou equipe disponível. Após P1-01 e verificação do delta da main, dimensionar cada tarefa por análise, código, integração, teste, conteúdo, formação, homologação externa e implantação. Dependências e caminho principal estão definidos; datas só são compromisso após capacidade nominal e riscos externos conhecidos.

## Mapa das unidades revisáveis

| Tarefa | Entrega | Dependências diretas | Dono |
|---|---|---|---|
| [P3-01](#p3-01) | Especializar o domínio comum para escola e calendário | P2-15 | Institutions + Auth + coordenação escolar |
| [P3-02](#p3-02) | Matrícula escolar em lote e aula antes do acesso doméstico | P3-01 / P2-03 / P2-05 | Institutions + Auth + secretaria escolar |
| [P3-03](#p3-03) | Turmas, professores, substituições e plano anual | P3-01 / P3-02 / P2-08 | Institutions + coordenação + portal |
| [P3-04](#p3-04) | Biblioteca Escolar, referências curriculares e relatórios | P3-03 / P2-07 / P2-08 | Pedagogia + Institutions + Members |
| [P3-05](#p3-05) | Políticas escolares, coexistência e privacidade | P3-02 / P3-03 / P3-04 / P2-09 | Auth + Institutions + Members + Hub |
| [P3-06](#p3-06) | Qualificação da aula escolar em quarenta tablets | P3-02 / P3-03 / P3-05 / P2-10 / P2-12 | QA + member-shell + ferramentas + mídia + escola |
| [P3-07](#p3-07) | Oferta escolar e ano financeiro completo | P3-01 / P3-03 / P3-06 / P2-06 | Comercial + Institutions + Fiscal + financeiro |
| [P3-08](#p3-08) | Conteúdo por segmento e formação docente completa | P3-03 / P3-04 / P3-05 / P3-06 | Pedagogia + coordenação + produção |
| [P3-09](#p3-09) | Homologar e implantar escolas sem regressão dos outros públicos | P3-07 / P3-08 / P3-05 / P3-06 | QA + direção + escola + engenharia + operação |

Âncoras do leitor HTML usam os IDs das tarefas. No Markdown, use a busca pelo ID se seu visualizador gerar slugs diferentes. Cada tarefa é um pacote de trabalho revisável; seus passos são ações de execução. Dividir internamente em commits menores quando necessário, mantendo o mesmo aceite e sem liberar fluxo pela metade.

## Contratos, HTTP e erros

Copiar schemas e tipos de `docs/familias-e-escolas/proposta-tecnica/contratos.ts` para os módulos donos em Core e testar runtime/serialização. Esse arquivo documental não é import de produção. A tabela de APIs do capítulo05 e as regras do capítulo08 são o catálogo de comandos/consultas; esta fase ativa apenas seus recortes. DTOs novos não podem trocar nomes de campos dos contratos sem atualizar proposta, consumidores e teste na mesma unidade revisável.

Erros seguem a taxonomia `ApiError` do contrato: validação de entrada, autorização, conflito de versão/estado, capacidade, elegibilidade/licença, dependência indisponível e operação em processamento. Mensagem pública não revela outro perfil/tenant. HTTP/BFF/Gateway têm testes das rotas exatas e dos headers de autoridade. Operações assíncronas retornam `OperationView`; sucesso de transporte não é conclusão financeira, editorial ou de admissão.

## Tarefas detalhadas

## Design e UX: parte obrigatória da execução

Aplicar [diretrizes visuais e V01–V12](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) em cada tarefa que afete interface, fluxo, texto ou estados. Usar o sistema visual atual de cada espaço: Kids para criança, shell dos pais para responsáveis e identidade community para portal institucional. Não aplicar uma aparência uniforme aos três nem criar identidades diferentes por módulo dentro do mesmo espaço.

P1-01 inventaria tokens, componentes e capturas de referência; P1-18 entrega os fluxos Kids/pais com revisão visual; P2-13 transforma o portal; P3-06 qualifica o tablet escolar; P4-01/P4-06 mantêm coerência na expansão. O HTML fornecido pela direção é orientação visual, com regras antigas substituídas pela proposta atual. Não copiar seu texto comercial como requisito novo.

Todo PR de UI identifica pessoa/tarefa, identidade do espaço, componentes reutilizados, estados, navegação, layouts e evidências. Gate visual exige fonte/ícone carregados, espaçamento/alinhamento, cor/contraste, hierarquia, acessibilidade, responsividade e continuidade das ferramentas. Screenshot automático não substitui revisão de acabamento/uso; build verde não aprova visual.

<a id="p3-01"></a>

### P3-01 · Especializar o domínio comum para escola e calendário

**Responsável:** Institutions + Auth + coordenação escolar. **Depende de:** `P2-15`

**Cobertura:** R21 · R22 · R24 · R26 · R41 · R43 · R44 · R52 · R78 · R95; E03/E04/E07/E11/E14; T04/T05/T06/T07/T17/T19/T27/T36.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/domain/schools/school-year.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/schools/school-setup.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/domain/contracts/institutional-contract.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/calendario/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/institutions/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p3-01.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** kind school usa contratos/equipe/turmas/vínculos/operations da fase2. schoolYearId, grade e período são dados educacionais; não nascem segundo tenant, identidade ou serviço de cobrança.

**Implementação e invariantes:** Configurar unidades, ano/etapa/turmas/calendário, responsáveis financeiros/pedagógicos e políticas de ingresso/IA. Base mantém todos os cursos da Jornada e ferramentas nas aulas, Clube/Mural local; biblioteca e organizador continuam separados. Compra familiar não reduz vaga da grade ou reserva. Calendário escolar não altera validade financeira de módulo ou concede aula ao vivo incluída. Trabalhar inicialmente 3º–9º com cobertura por segmento; ensino médio exige conteúdo/política específicos antes de ofertar. Recesso, troca de turma e virada de ano têm estados e não apagam execução.

**Persistência, efeitos e migração:** Institutions: school_years, school_terms e relação de turma/etapa. Estender schema comum; não copiar contratos, invoice engine ou programa de preço para uma pasta escola isolada.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP301 = {
  applyFamilyPlanToSchoolReservation(): Promise<{committedSeatsBefore:number; committedSeatsAfter:number; duplicateInstitutionService:boolean}>
}

export async function assertP301(sut: ProbeP301) {
  const r = await sut.applyFamilyPlanToSchoolReservation();
  expect(r.committedSeatsAfter).toBe(r.committedSeatsBefore);
  expect(r.duplicateInstitutionService).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p3-01.test.ts` depois de registrar `assertP301` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-01 especializar o domínio comum para escola e calendário`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Escola usa mesmo tenant/contrato que parceira.
2. Compra familiar não reduz grade.
3. Turma pedagógica não é unidade de cobrança de oficina.
4. Recesso não cancela acordo por inferência.
5. Ano/etapa não se inferem da data de nascimento apenas.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-02"></a>

### P3-02 · Matrícula escolar em lote e aula antes do acesso doméstico

**Responsável:** Institutions + Auth + secretaria escolar. **Depende de:** `P3-01`, `P2-03`, `P2-05`

**Cobertura:** R19 · R21 · R22 · R23 · R25 · R27 · R33 · R48 · R49 · R59 · R95; E02/E04/E13; T04/T06/T07/T18/T36.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/registrations/registration-import.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/enrollments/enrollment.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/profiles/profile-admission.service.ts` | Alterar arquivo existente na main |
| `packages/auth/src/application/affiliations/profile-affiliation.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/matriculas/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p3-02.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Importação produz registros e pendências, nunca matrícula/licença irrestrita. Autoridade escolar aplicável permite custódia provisória restrita; claim familiar usa protocolo durável da fase2 e preserva profileId.

**Implementação e invariantes:** Importar arquivo com schema/documentação, preview, limites, erros por linha e chave externa por escola/ano. Conferir capacidade contratada antes de ativar e solicitar aditivo aceito ao exceder. Gerar bilhetes/códigos de associação expiráveis/reemitíveis sem expor dados de outra criança. Recuperar operação interrompida e matrícula preexistente; homônimos exigem conciliação assistida. Aula em laboratório funciona antes de família entrar, respeitando consentimentos e restrições de social/IA/financeiro. Família com perfil já existente é vinculada ao mesmo ID. Saída/transferência guarda históricos e revoga profissionais.

**Persistência, efeitos e migração:** Reutilizar import_batches/registrations/claim_operations e chaves externas; acrescentar ano escolar e relatório de conciliação, sem nova tabela de pessoa paralela.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP302 = {
  reimportSchoolRosterAndClaim(): Promise<{profilesPerChild:number; projectPreserved:boolean; silentlyExpandedSeats:number}>
}

export async function assertP302(sut: ProbeP302) {
  const r = await sut.reimportSchoolRosterAndClaim();
  expect(r.profilesPerChild).toBe(1);
  expect(r.projectPreserved).toBe(true);
  expect(r.silentlyExpandedSeats).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p3-02.test.ts` depois de registrar `assertP302` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-02 matrícula escolar em lote e aula antes do acesso doméstico`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Arquivo reimportado não duplica aluno.
2. Homônimo não funde perfis.
3. Capacidade excedida permanece pendente sem dívida oculta.
4. Bilhete reemitido invalida o anterior.
5. Claim preserva projeto produzido no laboratório.
6. Provisório não acessa financeiro ou social doméstico.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-03"></a>

### P3-03 · Turmas, professores, substituições e plano anual

**Responsável:** Institutions + coordenação + portal. **Depende de:** `P3-01`, `P3-02`, `P2-08`

**Cobertura:** R15 · R17 · R18 · R24 · R25 · R44 · R50 · R58 · R65 · R85 · R96; E07/E14/E16; T06/T07/T09/T11/T12/T31/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/classes/class.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/assignments/assignment.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/schools/teaching-plan.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/turmas/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/planejamento/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p3-03.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** TeachingPlan referencia publicações e tarefas, não cria cursos. Designação docente com vigência por turma/disciplina/ação; destinatários de atribuição permanecem históricos após troca de turma.

**Implementação e invariantes:** Entregar planejamento por segmento com calendário, 32 sessões como referência de capacidade editorial e combinação de Jornada/revisão/apresentação; não embutir oito atividades de biblioteca na base. Coordenador escolhe plano e professor atribui curso/atividade licenciada a turma/aluno com prazo e apoios. Reatribuir professor com handoff de tarefas/recados só no recorte autorizado. Novos alunos após publicação têm política de inclusão explícita; transferidos não recebem prazos impossíveis nem perdem trabalho. Atividade comum assíncrona não exige comprar organizador de oficinas.

**Persistência, efeitos e migração:** Institutions: teaching_plans e plan_sessions referenciam publicações; classes/staff/assignments já existentes. Cada sessão com conteúdo/roteiro aprovado e alternativa acessível.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP303 = {
  assignJourneyWithoutLibraryOrOrganizer(): Promise<{assignmentPublished:boolean; workshopQuotaConsumed:number; libraryRequired:boolean}>
}

export async function assertP303(sut: ProbeP303) {
  const r = await sut.assignJourneyWithoutLibraryOrOrganizer();
  expect(r.assignmentPublished).toBe(true);
  expect(r.workshopQuotaConsumed).toBe(0);
  expect(r.libraryRequired).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p3-03.test.ts` depois de registrar `assertP303` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-03 turmas, professores, substituições e plano anual`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Escola sem biblioteca planeja todos os cursos da Jornada.
2. Professor substituto não lê clínica.
3. Nova matrícula após prazo gera decisão explícita.
4. Mudança de turma preserva tarefa/histórico.
5. Atribuir curso comum não consome quota de oficina.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-04"></a>

### P3-04 · Biblioteca Escolar, referências curriculares e relatórios

**Responsável:** Pedagogia + Institutions + Members. **Depende de:** `P3-03`, `P2-07`, `P2-08`

**Cobertura:** R02 · R03 · R04 · R08 · R10 · R11 · R12 · R14 · R15 · R17 · R18 · R51 · R81 · R85 · R86 · R96; E05/E06/E07/E14; T08/T09/T11/T12/T29/T31/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/reports/participation-report.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/domain/activity-library/activity-revision.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/bibliotecas/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/relatorios/page.tsx` | Criar arquivo alvo (ausente na main) |
| `docs/conteudo/fase-3/mapeamento-curricular.json` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/proposta/p3-04.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Tag curricular e referência BNCC são metadados versionados/editorialmente revisados, não certificado automático. Relatório consulta evidências permitidas no contexto da atribuição, com proveniência e data.

**Implementação e invariantes:** Qualificar catálogo escolar por segmento, conteúdo curricular, repertório e aparelho: tabuada construída, separação silábica por regras e experimento de gravidade são exemplos de concepção a produzir com verificação real. Variantes construir/completar/adaptar precisam de contribuição relevante; preencher cor não vira habilidade inferida. Mapa de prática mostra tentativas, ajuda, testes e partidas, sem ranking clínico. Conclusão global da Jornada não duplica em atribuições. Exportação respeita professor/coordenador/guardião e não inclui trabalho da clínica. Biblioteca completa inclui publicações futuras da vigência, sem frequência prometida.

**Persistência, efeitos e migração:** Revisões de metadados curriculares e projeções de relatório com watermark; não gravar diagnósticos ou um segundo progresso global por escola.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP304 = {
  exportSchoolReportForMultiLinkedChild(): Promise<{foreignInstitutionRows:number; diagnosticScores:number; sourceEvidencePreserved:boolean}>
}

export async function assertP304(sut: ProbeP304) {
  const r = await sut.exportSchoolReportForMultiLinkedChild();
  expect(r.foreignInstitutionRows).toBe(0);
  expect(r.diagnosticScores).toBe(0);
  expect(r.sourceEvidencePreserved).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/institutions/tests/proposta/p3-04.test.ts` depois de registrar `assertP304` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-04 biblioteca escolar, referências curriculares e relatórios`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Etiqueta curricular tem fonte e revisão.
2. Relatório escolar não inclui clínica.
3. Partida não realizada aparece pendente.
4. Mesma aula não concede XP duplicado.
5. Guia exclusivo docente não sai no relatório infantil.
6. Construção exige contribuição definida na ficha.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-05"></a>

### P3-05 · Políticas escolares, coexistência e privacidade

**Responsável:** Auth + Institutions + Members + Hub. **Depende de:** `P3-02`, `P3-03`, `P3-04`, `P2-09`

**Cobertura:** R08 · R24 · R25 · R26 · R50 · R51 · R52 · R53 · R54 · R77 · R78 · R79 · R94 · R95 · R96; E03/E07/E14/E15; T05/T06/T12/T19/T27/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/domain/policies/school-ai-policy.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/authorization/institution-authority.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/support/support-routing.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/hub/src/application/spaces/institution-space.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/learning-context/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/proposta/p3-05.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Política efetiva = interseção de contexto/etapa/idade/guardião/tempo/quota; negativa parental prevalece. Aula escolar feita em casa mantém origem e política escolar, sem inferir pelo dispositivo.

**Implementação e invariantes:** Aplicar IA desligada até5º; 6º–9º só em janela mediada autorizada, quota real e alternativa sem IA. Não tratar isso como alegação genérica sobre toda mediação. Distinguir nascimento, ano escolar e decisão de autoridade. Um perfil escola+clínica+compra familiar tem projetos, ajuda, moderação, financiadores e profissionais independentes. Mensagem da tarefa chega ao professor responsável mesmo quando principal é clínica; geral segue principal; pendência fica privada. Publicação em espaço exige seleção/consentimento, não segue principal automaticamente. Dados protegidos/denúncia conservam canal separado.

**Persistência, efeitos e migração:** Políticas e janelas com versão/expiração, decisão auditada sem prompt/conteúdo sensível nos logs. Sem cópia de dados clínicos para prontuário escolar.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP305 = {
  openSchoolTaskAtHomeWithParentalAiDenial(): Promise<{aiAllowed:boolean; saveAllowed:boolean; helpOwner:string}>
}

export async function assertP305(sut: ProbeP305) {
  const r = await sut.openSchoolTaskAtHomeWithParentalAiDenial();
  expect(r.aiAllowed).toBe(false);
  expect(r.saveAllowed).toBe(true);
  expect(r.helpOwner).toBe('school_teacher');
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p3-05.test.ts` depois de registrar `assertP305` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-05 políticas escolares, coexistência e privacidade`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Aluno 6º sem janela não usa IA.
2. Negativa parental vence autorização docente.
3. Tarefa escolar em casa mantém política.
4. Pergunta escolar não chega à clínica principal.
5. Saída escolar revoga professor, não fonte familiar.
6. Moderador escolar não recebe denúncia contra si por padrão.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-06"></a>

### P3-06 · Qualificação da aula escolar em quarenta tablets

**Responsável:** QA + member-shell + ferramentas + mídia + escola. **Depende de:** `P3-02`, `P3-03`, `P3-05`, `P2-10`, `P2-12`

**Cobertura:** R48 · R49 · R52 · R53 · R57 · R62 · R63 · R67 · R68 · R73 · R84 · R90 · R91 · R96; E13/E17/E18/E21; T10/T18/T19/T20/T21/T22/T24/T25/T30/T32/T35/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/member-shell/src/components/live/live-classroom.tsx` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/institutions/learner-switch.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/e2e/school-tablet-workshop.spec.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/db/classroom-40-performance.test.ts` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-3/qualificacao-tablets.md` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p3-06.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Reutilizar presencial40 e classroom40 da fase2; esta tarefa qualifica contexto escolar, turma/laboratório/rede. guided_group8, oficialonline8 e oficialpresencial20 continuam limites distintos.

**Implementação e invariantes:** Ensaiar40 alunos e até4 educadores, quarenta inícios em10s, autosave/executor/R2/fanout/SFU/TURN e rede escolar medida. iPad/Android físicos com teclado virtual, touch/arraste/alternativa ao arraste, retrato/paisagem, safe areas, zoom, rolagem, suspensão, reconexão e troca de aluno. Presencial tablet principal, desktop secundário e celular terciário; online/gravado desktop principal com tablet adaptado. Comparar distribuição de instrução/editor/jogo e registrar decisão por tarefa, sem impor uma coluna. Classroom sem grade40câmeras, palco único, fila e turno de áudio real revogável. Medir tempos p95/erros/custo e aceitar somente orçamento/SLO assinados em pré-ensaio; não inventar limites de hardware depois de vender.

**Persistência, efeitos e migração:** Relatório com hardware/SO/navegador/rede/versões e métricas reais. Bancos/salas/contas sintéticos isolados; janela de ensaio não usa dados de crianças reais ou produção sem autorização específica.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP306 = {
  qualifySchoolClassroomForty(): Promise<{acceptedLearners:number; educators:number; fortyFirstAllowed:boolean; lostProjects:number; crossLearnerLeaks:number}>
}

export async function assertP306(sut: ProbeP306) {
  const r = await sut.qualifySchoolClassroomForty();
  expect(r.acceptedLearners).toBe(40);
  expect(r.educators).toBe(4);
  expect(r.fortyFirstAllowed).toBe(false);
  expect(r.lostProjects).toBe(0);
  expect(r.crossLearnerLeaks).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p3-06.test.ts` depois de registrar `assertP306` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-06 qualificação da aula escolar em quarenta tablets`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. 41º aluno é negado sem deslocar os quarenta.
2. Rede cai durante autosave e trabalho retoma.
3. Turno de áudio expirado é removido no provedor.
4. Troca no tablet não vaza cache.
5. Ferramenta é utilizável com toque e teclado virtual.
6. Cem sessões distribuídas não substituem turma quarenta.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-07"></a>

### P3-07 · Oferta escolar e ano financeiro completo

**Responsável:** Comercial + Institutions + Fiscal + financeiro. **Depende de:** `P3-01`, `P3-03`, `P3-06`, `P2-06`

**Cobertura:** R29 · R33 · R41 · R42 · R43 · R44 · R46 · R47 · R57 · R61 · R74 · R75 · R76 · R80 · R88 · R89 · R90 · R92; E11/E15/E18/E20; T16/T17/T22/T26/T28/T29/T32/T33/T34.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/funnel/src/pages/escolas/index.astro` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/contrato/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/modulos/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/billing/billing-closure.service.ts` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-3/ano-financeiro.md` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/tests/proposta/p3-07.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Mesmas quotes, InstitutionalContractPolicy e módulos da fase2; school altera a regra educacional, não cria outra fórmula de dinheiro. Ofertas são aprovadas depois da qualificação do formato vendido.

**Implementação e invariantes:** Apresentar base, mínimos10/50, blocos graduados, módulos por perfil, unidade/sala/educadores/encontros e extras. Explicitar alunos licenciados, conteúdos SZ, tablet, suporte pelo professor e ausência de encontro semanal embutido. Exercitar ano com entrada tardia, recesso, troca de turma, aditivo, atraso, contestação, fim natural e saída antecipada. Plano familiar não elimina vaga escolar; módulo anual12meses=10×mensal graduado e não autorrenova. Cancelamento de adicional mensal não herda aviso30/60 da base. Nota CNPJ, crédito e ajuste conciliam cada fonte.

**Persistência, efeitos e migração:** Sem nova engine B2B. Adicionar exemplos/fixtures escolares aos contratos comuns e evidência de fechamento anual/financiamento/fiscal.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP307 = {
  quoteSchoolFlexForty(): Promise<{seatCount:number; baseCents:number; forcedAnnualReservation:boolean}>
}

export async function assertP307(sut: ProbeP307) {
  const r = await sut.quoteSchoolFlexForty();
  expect(r.seatCount).toBe(40);
  expect(r.baseCents).toBe(199600);
  expect(r.forcedAnnualReservation).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/funnel/tests/proposta/p3-07.test.ts` depois de registrar `assertP307` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-07 oferta escolar e ano financeiro completo`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Escola de40 alunos Flex não é forçada à reserva mínima50.
2. Reserva50/100/250 usa totais aceitos.
3. Fim anual não cobra13º mês.
4. Família com plano próprio mantém vaga escolar.
5. Cotação de oficina discrimina licenças compatíveis.
6. Página e simulador usam configuração única.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-08"></a>

### P3-08 · Conteúdo por segmento e formação docente completa

**Responsável:** Pedagogia + coordenação + produção. **Depende de:** `P3-03`, `P3-04`, `P3-05`, `P3-06`

**Cobertura:** R01 · R02 · R03 · R04 · R12 · R15 · R58 · R65 · R73 · R81 · R86 · R87 · R96; E05/E16; T08/T11/T24/T25/T29/T31/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/conteudo/fase-3/matriz-editorial.json` | Criar arquivo alvo (ausente na main) |
| `docs/conteudo/fase-3/mapeamento-curricular.json` | Criar arquivo alvo (ausente na main) |
| `docs/conteudo/fase-3/planejamentos.json` | Criar arquivo alvo (ausente na main) |
| `packages/members/scripts/publish-course.ts` | Alterar arquivo existente na main |
| `packages/community/src/app/instituicoes/[institutionId]/formacao/page.tsx` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p3-08.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Manifesto por segmento/ano/contrato referencia publicações completas; cada sessão fixa objetivo, tempo, pré-requisito, apoios, alternativa e fonte. Habilitação inclui ensaio aprovado, não somente vídeo assistido.

**Implementação e invariantes:** Concluir cobertura dos segmentos3º–9º que serão ofertados, Jornada publicada e bibliotecas contratadas com variantes por repertório, aparelho e acessibilidade. Revisar doze briefs e ampliar conteúdo quando necessário para cumprir o calendário; doze não são quantidade anual suficiente por definição. Planejar32sessões quando esse calendário for vendido, combinando Jornada/revisão/apresentação sem pressupor biblioteca na base. Produzir guias de professor, troca de aluno, solução, ensaio, formação4h e comunicação familiar. Professores selecionam/adaptam condução, não autoram curso. Publicar antes da venda escolar correspondente; fase4 só expande além disso.

**Persistência, efeitos e migração:** Versionar matriz/currículo/publicações e habilitações. Não publicar pacote fictício de exemplos como acervo pronto; novos materiais entram pela mesma revisão editorial.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP308 = {
  auditSoldSchoolYear(): Promise<{uncoveredSoldSessions:number; unpublishedSources:number; trainedTeachers:boolean}>
}

export async function assertP308(sut: ProbeP308) {
  const r = await sut.auditSoldSchoolYear();
  expect(r.uncoveredSoldSessions).toBe(0);
  expect(r.unpublishedSources).toBe(0);
  expect(r.trainedTeachers).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p3-08.test.ts` depois de registrar `assertP308` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-08 conteúdo por segmento e formação docente completa`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Cada sessão anual vendida tem fonte/roteiro aprovado.
2. Segmento anunciado possui cobertura.
3. Professor executa aula no tablet real.
4. Falta de módulo biblioteca tem plano alternativo da Jornada.
5. Curso de formação produz evidência de ensaio e habilitação.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p3-09"></a>

### P3-09 · Homologar e implantar escolas sem regressão dos outros públicos

**Responsável:** QA + direção + escola + engenharia + operação. **Depende de:** `P3-07`, `P3-08`, `P3-05`, `P3-06`

**Cobertura:** R19 · R24 · R25 · R26 · R54 · R57 · R58 · R59 · R60 · R78 · R79 · R91 · R93 · R96; E15/E16/E21; T01/T02/T03/T04/T05/T06/T07/T08/T09/T10/T11/T12/T13/T14/T15/T16/T17/T18/T19/T20/T21/T22/T23/T24/T25/T26/T27/T28/T29/T30/T31/T32/T33/T34/T35/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-3/aceite.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-3/publicacao.json` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-3/runbook.md` | Criar arquivo alvo (ausente na main) |
| `.github/workflows/deploy-production.yml` | Alterar arquivo existente na main |
| `tests/proposta/p3-09.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Gate F3 exige G0–G7 por público e modalidade; mantém regressão F1/F2. Escola usa portal community institucional e aluno/responsável usa Kids.

**Implementação e invariantes:** Executar contratação→secretaria→importação→capacidade→professor→aula40tablets→ajuda→família claim→relatório→nota→substituição→transferência/encerramento→exportação. Repetir com criança em clínica+escola e compra doméstica, preferências distintas e escola principal pendente. Implantar modelos/leitores/serviços/portal/Kids, conteúdo e credenciais em ondas canônicas. Fazer smoke publicado, restauração e suspensão segura de novas vendas sem perder aula/projeto. Aceite escolar inclui coordenação, professor, secretaria, financeiro, responsáveis e operação; não é piloto ou checklist de tela apenas.

**Persistência, efeitos e migração:** Aceites com SHA, publicações, migrações, hardware/rede, custo e responsáveis. Reversão não remove registros/pagamentos; preservar janela de leitor compatível para dados produtivos.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP309 = {
  exerciseSchoolAndClinicSameProfile(): Promise<{profileCount:number; schoolPrivate:boolean; clinicPrivate:boolean; familyWorks:boolean; classroom40:boolean}>
}

export async function assertP309(sut: ProbeP309) {
  const r = await sut.exerciseSchoolAndClinicSameProfile();
  expect(r.profileCount).toBe(1);
  expect(r.schoolPrivate).toBe(true);
  expect(r.clinicPrivate).toBe(true);
  expect(r.familyWorks).toBe(true);
  expect(r.classroom40).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p3-09.test.ts` depois de registrar `assertP309` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p3-09 homologar e implantar escolas sem regressão dos outros públicos`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Turma completa funciona no ambiente publicado.
2. Perfis e projetos preservados nos três contextos.
3. Instituição parceira e família direta não regridem.
4. Oferta/capacidade/custo batem com contrato.
5. Coordenador resolve rotina sem insert manual.
6. Exportação/saída/revogação comprovadas.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

## Verificação técnica executável da fase 3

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

## Implantação, operação e aceite F3

1. **Fechar prontidão:** P3-09 reúne produto, engenharia, QA, financeiro, pedagogia e operação. Conferir conteúdo/publicações, preços aprovados, suporte, formação, contratos, licença/capacidade, privacidade e métricas. Exigir V01–V12, comparação visual por espaço e aceite de acabamento/UX em desktop/tablet/celular. Zero P0/P1 aberto em dinheiro, isolamento, custódia, execução, salvamento ou fluxo visual essencial. Risco material não é escondido por flag.
2. **Ensaiar a onda:** backup e recuperação, migrações idempotentes, variáveis/certificados/segredos, matriz de produtores/consumidores e plano de retorno. Para produtivo, publicar leitores compatíveis antes de writers; para live/jogo/Python ainda sem uso, substituir o modelo de forma única e remover o caminho velho, preservando dependências compartilhadas. Auth/Members coordenados conforme regra canônica.
3. **Promover código:** PR/CI aprovados e SHA main exato. Seguir `.railway/` e o workflow `deploy-production.yml`; novo serviço e mudanças de infraestrutura exigem plano explícito, sem burlar a lista de serviços/variáveis. Essa etapa só é executada quando a implantação estiver autorizada no trabalho de implementação, não por abrir este documento.
4. **Publicar conteúdo e ofertas:** usar `packages/members/scripts/publish-course.ts` com arquivo JSON de ação `preview/view/approve/cancel/resume`, versão/hash/ambiente. Publicar catálogo/termos/preços aprovados. Não considerar seed equivalente a publicação editorial. Quando jogo mudar, preparar/enviar/promover bundle no canal `estavel` pelo script `packages/arquipelago/scripts/publicar.ts`, com plano real gerado e versão existente, depois de qualificação do host/API.
5. **Verificar o ambiente publicado:** health/readiness e smoke de negócio por todos os papéis/fluxos afetados, sem mensagens externas ou compras reais não autorizadas. Conferir domínio, versão de serviço, conteúdo e bundle. Operação tem alerta e fila com responsável; medir erros/direitos/dinheiro/salvamento/mídia desde a abertura.
6. **Ativar o público:** somente após aceite integral do recorte. Implantação controlada pode ordenar ondas/organizações, mas não vender versão incompleta como produto final. Confirmar primeira utilização acompanhada sem depender de intervenção em banco.
7. **Reverter com preservação:** se gate falhar, fechar novas vendas/ativações/inícios da capacidade afetada, manter leitura/salvamento/export e obrigações pagas, revogar mídia insegura e compensar financeiramente efeitos confirmados. Voltar à imagem compatível sem DROP/downgrade destrutivo; filas reprocessam a mesma operação, sem repetir cobrança/refund/publicação.
8. **Registrar passagem:** preencher `docs/implantacao/fase-3/aceite.md` e os registros de publicação da tarefa de gate, ligar PRs/migrações/testes/conteúdo aos requisitos e nomear mantenedores. Falha em outro público provoca regressão bloqueante, não aceite isolado desta fase.

**Riscos que bloqueiam a liberação:** capacidade/credencial fiscal não homologada; saldo ou estorno incerto sem controle; falta de conteúdo anunciado; formação ausente; mídia sem revogação; tenant/perfil cruzado; salvamento sem recuperação; acesso adulto produtivo removido sem solução; preço divergente; suporte sem destino. O tratamento já está nas tarefas — não é trabalho opcional de F4.

**Entrega desta fase:** código, contratos, schemas/migrações, interfaces, conteúdo/material de formação, termos/ofertas/tabela, operação/runbooks/monitoramento, implantação e provas de saída. [Voltar ao índice e matriz](2026-11-29-implantacao-por-publico.md).
