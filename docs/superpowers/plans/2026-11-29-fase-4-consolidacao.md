# Fase 4 — Consolidação, adoção e expansão · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ampliar adoção, conteúdo, unidades e sustentabilidade, consolidando a operação dos três públicos já completos.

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

F4: escala, conteúdo adicional, custos reais, ciclo anual, recuperação e manutenção têm evidência e dono. Todos os requisitos da proposta e os três públicos mantêm cobertura operacional.

Este plano especifica trabalho futuro; o levantamento foi somente leitura na main. Presença de código não comprova deploy nem qualidade operacional. Os testes e probes abaixo são para construir/executar durante a implementação, não resultados já obtidos.

**Entrada:** gate F3 aprovado, contratos compartilhados estabilizados, evidências e runbooks da fase anterior disponíveis. Uma fase pode iniciar preparação editorial/design antes do gate anterior, mas sua liberação não antecipa dependências.

**Equipe e aceites:** Operação/sucesso do cliente, coordenação editorial, financeiro, produto, plataforma/segurança/QA e donos dos domínios; direção aceita limites econômicos e expansão.

**Ordem principal:** P4-01 → P4-02/P4-03/P4-04 → P4-05 → P4-06 → P4-07.

**Trabalho paralelo:** Expansão editorial e econômica pode ser paralela à qualificação de escala. Falha essencial encontrada em público já liberado é corrigida no seu gate, não acumulada como conclusão tardia.

**Dimensionamento:** o plano não inventa duração ou equipe disponível. Após P1-01 e verificação do delta da main, dimensionar cada tarefa por análise, código, integração, teste, conteúdo, formação, homologação externa e implantação. Dependências e caminho principal estão definidos; datas só são compromisso após capacidade nominal e riscos externos conhecidos.

## Mapa das unidades revisáveis

| Tarefa | Entrega | Dependências diretas | Dono |
|---|---|---|---|
| [P4-01](#p4-01) | Consolidar adoção, formação e operação dos três públicos | P3-09 | Operação + sucesso do cliente + direção |
| [P4-02](#p4-02) | Expandir Jornada e acervos com o mesmo padrão editorial | P4-01 / P1-10 / P3-08 | Pedagogia + autoria + revisão + produção |
| [P4-03](#p4-03) | Custos medidos, preços e reconciliação contínua | P4-01 / P2-06 / P3-07 | Financeiro + produto + operação + engenharia |
| [P4-04](#p4-04) | Capacidade, resiliência, privacidade e recuperação em escala | P4-01 / P3-06 / P1-20 | Plataforma + segurança + QA + operação |
| [P4-05](#p4-05) | Ano seguinte, renovações e saída sem dependência | P4-01 / P4-03 / P3-09 | Institutions + Payments + Auth + operação |
| [P4-06](#p4-06) | Retirar transições esgotadas e consolidar arquitetura | P4-04 / P4-05 | Liderança técnica + donos dos domínios |
| [P4-07](#p4-07) | Aceite final, documentação reproduzível e passagem para operação | P4-02 / P4-03 / P4-04 / P4-05 / P4-06 | Direção + produto + engenharia + financeiro + pedagogia + operação |

Âncoras do leitor HTML usam os IDs das tarefas. No Markdown, use a busca pelo ID se seu visualizador gerar slugs diferentes. Cada tarefa é um pacote de trabalho revisável; seus passos são ações de execução. Dividir internamente em commits menores quando necessário, mantendo o mesmo aceite e sem liberar fluxo pela metade.

## Contratos, HTTP e erros

Copiar schemas e tipos de `docs/familias-e-escolas/proposta-tecnica/contratos.ts` para os módulos donos em Core e testar runtime/serialização. Esse arquivo documental não é import de produção. A tabela de APIs do capítulo05 e as regras do capítulo08 são o catálogo de comandos/consultas; esta fase ativa apenas seus recortes. DTOs novos não podem trocar nomes de campos dos contratos sem atualizar proposta, consumidores e teste na mesma unidade revisável.

Erros seguem a taxonomia `ApiError` do contrato: validação de entrada, autorização, conflito de versão/estado, capacidade, elegibilidade/licença, dependência indisponível e operação em processamento. Mensagem pública não revela outro perfil/tenant. HTTP/BFF/Gateway têm testes das rotas exatas e dos headers de autoridade. Operações assíncronas retornam `OperationView`; sucesso de transporte não é conclusão financeira, editorial ou de admissão.

## Tarefas detalhadas

## Design e UX: parte obrigatória da execução

Aplicar [diretrizes visuais e V01–V12](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) em cada tarefa que afete interface, fluxo, texto ou estados. Usar o sistema visual atual de cada espaço: Kids para criança, shell dos pais para responsáveis e identidade community para portal institucional. Não aplicar uma aparência uniforme aos três nem criar identidades diferentes por módulo dentro do mesmo espaço.

P1-01 inventaria tokens, componentes e capturas de referência; P1-18 entrega os fluxos Kids/pais com revisão visual; P2-13 transforma o portal; P3-06 qualifica o tablet escolar; P4-01/P4-06 mantêm coerência na expansão. O HTML fornecido pela direção é orientação visual, com regras antigas substituídas pela proposta atual. Não copiar seu texto comercial como requisito novo.

Todo PR de UI identifica pessoa/tarefa, identidade do espaço, componentes reutilizados, estados, navegação, layouts e evidências. Gate visual exige fonte/ícone carregados, espaçamento/alinhamento, cor/contraste, hierarquia, acessibilidade, responsividade e continuidade das ferramentas. Screenshot automático não substitui revisão de acabamento/uso; build verde não aprova visual.

<a id="p4-01"></a>

### P4-01 · Consolidar adoção, formação e operação dos três públicos

**Responsável:** Operação + sucesso do cliente + direção. **Depende de:** `P3-09`

**Cobertura:** R24 · R50 · R51 · R57 · R58 · R60 · R64 · R79 · R96; E14/E15/E16; T12/T20/T21/T27/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-4/plano-de-adocao.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-4/matriz-operacional.md` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/instituicoes/[institutionId]/formacao/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/ajuda/page.tsx` | Alterar arquivo existente na main |
| `tests/proposta/p4-01.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Operação mede ativação por público, treinamento por papel e fila por owner/origem. Cada conta tem responsável operacional; contratos não são alterados por indicador de adoção.

**Implementação e invariantes:** Expandir implantação para novas organizações/famílias com checklist de admissão, perfil, direitos, calendário, equipamento e formação já prontos. Consolidar guias de rotina para famílias, gestores, professores, profissionais e moderadores, considerando o responsável também professor em outra organização. Reforçar treinamento e gestão de substituições, canais e triagem; atendimento SZ continua restrito ao modelo de vínculo e canais protegidos. Conteúdo/primeiro deploy e capacidade prometidos já foram entregues em F1–F3. Pendência indispensável de fase anterior volta ao gate correspondente e impede sua escala; não vira justificativa para serviço vendido incompleto.

**Persistência, efeitos e migração:** Registros operacionais mínimos, métricas agregadas e habilitação versionada. Não exportar conversas infantis para planilha comercial de adoção.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP401 = {
  onboardNextOrganization(): Promise<{manualDatabaseWrites:number; trainingCompleted:boolean; supportOwnerAssigned:boolean}>
}

export async function assertP401(sut: ProbeP401) {
  const r = await sut.onboardNextOrganization();
  expect(r.manualDatabaseWrites).toBe(0);
  expect(r.trainingCompleted).toBe(true);
  expect(r.supportOwnerAssigned).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-01.test.ts` depois de registrar `assertP401` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-01 consolidar adoção, formação e operação dos três públicos`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Nova organização conclui onboarding sem insert manual.
2. Profissional sabe distinguir suporte local/escalonamento.
3. Responsável encontra ajuda e cancelamento.
4. Mudança de equipe tem handoff e revogação.
5. Implantação identifica responsável e evidência por capacidade.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p4-02"></a>

### P4-02 · Expandir Jornada e acervos com o mesmo padrão editorial

**Responsável:** Pedagogia + autoria + revisão + produção. **Depende de:** `P4-01`, `P1-10`, `P3-08`

**Cobertura:** R01 · R02 · R03 · R04 · R05 · R10 · R12 · R58 · R65 · R73 · R81 · R86 · R87 · R96; E05/E06/E16; T08/T09/T10/T11/T24/T25/T29/T31/T32/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/conteudo/fase-4/plano-editorial.json` | Criar arquivo alvo (ausente na main) |
| `packages/admin/src/app/activity-libraries/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/course-publication/activity-publication.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/scripts/publish-course.ts` | Alterar arquivo existente na main |
| `tests/proposta/p4-02.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Novas publicações entram no catálogo abrangido de licenças vigentes; tentativa iniciada continua fixada. Nova etapa/segmento precisa de política e cobertura editorial próprias.

**Implementação e invariantes:** Planejar novas atividades e cursos por demanda documentada, repertório, segmento, objetivo, aparelho e custo de produção/manutenção. Usar construir/completar/adaptar com autoria relevante e jogar de verdade; não transformar biblioteca em coleção fixa por semestre. Cada lançamento passa ficha, solução, ativos, guia doméstico/profissional conforme audiência, variante acessível, revisão e ensaio. Publicar adições ao catálogo contratado durante vigência sem nova venda obrigatória. Retirada insegura bloqueia novos inícios e oferece sucessora/continuidade segura sem reescrever histórico. Novos segmentos não são vendidos antes de qualificação; não prometer frequência sem capacidade comprovada.

**Persistência, efeitos e migração:** Usar catálogo e revisões existentes, sem segunda biblioteca de expansão. Manifesto editorial relaciona custo, qualidade, audiência e publicações.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP402 = {
  publishAdditionDuringLicense(): Promise<{newActivityAvailable:boolean; oldAttemptRevisionChanged:boolean; extraChargeRequired:boolean}>
}

export async function assertP402(sut: ProbeP402) {
  const r = await sut.publishAdditionDuringLicense();
  expect(r.newActivityAvailable).toBe(true);
  expect(r.oldAttemptRevisionChanged).toBe(false);
  expect(r.extraChargeRequired).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-02.test.ts` depois de registrar `assertP402` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-02 expandir jornada e acervos com o mesmo padrão editorial`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Licença vigente recebe nova atividade elegível.
2. Tentativa antiga mantém revisão.
3. Retirada preserva histórico/exportação.
4. Nova faixa/segmento não aparece antes de cobertura.
5. Atividade sem guia/salvamento/partida não publica.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p4-03"></a>

### P4-03 · Custos medidos, preços e reconciliação contínua

**Responsável:** Financeiro + produto + operação + engenharia. **Depende de:** `P4-01`, `P2-06`, `P3-07`

**Cobertura:** R40 · R42 · R46 · R47 · R57 · R74 · R75 · R76 · R82 · R88 · R89 · R90 · R92; E10/E11/E15/E18/E20; T15/T16/T17/T20/T26/T28/T32/T33/T34.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/catalog/src/domain/pricing/pricing-table.ts` | Criar arquivo alvo (ausente na main) |
| `packages/payments/src/domain/ledger/funding-ledger.ts` | Criar arquivo alvo (ausente na main) |
| `packages/fiscal/src/application/reconcile-funding/reconcile-funding.service.ts` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-4/custos-conciliacao.md` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p4-03.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Comparar provedor financeiro × ledger × direitos/capacidades × fiscal pela mesma origem/componente. PricingQuoteSnapshot aceito permanece imutável; mudança de tabela só afeta novas aceitações.

**Implementação e invariantes:** Substituir hipóteses por custo observado de SFU/TURN, executor, armazenamento, suporte, conteúdo, tributos/taxas e docentes. Mensurar contribuição por família/perfil/unidade/formato sem usar média que esconda classroom40 ou quatro educadores. Alertar pagamento sem direito, direito sem fonte elegível, fiscal pendente, saldo excedido e refund desconhecido. Simular blocos progressivos e limites antes de publicar revisão; renovar condições com comunicação e aceite aplicáveis, sem reprecificar compras antigas. Conciliação inclui 100%crédito, Pix tardio, bolsa sem receita e estorno parcial. Esta revisão contínua não adia o controle econômico mínimo dos lançamentos anteriores.

**Persistência, efeitos e migração:** Projeções reconciliáveis e relatórios agregados; nenhuma correção direta de saldo. Ajuste exige operação/razão/auditoria e, quando cabível, reconciliação fiscal.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP403 = {
  reconcileFourLedgers(): Promise<{unexplainedMoneyCents:number; unexplainedGrants:number; duplicateFiscalObligations:number}>
}

export async function assertP403(sut: ProbeP403) {
  const r = await sut.reconcileFourLedgers();
  expect(r.unexplainedMoneyCents).toBe(0);
  expect(r.unexplainedGrants).toBe(0);
  expect(r.duplicateFiscalObligations).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-03.test.ts` depois de registrar `assertP403` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-03 custos medidos, preços e reconciliação contínua`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Todos os quatro livros conciliam por origem.
2. Mudança de tabela não altera contrato ativo.
3. Volume conta família uma vez.
4. Quota não duplica consumo na reconciliação.
5. Custo classroom inclui atéquatro educadores.
6. Saldo/estorno incerto não desaparece no fechamento.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p4-04"></a>

### P4-04 · Capacidade, resiliência, privacidade e recuperação em escala

**Responsável:** Plataforma + segurança + QA + operação. **Depende de:** `P4-01`, `P3-06`, `P1-20`

**Cobertura:** R25 · R26 · R35 · R48 · R49 · R52 · R53 · R54 · R55 · R56 · R57 · R60 · R84 · R91 · R95 · R96; E13/E14/E15/E21; T05/T06/T10/T18/T19/T20/T25/T27/T30/T35/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-4/slo-capacidade.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-4/restauracao.md` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/db/classroom-40-performance.test.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/tests/db/tenant-isolation.test.ts` | Criar arquivo alvo (ausente na main) |
| `.github/workflows/ci.yml` | Alterar arquivo existente na main |
| `tests/proposta/p4-04.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** SLO/orçamento definidos e assinados antes de ampliar volume; turma40 mantém limite contratado e isolamento. Expansão de unidades não multiplica permissões por ausência de filtro.

**Implementação e invariantes:** Ampliar número simultâneo de turmas/unidades e importações mantendo limites por sala, educador, participante, quota e período. Medir p95/erro, filas, fanout, cache e custo por perfil realista. Exercitar indisponibilidade de Auth/Payments/Members/Institutions/object storage/executor/SFU e recuperação de worker. Restaurar backup com tombstones, retenção legal por categoria e proteção de dados infantis/consentimentos. Testar expiração de turno e credencial em conexão aberta e mudança de rede/tablet suspenso. Usar perfil medido antes de otimizar; não reescrever plataforma ou introduzir infraestrutura sem evidência de gargalo.

**Persistência, efeitos e migração:** Ensaios em ambiente isolado com migrações reais e armazenamento privado. Não usar endpoints reais de cobrança/criança como gerador de carga.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP404 = {
  recoverWithRevocationsAndTombstones(): Promise<{revokedAccessRestored:boolean; deletedDataRestored:boolean; committedProjectsLost:number}>
}

export async function assertP404(sut: ProbeP404) {
  const r = await sut.recoverWithRevocationsAndTombstones();
  expect(r.revokedAccessRestored).toBe(false);
  expect(r.deletedDataRestored).toBe(false);
  expect(r.committedProjectsLost).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-04.test.ts` depois de registrar `assertP404` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-04 capacidade, resiliência, privacidade e recuperação em escala`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Perda de um serviço falha fechada sem perder salvamento válido.
2. Backup não ressuscita exclusão.
3. Expansão simultânea preserva RLS.
4. Mídia revogada não fica ativa.
5. Carga adicional não excede limite aceito de sala.
6. Relatório informa hardware/rede e percentis.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p4-05"></a>

### P4-05 · Ano seguinte, renovações e saída sem dependência

**Responsável:** Institutions + Payments + Auth + operação. **Depende de:** `P4-01`, `P4-03`, `P3-09`

**Cobertura:** R19 · R22 · R23 · R24 · R25 · R30 · R35 · R38 · R41 · R42 · R43 · R44 · R54 · R58 · R78 · R79 · R88; E04/E07/E08/E09/E11/E15/E16; T02/T04/T06/T07/T14/T15/T17/T19/T27/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/institutions/src/application/schools/school-year-rollover.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/institutions/src/application/contracts/contract.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/payments/src/domain/family-agreement/family-agreement.ts` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-4/ciclo-anual.md` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p4-05.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Nova turma/ano não altera profileId ou executionId histórico; renovação de contrato é nova aceitação versionada. Fechamento do período não estende permissão profissional.

**Implementação e invariantes:** Automatizar passagem de ano/turma, arquivamento de atribuições, convites/substituições e renovação com proposta60dias antes do aniversário. Ensaiar próximo período com alunos que entram/saem e principal que perde validade; ajuda pendente continua privada. Antecipados e módulos anuais não autorrenovam, lembretes explicam datas. Transferência/saída preserva fontes independentes, continuidade30/90 e exportações por categoria, sem oferecer nova mediação profissional por simples grace. Duplicidade assistida não soma XP/certificados. Condições de saída já funcionavam antes; aqui se cobre repetição operacional em escala.

**Persistência, efeitos e migração:** Novos registros de ano/contrato apontam identidade estável; históricos são append-only e acesso passa por autorização atual. Retenção financeira não mantém leitura pedagógica.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP405 = {
  rollSchoolYearWithoutRenewalAcceptance(): Promise<{profilePreserved:boolean; autoRenewed:boolean; formerTeacherCanRead:boolean}>
}

export async function assertP405(sut: ProbeP405) {
  const r = await sut.rollSchoolYearWithoutRenewalAcceptance();
  expect(r.profilePreserved).toBe(true);
  expect(r.autoRenewed).toBe(false);
  expect(r.formerTeacherCanRead).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-05.test.ts` depois de registrar `assertP405` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-05 ano seguinte, renovações e saída sem dependência`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Ano novo preserva perfil e histórico.
2. Reserva não renova sem aceite.
3. Antecipado termina sem cobrança automática.
4. Professor anterior perde leitura.
5. Principal encerrada gera pendência privada.
6. Término natural reconcilia valor anual sem13ªmensalidade.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p4-06"></a>

### P4-06 · Retirar transições esgotadas e consolidar arquitetura

**Responsável:** Liderança técnica + donos dos domínios. **Depende de:** `P4-04`, `P4-05`

**Cobertura:** R01 · R19 · R54 · R55 · R56 · R57 · R59 · R60 · R65 · R77 · R93 · R96; E00/E01/E02/E08/E15/E16; T01/T04/T10/T13/T19/T20/T27/T31/T34/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-4/retirada-legado.md` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/src/server/purchased-offer-snapshot.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/access-rights/access-decision.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community/src/app/layout.tsx` | Alterar arquivo existente na main |
| `.railway/variables.ts` | Alterar arquivo existente na main |
| `tests/proposta/p4-06.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Adaptadores de contratos familiares antigos só saem quando tráfego/dados/direitos e replays estiverem cobertos. Modelos sem uso de live/jogo/Python já foram substituídos nas fases correspondentes, não devem esperar esta tarefa.

**Implementação e invariantes:** Revisar flags com dono/validade, adaptadores, rotas, jobs, variáveis, imagens e documentos de transição. Remover recurso morto somente após evidência de ausência de dependência e teste dos fluxos restantes. Não apagar parser necessário a auditoria/replay de compra V1 ainda legítima; pode migrar a biblioteca arquivística sem runtime duplicado. Confirmar retirada do aluno adulto, preservando recibos e área dos responsáveis Kids, cursos/ajuda para responsáveis e portal institucional. Consolidar autoridade única de agenda, bolsa, finanças, identidade e conteúdo. Evitar dois writers simultâneos de grant e nenhum bypass manual sobrevivente.

**Persistência, efeitos e migração:** Migrações de restrição/remoção só depois de leitores compatíveis e backfill provado; destruição de dados pessoais segue política própria, não limpeza de código.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP406 = {
  auditLegacyRemoval(): Promise<{parentAreaBroken:boolean; activeDuplicateGrantWriters:number; unownedExpiredFlags:number}>
}

export async function assertP406(sut: ProbeP406) {
  const r = await sut.auditLegacyRemoval();
  expect(r.parentAreaBroken).toBe(false);
  expect(r.activeDuplicateGrantWriters).toBe(0);
  expect(r.unownedExpiredFlags).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-06.test.ts` depois de registrar `assertP406` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-06 retirar transições esgotadas e consolidar arquitetura`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Tráfego legado zero medido e fontes antigas mapeadas.
2. Replay financeiro ainda auditável.
3. Kids /pais permanece íntegro.
4. Portal escola/parceira preserva permissões.
5. Flags expiradas não permanecem sem dono.
6. Não há segunda agenda/ORM/motor pedagógico.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p4-07"></a>

### P4-07 · Aceite final, documentação reproduzível e passagem para operação

**Responsável:** Direção + produto + engenharia + financeiro + pedagogia + operação. **Depende de:** `P4-02`, `P4-03`, `P4-04`, `P4-05`, `P4-06`

**Cobertura:** R04 · R46 · R54 · R57 · R58 · R59 · R60 · R74 · R76 · R91 · R92 · R93 · R96; E15/E16/E20/E21; T01/T02/T03/T04/T05/T06/T07/T08/T09/T10/T11/T12/T13/T14/T15/T16/T17/T18/T19/T20/T21/T22/T23/T24/T25/T26/T27/T28/T29/T30/T31/T32/T33/T34/T35/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-4/aceite-final.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-4/registro-de-entrega.json` | Criar arquivo alvo (ausente na main) |
| `docs/familias-e-escolas/planos-implementacao/verificar.py` | Referência documental da proposta; fora da main analisada |
| `docs/familias-e-escolas/revisao-integrada/verificar.py` | Referência documental da proposta; fora da main analisada |
| `tests/proposta/p4-07.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Matriz R01–R96 liga requisito→tarefa→PR→teste→migração→conteúdo→ambiente→responsável. Evidência documental não é teste de aplicação; teste skip não é integração aprovada.

**Implementação e invariantes:** Reconciliar proposta comercial, técnica e produto implantado; conferir todas as entregasE00–E21 e gruposT01–T37, inclusive regressões entre fases. Aceitar cobertura curricular, formação, capacidade/mídia/tablet, suporte, canais protegidos, cobrança/fiscal/saída e direitos históricos. Produzir documentos/HTML/PDF/pacotes com hashes e registro único; publicar guias operacionais internos/públicos adequados a cada papel. Registrar custos e SLAs efetivamente aprovados, donos de manutenção e calendário de exercícios/atualização de conteúdo. Encerrar trabalho de projeto somente com requisitos completos, sem confundir a fase com primeira liberação de públicos já entregues.

**Persistência, efeitos e migração:** Registro final versionado; evidências de produção restritas e anonimizadas quando anexadas a material compartilhável. Não declarar concluído apenas por documentação ou build verde.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP407 = {
  auditFinalEvidence(): Promise<{requirementsWithEvidence:number; acceptanceGroupsCovered:number; criticalOpenIssues:number; packageHashesMatch:boolean}>
}

export async function assertP407(sut: ProbeP407) {
  const r = await sut.auditFinalEvidence();
  expect(r.requirementsWithEvidence).toBe(96);
  expect(r.acceptanceGroupsCovered).toBe(37);
  expect(r.criticalOpenIssues).toBe(0);
  expect(r.packageHashesMatch).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p4-07.test.ts` depois de registrar `assertP407` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `chore: p4-07 aceite final, documentação reproduzível e passagem para operação`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Todos os requisitos têm evidência de execução e dono.
2. Documentos e pacote têm mesma revisão/hash.
3. Nenhum P0/P1 de segurança/dinheiro/isolamento aberto.
4. Operação executa runbooks sem autor do projeto.
5. Preços públicos e contratos aceitos coincidem.
6. Capacidade40 tem qualificação física real.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

## Verificação técnica executável da fase 4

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

## Implantação, operação e aceite F4

1. **Fechar prontidão:** P4-07 reúne produto, engenharia, QA, financeiro, pedagogia e operação. Conferir conteúdo/publicações, preços aprovados, suporte, formação, contratos, licença/capacidade, privacidade e métricas. Exigir V01–V12, comparação visual por espaço e aceite de acabamento/UX em desktop/tablet/celular. Zero P0/P1 aberto em dinheiro, isolamento, custódia, execução, salvamento ou fluxo visual essencial. Risco material não é escondido por flag.
2. **Ensaiar a onda:** backup e recuperação, migrações idempotentes, variáveis/certificados/segredos, matriz de produtores/consumidores e plano de retorno. Para produtivo, publicar leitores compatíveis antes de writers; para live/jogo/Python ainda sem uso, substituir o modelo de forma única e remover o caminho velho, preservando dependências compartilhadas. Auth/Members coordenados conforme regra canônica.
3. **Promover código:** PR/CI aprovados e SHA main exato. Seguir `.railway/` e o workflow `deploy-production.yml`; novo serviço e mudanças de infraestrutura exigem plano explícito, sem burlar a lista de serviços/variáveis. Essa etapa só é executada quando a implantação estiver autorizada no trabalho de implementação, não por abrir este documento.
4. **Publicar conteúdo e ofertas:** usar `packages/members/scripts/publish-course.ts` com arquivo JSON de ação `preview/view/approve/cancel/resume`, versão/hash/ambiente. Publicar catálogo/termos/preços aprovados. Não considerar seed equivalente a publicação editorial. Quando jogo mudar, preparar/enviar/promover bundle no canal `estavel` pelo script `packages/arquipelago/scripts/publicar.ts`, com plano real gerado e versão existente, depois de qualificação do host/API.
5. **Verificar o ambiente publicado:** health/readiness e smoke de negócio por todos os papéis/fluxos afetados, sem mensagens externas ou compras reais não autorizadas. Conferir domínio, versão de serviço, conteúdo e bundle. Operação tem alerta e fila com responsável; medir erros/direitos/dinheiro/salvamento/mídia desde a abertura.
6. **Ativar o público:** somente após aceite integral do recorte. Implantação controlada pode ordenar ondas/organizações, mas não vender versão incompleta como produto final. Confirmar primeira utilização acompanhada sem depender de intervenção em banco.
7. **Reverter com preservação:** se gate falhar, fechar novas vendas/ativações/inícios da capacidade afetada, manter leitura/salvamento/export e obrigações pagas, revogar mídia insegura e compensar financeiramente efeitos confirmados. Voltar à imagem compatível sem DROP/downgrade destrutivo; filas reprocessam a mesma operação, sem repetir cobrança/refund/publicação.
8. **Registrar passagem:** preencher `docs/implantacao/fase-4/aceite-final.md` e os registros de publicação da tarefa de gate, ligar PRs/migrações/testes/conteúdo aos requisitos e nomear mantenedores. Falha em outro público provoca regressão bloqueante, não aceite isolado desta fase.

**Riscos que bloqueiam a liberação:** capacidade/credencial fiscal não homologada; saldo ou estorno incerto sem controle; falta de conteúdo anunciado; formação ausente; mídia sem revogação; tenant/perfil cruzado; salvamento sem recuperação; acesso adulto produtivo removido sem solução; preço divergente; suporte sem destino. O tratamento já está nas tarefas — não é trabalho opcional de F4.

**Entrega desta fase:** código, contratos, schemas/migrações, interfaces, conteúdo/material de formação, termos/ofertas/tabela, operação/runbooks/monitoramento, implantação e provas de saída. [Voltar ao índice e matriz](2026-11-29-implantacao-por-publico.md).
