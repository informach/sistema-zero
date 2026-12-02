# Fase 1 — Famílias independentes completas · Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Liberar a assinatura familiar e os avulsos completos, bolsas SZ, responsáveis, bibliotecas e oficinas oficiais, sem depender de instituições.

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
- Catálogo de bibliotecas ampliável pelo Admin; Escolar e Autonomia e Convivência são exemplos: catálogo contratado atual + adições na vigência, sem limite seis e sem frequência futura garantida. Autoria/publicação de curso e atividade só Sistema Zero.
- Avatar/quarto são nativos, sem SKU. Base institucional: Jornada completa publicada, ferramentas nas aulas e Mural/Clube local. Demais módulos independentes; pacote organizador exige alunos e fonte compatíveis. Ingresso oficial inclui somente uso local dos encontros comprados.
- Presencial: tablet principal, layout adaptativo conforme tarefa, sem mídia; desktop secundário/celular terciário. Gravado/online: desktop principal e tablet adaptado. Qualificar iPad/Android físicos; emulação não substitui ensaio.
- Capacidade: institucional presencial40/classroom40, guided_group8; oficial online8 e presencial20. Até4 educadores/unidade, 1 sala simultânea, 8 encontros de até60min/mês; extra por formato. Classroom usa palco docente, fila e um áudio por vez, não40câmeras.
- Sem diagnóstico, prontuário, garantia de aquisição humana ou pontuação clínica. Evidência distingue declaração/check/partida/ajuda; biblioteca não concede XP/posto. Atividade funciona sem IA ou publicação social.
- Financeiro usa operações duráveis e conservação de saldo por fonte. Provedor aceitar pedido não significa estorno liquidado; resultado desconhecido não é reenviado cegamente. Não inventar `payment.paid` para bolsa, contrato B2B, saldo zero ou crédito interno.
- Migrações: expandir/backfill/verificar/trocar/restringir somente para dados produtivos; journal real por pacote, sem número de migração futuro. RLS com papel runtime sem bypass, autorização atual também em arquivo/export/mídia e nenhum SQL cross-service no runtime.
- Deploy não é executado por este documento. Na implementação usar `.railway/` e `.github/workflows/deploy-production.yml`, SHA main/CI/plano aprovados e Auth/Members coordenados. Conteúdo e bundle do jogo têm publicação própria. Credenciais, domínios, certificados e capacidade fiscal/mídia precisam de preflight real.

---

## Resultado contratado e fronteira desta fase

F1: família direta paga mensal/anual, dois perfis/extra, compra biblioteca/jogo/oficina, recebe bolsa, cria/retoma, usa ajuda, recebe nota, cancela e exporta. Todos os fluxos funcionam sem Institutions.

Este plano especifica trabalho futuro; o levantamento foi somente leitura na main. Presença de código não comprova deploy nem qualidade operacional. Os testes e probes abaixo são para construir/executar durante a implementação, não resultados já obtidos.

**Entrada:** baseline/contratos da proposta e decisões da direção conferidos em P1-01. Uma fase pode iniciar preparação editorial/design antes do gate anterior, mas sua liberação não antecipa dependências.

**Equipe e aceites:** Produto, frontend Kids/responsáveis, backend Auth/Members/Catalog/Funnel/Payments/Fiscal, ferramentas/jogo/mídia, design, QA, segurança, pedagogia e operação. A mesma pessoa pode acumular papéis, mas cada aceite mantém dono nominal.

**Ordem principal:** P1-01 → P1-02/P1-04/P1-10 → P1-03/P1-05 → P1-06/P1-07/P1-08 e P1-11/P1-12 → jogo, ajuda e oficinas → páginas/conteúdo/operação → P1-21.

**Trabalho paralelo:** Fundação de identidade, preço e conteúdo pode avançar em paralelo após contratos. Editorial começa no início; release espera as duas trilhas. Dinheiro e oferta só integram após invariantes financeiros passarem.

**Dimensionamento:** o plano não inventa duração ou equipe disponível. Após P1-01 e verificação do delta da main, dimensionar cada tarefa por análise, código, integração, teste, conteúdo, formação, homologação externa e implantação. Dependências e caminho principal estão definidos; datas só são compromisso após capacidade nominal e riscos externos conhecidos.

## Mapa das unidades revisáveis

| Tarefa | Entrega | Dependências diretas | Dono |
|---|---|---|---|
| [P1-01](#p1-01) | Fixar baseline, contratos e decisões de transição | — | Liderança técnica + produto |
| [P1-02](#p1-02) | Família durável, responsáveis e admissão por fonte | P1-01 | Auth + Members + experiência de responsáveis |
| [P1-03](#p1-03) | Direitos positivos, contexto e recursos nativos | P1-01 / P1-02 | Members + Core + Gateway |
| [P1-04](#p1-04) | Preço versionado, catálogo e cotações | P1-01 | Catalog + produto + financeiro |
| [P1-05](#p1-05) | Checkout misto, snapshot e entrega idempotente | P1-03 / P1-04 | Funnel + Catalog + Members + Payments |
| [P1-06](#p1-06) | Assinatura familiar, extras, trocas e inadimplência | P1-05 | Payments + Funnel + área dos responsáveis |
| [P1-07](#p1-07) | Razão de crédito e estorno parcial durável | P1-05 / P1-06 | Payments + financeiro |
| [P1-08](#p1-08) | Obrigações fiscais por financiamento e tomador | P1-05 / P1-07 | Fiscal + Payments + financeiro |
| [P1-09](#p1-09) | Bolsas próprias do Sistema Zero | P1-02 / P1-03 / P1-04 | Members + operação educacional |
| [P1-10](#p1-10) | Autoria central e publicação das bibliotecas | P1-01 / P1-03 | Members + Admin + pedagogia |
| [P1-11](#p1-11) | Player de atividades e execução contextual da Jornada | P1-03 / P1-10 | Members + member-shell + Kids |
| [P1-12](#p1-12) | Salvar, executar e importar projetos com consentimento | P1-02 / P1-03 / P1-11 | Members + ferramentas + segurança |
| [P1-13](#p1-13) | Ferramentas livres, Arquipélago e fronteiras do jogo | P1-03 / P1-05 / P1-12 | Members + ferramentas + Arquipélago |
| [P1-14](#p1-14) | Ajuda familiar, recados e moderação Sistema Zero | P1-02 / P1-03 / P1-11 | Members + Helpdesk + Hub + Messaging |
| [P1-15](#p1-15) | Montador e player de oficinas oficiais em dois modos | P1-10 / P1-11 / P1-12 | Members/live + Admin + member-shell |
| [P1-16](#p1-16) | Ingressos, confirmação e grupos exclusivos oficiais | P1-02 / P1-05 / P1-07 / P1-15 | Members + Auth + Funnel + Payments |
| [P1-17](#p1-17) | Mídia oficial, supervisão, gravação e limites | P1-15 / P1-16 / P1-14 | Members/live + live-supervisor + live-recorder |
| [P1-18](#p1-18) | Oferta familiar, compra e área dos responsáveis completa | P1-06 / P1-08 / P1-09 / P1-13 / P1-14 / P1-16 / P1-17 | Funnel + Kids + design + produto |
| [P1-19](#p1-19) | Produzir e publicar o conteúdo vendido às famílias | P1-10 / P1-11 / P1-15 | Pedagogia + produção + revisão + operação |
| [P1-20](#p1-20) | Migração familiar, controles, privacidade e operação | P1-03 / P1-06 / P1-07 / P1-08 / P1-09 / P1-12 / P1-14 / P1-17 | Engenharia + segurança + operação |
| [P1-21](#p1-21) | Homologar e implantar a oferta familiar inteira | P1-18 / P1-19 / P1-20 | Direção + QA + engenharia + financeiro + pedagogia |

Âncoras do leitor HTML usam os IDs das tarefas. No Markdown, use a busca pelo ID se seu visualizador gerar slugs diferentes. Cada tarefa é um pacote de trabalho revisável; seus passos são ações de execução. Dividir internamente em commits menores quando necessário, mantendo o mesmo aceite e sem liberar fluxo pela metade.

## Contratos, HTTP e erros

Copiar schemas e tipos de `docs/familias-e-escolas/proposta-tecnica/contratos.ts` para os módulos donos em Core e testar runtime/serialização. Esse arquivo documental não é import de produção. A tabela de APIs do capítulo05 e as regras do capítulo08 são o catálogo de comandos/consultas; esta fase ativa apenas seus recortes. DTOs novos não podem trocar nomes de campos dos contratos sem atualizar proposta, consumidores e teste na mesma unidade revisável.

Erros seguem a taxonomia `ApiError` do contrato: validação de entrada, autorização, conflito de versão/estado, capacidade, elegibilidade/licença, dependência indisponível e operação em processamento. Mensagem pública não revela outro perfil/tenant. HTTP/BFF/Gateway têm testes das rotas exatas e dos headers de autoridade. Operações assíncronas retornam `OperationView`; sucesso de transporte não é conclusão financeira, editorial ou de admissão.

## Tarefas detalhadas

## Design e UX: parte obrigatória da execução

Aplicar [diretrizes visuais e V01–V12](../../familias-e-escolas/planos-implementacao/diretrizes-visuais.md) em cada tarefa que afete interface, fluxo, texto ou estados. Usar o sistema visual atual de cada espaço: Kids para criança, shell dos pais para responsáveis e identidade community para portal institucional. Não aplicar uma aparência uniforme aos três nem criar identidades diferentes por módulo dentro do mesmo espaço.

P1-01 inventaria tokens, componentes e capturas de referência; P1-18 entrega os fluxos Kids/pais com revisão visual; P2-13 transforma o portal; P3-06 qualifica o tablet escolar; P4-01/P4-06 mantêm coerência na expansão. O HTML fornecido pela direção é orientação visual, com regras antigas substituídas pela proposta atual. Não copiar seu texto comercial como requisito novo.

Todo PR de UI identifica pessoa/tarefa, identidade do espaço, componentes reutilizados, estados, navegação, layouts e evidências. Gate visual exige fonte/ícone carregados, espaçamento/alinhamento, cor/contraste, hierarquia, acessibilidade, responsividade e continuidade das ferramentas. Screenshot automático não substitui revisão de acabamento/uso; build verde não aprova visual.

<a id="p1-01"></a>

### P1-01 · Fixar baseline, contratos e decisões de transição

**Responsável:** Liderança técnica + produto. **Depende de:** Início da fase; contratos e fontes disponíveis.

**Cobertura:** R55 · R56 · R57 · R59 · R60 · R76 · R93 · R96; E00; T01/T13/T20/T34/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/familias-e-escolas/proposta-tecnica/contratos.ts` | Referência documental da proposta; fora da main analisada |
| `packages/core/src/commerce/index.ts` | Alterar arquivo existente na main |
| `packages/core/src/learning/index.ts` | Alterar arquivo existente na main |
| `docs/implantacao/fase-1/baseline.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-1/decisoes.md` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p1-01.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Exportar schemas de runtime correspondentes aos contratos propostos a partir de Core; consumidores não importam docs. Registrar commit, hash dos contratos, responsáveis e decisões comerciais.

**Implementação e invariantes:** Atualizar origin/main e comparar com 7fe1073a8f918782aa55369b885a5bfe5d4441fe. Inventariar somente a main, ofertas e direitos efetivamente vigentes por leitura autorizada na execução. Separar plataforma familiar produtiva dos recursos sem uso informados pela direção: oficinas ao vivo, Arquipélago e Python. Nesses três recursos substituir estruturas e eliminar modelos antigos sem adaptadores artificiais, preservando apenas contratos compartilhados com funcionalidades em uso. Preparar decisão de retirada do aluno adulto na fase 2; não retirar responsáveis. Cada mudança de contrato terá consumidor, produtor, teste, erro e protocolo de retomada identificados. Inventariar também a identidade visual atual de Kids, pais e community: tokens, componentes, fontes, ícones, shells, estados e capturas. Registrar a referência visual fornecida pela direção, distinguindo orientação de layout das regras antigas.

**Persistência, efeitos e migração:** Artefatos versionados de inventário; nenhuma escrita em banco nesta tarefa. Dados de produção anonimizados e segregados dos documentos públicos.

```powershell
git fetch origin main
git rev-parse origin/main
git log -1 --format="%H %cI %s" origin/main
git status --short
```

Criar checkout de implementação a partir desse SHA sem misturar mudanças locais. Não fazer reset/clean no workspace compartilhado. A primeira fotografia dos compradores adultos é somente leitura: quantidade real, oferta/snapshot, compras, prazos aceitos, extensão, atividade e custo exclusivo/compartilhado. A decisão de retirada é P2-13.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP101 = {
  inspectBaseline(): Promise<{ref:string; stagingInspected:boolean; productionRightsInventoried:boolean}>
}

export async function assertP101(sut: ProbeP101) {
  const r = await sut.inspectBaseline();
  expect(r.ref).toBe('origin/main');
  expect(r.stagingInspected).toBe(false);
  expect(r.productionRightsInventoried).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p1-01.test.ts` depois de registrar `assertP101` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-01 fixar baseline, contratos e decisões de transição`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Hash do plano corresponde ao SHA de origem/main consultado.
2. Recurso sem uso não recebe trilha legada obrigatória.
3. Direito familiar antigo não é reduzido pela classificação nova.
4. Mudança na main desde o baseline é classificada antes de codificar.
5. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-02"></a>

### P1-02 · Família durável, responsáveis e admissão por fonte

**Execução fonte S2S 01/12/2026:** propósito adulto confirmado do ledger Auth,
readonlyRR/lease2s/hash/tupleop-target/minimal/noSID-reason-childlist,
DIprivadareal/tokenconfig. MembersgatewaypreparedSEM DIatéprodutorimplantado;
semDDL/worker/purga/execução. SQL252/1306/HTTP140/563/Core+gateway20/104/reviewlimpo.
Guia [fonte-proposito-remocao-adulta.md](../../implantacao/fase-1/fonte-proposito-remocao-adulta.md).
Guard nullabletestconfirmação corrigido semcast, review035esperaCI. Authstaging
actualaindad560, não presumirprodutoresnovos. P102/021001/peers/finalização/
consumidores/UX/corte/journalgateabertos.

**Execução seguinte 01/12/2026:** confirmação/cerca Auth preparada semDI/rotas/worker:
operação imutável porcaso/alvo/noncecompleto, caseconfirmed+blockadult/version++
atômicos, snapshotintegigual/ownSupadmin atual/guardatéfimmin2s-SID-TTL.
Review034TTL e emissão refresh comstaleaggregate comprovadosRED/GREEN e corrigidos;
SQL246/1267/HTTP139/556/Core12/62/deltasindependenteslimpos. Auth0046newtable+
somentecheckstatecase. Guia [confirmacao-remocao-adulta.md](../../implantacao/fase-1/confirmacao-remocao-adulta.md).
Não finaliza/apaga fisicamente; P102/021001/peers/consumidores/UX/corte/gatejournal
abertos. acc4qualificado4tipos46684401683/SQL46684401044/interfaces46684400778;
novoSHAexigechecks próprios. P103indicadaàoutrafrente, semanteciparaceiteintegrado.

**Execução 01/12/2026:** caso durável adulto draft/cancel/read/retenção implementado
e revisado: Auth0045 somente tabela nova, scope integral1SQL/writesRC+locks,
readsRR/ownsuperadmin<=2s, noncecompleto/ACKsemrenovação/TTL720h/SKIPLOCKED.
SQL232/1188(novos14/89), HTTP139/556, Core8/44; reviewindependente+deltalimpos.
Guia [casos-remocao-adulta.md](../../implantacao/fase-1/casos-remocao-adulta.md).
Não confirma nem executa remoção; P1-02 e021001 permanecem abertos. Qualificação
remota nova obrigatória, inclusive correção dos doisTSdo testeHTTPpreflight.

**Responsável:** Auth + Members + experiência de responsáveis. **Depende de:** `P1-01`

**Cobertura:** R19 · R20 · R23 · R28 · R31 · R55 · R59 · R77 · R80 · R95; E01/E02; T01/T02/T03/T04/T27/T36.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/auth/src/domain/profile/profile.aggregate.ts` | Alterar arquivo existente na main |
| `packages/auth/src/application/profiles/create-profile.service.ts` | Alterar arquivo existente na main |
| `packages/auth/src/application/profiles/profile-admission.service.ts` | Alterar arquivo existente na main |
| `packages/auth/src/infrastructure/persistence/drizzle/user.repository.ts` | Alterar arquivo existente na main |
| `packages/auth/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/auth/src/domain/family/family-account.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/guardians/guardian.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/family-identity/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/familia/page.tsx` | Alterar arquivo existente na main |
| `packages/auth/tests/proposta/p1-02.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Auth publica LearnerIdentity, VerifiedActor e AgeAssuranceDecision; Members recebe a identidade durável e devolve admissão pending/ready por operationId. familyId do produto é distinto da cadeia de refresh tokens.

**Implementação e invariantes:** Criar família, membros, guardiões por perfil e permissões separadas de consentir, acompanhar, administrar e pagar. Convites são opacos, de uso único, com expiração, reemissão e controle de concorrência. Alterar exclusão de conta para não apagar filhos de outros guardiões ou financiados por outras fontes. Reusar admissão durável existente, ampliando allowance para capacidade reservada por compra, bolsa ou ingresso oficial sem assinatura. Preparar união de vínculos e custódia futura no contrato, sem exigir Institutions para criar família. Aferição etária e autoridade do responsável são decisões por finalidade e risco; resultado inconclusivo limita ações e permite regularização.

**Persistência, efeitos e migração:** Auth: family_accounts, family_members, profile_guardians, guardian_invitations, assurance_decisions e ampliação de custódia. Backfill 1 proprietário→1 família/guardião com checkpoint; manter IDs e contas financeiras históricas. Não usar conta adulta fictícia.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP102 = {
  revokeGuardianWithOpenSession(): Promise<{readAllowed:boolean; profilePreserved:boolean}>
}

export async function assertP102(sut: ProbeP102) {
  const r = await sut.revokeGuardianWithOpenSession();
  expect(r.readAllowed).toBe(false);
  expect(r.profilePreserved).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/auth/tests/proposta/p1-02.test.ts` depois de registrar `assertP102` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-02 família durável, responsáveis e admissão por fonte`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Dois guardiões aceitam e um é revogado com sessão aberta.
2. Excluir o comprador não exclui a criança com outro responsável.
3. Dois pedidos concorrem pela última capacidade.
4. Ingresso oficial admite perfil sem plano familiar.
5. Suporte não liga consentimento de voz pela família.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-03"></a>

### P1-03 · Direitos positivos, contexto e recursos nativos

**Responsável:** Members + Core + Gateway. **Depende de:** `P1-01`, `P1-02`

**Cobertura:** R01 · R06 · R08 · R19 · R28 · R29 · R31 · R33 · R35 · R39 · R55 · R59 · R69 · R77 · R78 · R80 · R81; E01/E08/E19; T01/T02/T23/T27/T29.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/core/src/access-rights/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/learning-context/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/domain/access-rights/access-decision.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/access-rights/access-decision.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/api-gateway/gateway.config.ts` | Alterar arquivo existente na main |
| `packages/members/tests/proposta/p1-03.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** AccessDecisionPort.decide(actor, profileId, resource: ResourceRef, action: AccessAction): Promise<AccessDecision>. A decisão referencia as fontes e sua versão; não aceita autorização construída pelo browser.

**Implementação e invariantes:** Implementar grants por fonte, beneficiário, recurso, ação e intervalo. União de fontes preserva direito comprado quando outra fonte termina. Ferramenta dentro de aula não equivale a criação livre; biblioteca não concede jogo nem XP. Avatar e quarto são recursos nativos de perfil admitido, sem SKU. Separar direito de uso, controle parental, liberação pedagógica e escopo de contexto. Continuidade permite editar/testar/jogar/salvar trabalho iniciado por 30 dias e consultar/exportar por 90, sem novos inícios após término. Preparar origem institucional nos schemas, mantendo provedores institucionais inativos até fase 2.

**Persistência, efeitos e migração:** Members: access_grants, profile_allocations e access_decision_audit com índices de beneficiário/fonte/vigência. Direitos familiares existentes em sombra antes de trocar o guard; não existe migração de usuários de jogo que nunca foi usado.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP103 = {
  expireOneOfTwoSources(): Promise<{gameAllowed:boolean; nativeRoomAllowed:boolean; newLibraryStartAllowed:boolean}>
}

export async function assertP103(sut: ProbeP103) {
  const r = await sut.expireOneOfTwoSources();
  expect(r.gameAllowed).toBe(true);
  expect(r.nativeRoomAllowed).toBe(true);
  expect(r.newLibraryStartAllowed).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-03.test.ts` depois de registrar `assertP103` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-03 direitos positivos, contexto e recursos nativos`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Fonte desconhecida é negada.
2. Duas fontes para jogo, uma termina e outra continua.
3. Expiração não apaga quarto ou criação.
4. Ferramenta de aula não abre editor livre.
5. Bordas exatas dos 30/90 dias, relógio controlado.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-04"></a>

### P1-04 · Preço versionado, catálogo e cotações

**Responsável:** Catalog + produto + financeiro. **Depende de:** `P1-01`

**Cobertura:** R29 · R32 · R36 · R69 · R74 · R75 · R76 · R80 · R88 · R92; E20/E08/E19; T13/T26/T29/T33/T34.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/catalog/src/domain/product/fulfillment.ts` | Alterar arquivo existente na main |
| `packages/catalog/src/domain/offer/offer.aggregate.ts` | Alterar arquivo existente na main |
| `packages/catalog/src/application/get-offer/get-offer.service.ts` | Alterar arquivo existente na main |
| `packages/catalog/src/domain/pricing/pricing-table.ts` | Criar arquivo alvo (ausente na main) |
| `packages/catalog/src/application/quote/quote.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/catalog/scripts/catalog-seed-definitions.ts` | Alterar arquivo existente na main |
| `packages/core/src/family-commerce/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/catalog/tests/proposta/p1-04.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Catalog é autoridade de PricingQuoteSnapshot; cada quote identifica tabela/revisão, validade, componentes, unidade, quantidade, períodos, garantia e termos. Exportar schema em Core; UI não calcula cobrança soberana.

**Implementação e invariantes:** Transportar configuração de precificacao.py para catálogo de runtime versionado com origem/hash, sem dependência Python em produção. Direta 97/mês ou 970/12 meses avulso, dois perfis, criação livre e jogo; extra 39,90/mês e valores antecipados da tabela; bibliotecas 19,90/mês ou 199/ano por biblioteca até dois perfis; jogo avulso 19,90/199 por perfil. Ferramentas livres só são ofertadas a quem não as possui. Cadastrar termos por componente, aquisição e renovação; biblioteca dinâmica inclui adições, sem limite seis. Preparar tabelas institucionais no modelo sem publicar oferta B2B na fase 1. Preços permanecem hipóteses até aceite de produto/financeiro e custo medido.

**Persistência, efeitos e migração:** Catalog: revisões de tabela/oferta e regras de cotação; novos registros/revisões não sobrescrevem obrigações já vendidas. Seed plan/status para inspeção; apply não substitui migração comercial.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP104 = {
  quoteDirectAnnual(): Promise<{totalCents:number; autoRenew:boolean; profileCapacity:number; gameIncluded:boolean}>
}

export async function assertP104(sut: ProbeP104) {
  const r = await sut.quoteDirectAnnual();
  expect(r).toEqual({totalCents:97000, autoRenew:false, profileCapacity:2, gameIncluded:true});
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/catalog/tests/proposta/p1-04.test.ts` depois de registrar `assertP104` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-04 preço versionado, catálogo e cotações`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Editar catálogo depois da cotação não altera aceite já congelado.
2. Biblioteca extra não aumenta perfil do plano.
3. Plano direto não recomprará jogo ou ferramentas incluídos.
4. Anual novo é compra única; assinatura anual antiga não é convertida.
5. Alteração de parâmetros muda tabela e quote pelo mesmo valor.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-05"></a>

### P1-05 · Checkout misto, snapshot e entrega idempotente

**Responsável:** Funnel + Catalog + Members + Payments. **Depende de:** `P1-03`, `P1-04`

**Cobertura:** R27 · R28 · R32 · R34 · R36 · R55 · R56 · R59 · R70 · R88; E08; T02/T13/T29/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/funnel/src/server/purchased-offer-snapshot.ts` | Alterar arquivo existente na main |
| `packages/funnel/src/server/members-grant.ts` | Alterar arquivo existente na main |
| `packages/funnel/src/server/member-commerce-store.ts` | Alterar arquivo existente na main |
| `packages/funnel/src/server/checkout-components.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/commerce/index.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/commerce/fulfill-purchased-components.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/tests/proposta/p1-05.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** PurchasedOfferSnapshotV2 e FundingAllocation são congelados por componente; checkoutOfferRef é entrada comercial. Payments confirma financiamento; Members materializa licença por order/component/source.

**Implementação e invariantes:** Permitir plano mensal, biblioteca anual e encontro no mesmo pedido com períodos, termos e fonte de oferta independentes. Autorrenovação agrupa somente componentes compatíveis. Resolver perfis antes ou por escolha tardia segura; reserva impede ultrapassar capacidade. Manter parser V1 somente para compras efetivas antigas; snapshot inválido vai à operação, sem consultar catálogo atual como substituto. Webhooks duplicados e fora de ordem retomam a mesma operação; pedido pago sem entrega fica visível e recuperável. Compra protegida e financeiro funcionam antes de existir perfil infantil.

**Persistência, efeitos e migração:** Funnel: purchased_components, component_acceptances, fulfillment_operations e inbox; snapshot append-only. Unicidade order/component/financiamento. Outbox/inbox existente ampliada, sem segundo barramento.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP105 = {
  deliverPaidOrderTwice(): Promise<{grantCount:number; sourceTermsPreserved:boolean; operationStatus:string}>
}

export async function assertP105(sut: ProbeP105) {
  const r = await sut.deliverPaidOrderTwice();
  expect(r.grantCount).toBe(1);
  expect(r.sourceTermsPreserved).toBe(true);
  expect(r.operationStatus).toBe('completed');
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/funnel/tests/proposta/p1-05.test.ts` depois de registrar `assertP105` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-05 checkout misto, snapshot e entrega idempotente`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Mensal+anual+encontro não compartilham validade artificial.
2. Reentrega de webhook produz uma licença.
3. Escolha tardia não cobra novamente.
4. Pagamento confirmado e Members indisponível recuperam.
5. 100% crédito entrega sem pagamento externo fictício.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-06"></a>

### P1-06 · Assinatura familiar, extras, trocas e inadimplência

**Responsável:** Payments + Funnel + área dos responsáveis. **Depende de:** `P1-05`

**Cobertura:** R28 · R29 · R30 · R31 · R37 · R38 · R39 · R82 · R88; E09; T02/T14/T15/T28/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/payments/src/application/cancel-subscription/cancel-subscription.service.ts` | Alterar arquivo existente na main |
| `packages/payments/src/domain/family-agreement/family-agreement.ts` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/src/server/family-plan-change.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/conta/page.tsx` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/family/plan-components.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/payments/tests/proposta/p1-06.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** PlanChangeQuote e CancellationRequest; operações de mudança têm expectedVersion, quoteId e operationId. A resposta indica estado aceito/processando/concluído, data e valores, sem afirmar cancelamento ainda não confirmado.

**Implementação e invariantes:** Alinhar extras ao aniversário da base e cobrar apenas fração inicial aceita; extra não amplia licença de biblioteca. Aplicar upgrade pela diferença proporcional, downgrade no ciclo futuro e lembretes do antecipado sem autorrenovação. Implementar carência de sete dias/retries por acordo, preservando fontes independentes e salvamento. Preparar perda futura de elegibilidade parceira sem aumento automático para 97; ativação do programa ocorre na fase 2. Painel mostra fonte, beneficiários, vigência, renovação, próximos valores e cancelamento por componente.

**Persistência, efeitos e migração:** Payments: agreements, agreement_components, plan_change_quotes e lifecycle_operations. Aproveitar cancelamento durável; não criar assinatura única para carrinho de períodos incompatíveis.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP106 = {
  upgradeHalfCycle(): Promise<{chargeCents:number; anniversaryPreserved:boolean}>
}

export async function assertP106(sut: ProbeP106) {
  const r = await sut.upgradeHalfCycle();
  expect(r.chargeCents).toBe(1355);
  expect(r.anniversaryPreserved).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/payments/tests/proposta/p1-06.test.ts` depois de registrar `assertP106` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-06 assinatura familiar, extras, trocas e inadimplência`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Upgrade 69,90→97 nos 15/30 dias gera 13,55.
2. Extra entra no meio do ciclo com fração aceita.
3. Falha de uma assinatura não revoga biblioteca avulsa.
4. Antecipado vence sem cobrança automática.
5. Cancelamento do provedor em estado desconhecido aparece pendente.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-07"></a>

### P1-07 · Razão de crédito e estorno parcial durável

**Responsável:** Payments + financeiro. **Depende de:** `P1-05`, `P1-06`

**Cobertura:** R38 · R40 · R56 · R82 · R89; E10; T15/T28/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/payments/src/application/refund-payment/refund-payment.service.ts` | Alterar arquivo existente na main |
| `packages/payments/src/domain/ledger/funding-ledger.ts` | Criar arquivo alvo (ausente na main) |
| `packages/payments/src/application/refunds/refund-operation.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/payments/src/infrastructure/persistence/drizzle/outbox.repository.ts` | Alterar arquivo existente na main |
| `packages/payments/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/payments/tests/proposta/p1-07.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** RefundOperation, CreditApplication, FundingAllocation e OperationView; estorno solicitado, aceito pelo provedor e liquidado são estados distintos.

**Implementação e invariantes:** Reservar saldo original antes do efeito externo, executar pela chave de operação, consultar resultado e confirmar ledger somente com prova. Soma de créditos aplicados/reservados e estornos confirmados/reservados nunca supera a captura elegível. Timeout conserva reserva e abre conciliação, sem repetir refund de cartão inseguro. Cancelamento de compra com crédito retorna às fontes originais; não mistura patrocinador e família. Disponibilizar extrato e fila de resultados incertos. Ajustes sem refund bancário publicam reconciliação fiscal; garantia do componente e preço líquido alocado governam restituição.

**Persistência, efeitos e migração:** Payments: ledger_entries append-only, refund_operations e funding_reservations; locks e constraints por captura/fonte. Reaproveitar outbox. Integração PostgreSQL e homologação do provedor obrigatórias; mocks não provam idempotência externa.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP107 = {
  raceRefundAndCredit(): Promise<{capturedCents:number; reservedAndSpentCents:number; duplicateProviderCalls:number}>
}

export async function assertP107(sut: ProbeP107) {
  const r = await sut.raceRefundAndCredit();
  expect(r.reservedAndSpentCents).toBeLessThanOrEqual(r.capturedCents);
  expect(r.duplicateProviderCalls).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/payments/tests/proposta/p1-07.test.ts` depois de registrar `assertP107` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-07 razão de crédito e estorno parcial durável`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Dois estornos parciais disputam mesmo saldo.
2. Provedor aceita e processo cai antes de persistir.
3. Crédito+cartão volta a cada origem.
4. Resultado desconhecido não é reenviado cegamente.
5. Estorno parcial não cancela licença ou nota de outro componente.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-08"></a>

### P1-08 · Obrigações fiscais por financiamento e tomador

**Responsável:** Fiscal + Payments + financeiro. **Depende de:** `P1-05`, `P1-07`

**Cobertura:** R36 · R46 · R47 · R54 · R56 · R89; E10/E15; T16/T20/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/fiscal/src/application/handle-payment-webhook/handle-payment-webhook.service.ts` | Alterar arquivo existente na main |
| `packages/fiscal/src/domain/dps/dps-builder.ts` | Alterar arquivo existente na main |
| `packages/fiscal/src/domain/fiscal-obligation/fiscal-obligation.ts` | Criar arquivo alvo (ausente na main) |
| `packages/fiscal/src/application/reconcile-funding/reconcile-funding.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/fiscal/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/fiscal/tests/proposta/p1-08.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** FiscalObligation e FiscalRecipient; origem comercial única, snapshot e financiamento são autoridade, não apenas evento payment.paid. API consulta obrigação/documento/ajuste por operação.

**Implementação e invariantes:** Separar tomador de pagador, usar garantia do snapshot e emitir após regra aplicável. Preparar contrato CPF/CNPJ nesta fase; emissão CNPJ completa pode ser homologada aqui e é bloqueio absoluto de fase 2. Homologar CPF, financiamento misto/100% crédito, ajuste e cancelamento parcial sem apagar documento integral indevidamente. Contingência manual exige caso e trava do executor automático antes do efeito; retorno reconcilia documento já emitido. Interface mostra pendente/emitida/entregue/conciliada e impede emissão duplicada.

**Persistência, efeitos e migração:** Fiscal: fiscal_obligations, funding_links e fiscal_adjustments; unicidade de origem comercial e modo manual/automático. Preservar notas emitidas; testar XML e integração em ambiente fiscal de homologação.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP108 = {
  fundOnlyWithCredit(): Promise<{obligations:number; fakeExternalPayments:number; sourceSnapshotUsed:boolean}>
}

export async function assertP108(sut: ProbeP108) {
  const r = await sut.fundOnlyWithCredit();
  expect(r.obligations).toBe(1);
  expect(r.fakeExternalPayments).toBe(0);
  expect(r.sourceSnapshotUsed).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/fiscal/tests/proposta/p1-08.test.ts` depois de registrar `assertP108` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-08 obrigações fiscais por financiamento e tomador`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Venda 100% crédito cria obrigação sem payment.paid fictício.
2. Garantia editada no catálogo não move emissão antiga.
3. Tomador diferente do titular do cartão.
4. Webhook em contingência não emite segunda nota.
5. Refund parcial cria ajuste correto e preserva documento histórico.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-09"></a>

### P1-09 · Bolsas próprias do Sistema Zero

**Responsável:** Members + operação educacional. **Depende de:** `P1-02`, `P1-03`, `P1-04`

**Cobertura:** R28 · R35 · R45 · R57 · R77; E12; T01/T02/T17.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/domain/scholarships/scholarship-program.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/scholarships/scholarship.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/admin/src/app/scholarships/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/scholarships/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/proposta/p1-09.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** ScholarshipOwner = {kind:"platform"} | {kind:"institution"; institutionId:string}; Members é dono canônico de programa/orçamento/concessão. Instituições futuras são patrocinadoras, não pré-requisito do programa SZ.

**Implementação e invariantes:** Criar orçamento em quantidade e/ou valor, critérios, aprovador, beneficiário, escopo, início/fim, renovação e motivo restrito. Reservar orçamento e conceder grant por prêmio/período idempotentes; bolsas não são receita, indicação ou família pagante. A fase 1 funciona sem tenant institucional. Reaproveitar transporte de grant manual/resgate quando adequado, mantendo a decisão educacional separada de campanhas Referrals. Comunicar concessão, vencimento e renovação; expiração preserva projetos e outras fontes. Painel financeiro não recebe justificativa sensível.

**Persistência, efeitos e migração:** Members: scholarship_programs, scholarship_budgets, scholarship_awards e budget_reservations. Dono platform não usa institutionId sentinela; constraint de união discriminada. Não emitir venda/pagamento fictício.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP109 = {
  awardLastPlaceConcurrently(): Promise<{awards:number; remainingPlaces:number; institutionRequired:boolean}>
}

export async function assertP109(sut: ProbeP109) {
  const r = await sut.awardLastPlaceConcurrently();
  expect(r.awards).toBe(1);
  expect(r.remainingPlaces).toBe(0);
  expect(r.institutionRequired).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-09.test.ts` depois de registrar `assertP109` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-09 bolsas próprias do sistema zero`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Duas aprovações concorrem pelo último lugar.
2. Programa SZ funciona sem instituição.
3. Revogar bolsa não revoga plano comprado.
4. Replay não consome orçamento duas vezes.
5. Bolsa não entra em volume de famílias pagantes.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-10"></a>

### P1-10 · Autoria central e publicação das bibliotecas

**Responsável:** Members + Admin + pedagogia. **Depende de:** `P1-01`, `P1-03`

**Cobertura:** R02 · R03 · R04 · R05 · R10 · R65 · R81 · R86; E05; T08/T29/T31.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/domain/learning/published-lesson-revisions.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/course-publication/activity-publication.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/domain/activity-library/activity-revision.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/admin/src/app/activity-libraries/page.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/activity-library/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/proposta/p1-10.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** ActivityRevision, ActivityVariant, ActivityStep, MaterialRef, ObjectiveDefinition e CollectionEdition. Publicação fixa publicationFichaRef e learnerDocumentRef completos; rascunho tem expectedVersion.

**Implementação e invariantes:** Reusar publicação durável, preview, aprovação e armazenamento versionado. Permitir criar novas bibliotecas pelo Admin (Escolar/Autonomia e Convivência são exemplos), formatos construir/completar/adaptar e variantes doméstica/profissional/aparelho. Ficha contém objetivo, contribuição autoral, baseline, solução, critérios, partida, tempo, pré-requisitos, apoios, alternativas, guias e licenças. Impedir baseline que já cumpre todos os critérios, publicação sem solução/guia e ativo sem licença. Guias profissionais têm audiência/ACL própria; instituição nunca recebe papel de autor. Retirada bloqueia novos usos inseguros e conserva histórico/recuperação.

**Persistência, efeitos e migração:** Members: libraries, activity_drafts, activity_revisions, variants, steps, editorial_reviews e materiais imutáveis por hash. Core só schemas puros; sem outro ORM ou motor de jogos.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP110 = {
  publishWithoutLearnerDocument(): Promise<{published:boolean; reason:string}>
}

export async function assertP110(sut: ProbeP110) {
  const r = await sut.publishWithoutLearnerDocument();
  expect(r.published).toBe(false);
  expect(r.reason).toBe('LEARNER_DOCUMENT_REQUIRED');
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-10.test.ts` depois de registrar `assertP110` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-10 autoria central e publicação das bibliotecas`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Baseline satisfaz todos os objetivos: publicação recusada.
2. Duas aprovações concorrentes publicam uma revisão.
3. Documento de etapa ausente bloqueia publicação.
4. Guia profissional não sai na API infantil.
5. Nova revisão não muda tentativa iniciada.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-11"></a>

### P1-11 · Player de atividades e execução contextual da Jornada

**Responsável:** Members + member-shell + Kids. **Depende de:** `P1-03`, `P1-10`

**Cobertura:** R01 · R05 · R06 · R07 · R08 · R09 · R10 · R11 · R12 · R13 · R14 · R17 · R18 · R35 · R83 · R85 · R96; E06; T09/T10/T11/T19/T30/T31/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/application/learning/section-progression.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/activity-attempts/activity-attempt.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/journey-executions/journey-execution.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/member-shell/src/components/activity-library/activity-player.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/learning-context/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/proposta/p1-11.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** ActivityAttemptPort.start/get/complete conforme contratos.ts; JourneyExecution fixa origin, coursePublicationRevisionId e execução canônica. Etapas usam avaliadores existentes, não flags de aprovação do cliente.

**Implementação e invariantes:** Entregar selecionar variante, iniciar, pausar, retomar, reiniciar explicitamente e criar sucessora sem apagar anterior. Contexto próprio, oficina e futura atribuição mantêm projetos privados e fontes de evidência. Construir, testar, jogar e fechar são etapas distintas; conclusão exige as regras da variante. Ação adulta registra ajuda e autoria real; prática não certifica aquisição humana nem diagnóstico. Biblioteca não cria XP/posto/moedas; curso mantém deduplicação global de conclusão. Grace sem profissional disponível termina closed_pending_validation, completedAt nulo, sem prêmio automático. Projetos de dupla exigem contribuição individual identificada.

**Persistência, efeitos e migração:** Members: activity_attempts, attempt_steps, participation_evidence, journey_executions e shared_learning_sessions. Fixar publicação/variante/origem; preservar progresso de aulas já em uso por adaptador do contexto antigo.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP111 = {
  closeAfterMediatorRevocation(): Promise<{state:string; completedAt:string|null; awardedXp:number}>
}

export async function assertP111(sut: ProbeP111) {
  const r = await sut.closeAfterMediatorRevocation();
  expect(r.state).toBe('closed_pending_validation');
  expect(r.completedAt).toBeNull();
  expect(r.awardedXp).toBe(0);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-11.test.ts` depois de registrar `assertP111` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-11 player de atividades e execução contextual da jornada`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Jogar obrigatório ainda pendente impede concluir.
2. Reinício preserva tentativa anterior.
3. Variação não duplica XP de curso.
4. Mesmo conteúdo em dois contextos não mistura projeto.
5. Encerramento com validação profissional ausente não conclui sozinho.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-12"></a>

### P1-12 · Salvar, executar e importar projetos com consentimento

**Responsável:** Members + ferramentas + segurança. **Depende de:** `P1-02`, `P1-03`, `P1-11`

**Cobertura:** R05 · R06 · R07 · R09 · R18 · R35 · R54 · R55 · R59 · R83 · R85; E06/E08; T09/T10/T19/T30/T31.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/application/creations/lesson-draft-access.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/studio/authorize-lesson-runtime.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/projects/project-import.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/studio/runtime-authorization.ts` | Alterar arquivo existente na main |
| `packages/member-shell/src/routes/studio-lesson-runtime.ts` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/projects/project-import-preview.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/members/tests/proposta/p1-12.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** ProjectImportProposal fixa projeto/revisão/hash e destino autorizado; estados proposed/approved/consuming/consumed/declined/expired/revoked. Aprovação/consumo têm operationId e expectedVersion; janela de 24 horas.

**Implementação e invariantes:** Reusar reserva/upload/commit, revisão otimista, hash, lease/epoch e runtime limitado ao contexto. Não duplicar workspace live em creations. Importação é cópia de fatia explicitamente autorizada pelo guardião, nunca leitura cruzada permanente; criança/profissional não aprovam pelo responsável. Destino já editado exige sucessora ou recusa. Queda entre banco e object storage retoma a mesma operação. Documentos mostram procedência e mediação; cópia não vira nova autoria nem comprova partida. Python sem uso pode ter interface/refatoração substituída e legado removido, preservando projetos produtivos de outras linguagens e o isolamento do executor.

**Persistência, efeitos e migração:** Members: project_import_proposals, decisions e import_operations com unicidade de consumo. Blobs privados por revisão/hash; URLs curtas revalidadas. Não renomear massivamente blobs produtivos.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP112 = {
  raceImportConsumptionAndRevocation(): Promise<{createdTargets:number; unauthorizedReads:number; provenancePreserved:boolean}>
}

export async function assertP112(sut: ProbeP112) {
  const r = await sut.raceImportConsumptionAndRevocation();
  expect(r.createdTargets).toBeLessThanOrEqual(1);
  expect(r.unauthorizedReads).toBe(0);
  expect(r.provenancePreserved).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-12.test.ts` depois de registrar `assertP112` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-12 salvar, executar e importar projetos com consentimento`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Duas abas tentam gravar revisão antiga.
2. Importação aprovada expira em 24h.
3. Consumo concorre com revogação e não duplica destino.
4. Guia profissional não aparece no export infantil.
5. Executor falha sem perder revisão salva.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-13"></a>

### P1-13 · Ferramentas livres, Arquipélago e fronteiras do jogo

**Responsável:** Members + ferramentas + Arquipélago. **Depende de:** `P1-03`, `P1-05`, `P1-12`

**Cobertura:** R06 · R29 · R35 · R52 · R53 · R69 · R80 · R96; E19; T01/T19/T23/T29/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/member-shell/src/components/arquipelago-host.tsx` | Alterar arquivo existente na main |
| `packages/arquipelago/src/entrada.tsx` | Alterar arquivo existente na main |
| `packages/arquipelago/src/contrato-da-entrada.ts` | Alterar arquivo existente na main |
| `packages/arquipelago-api/src/index.ts` | Alterar arquivo existente na main |
| `packages/arquipelago-api/src/composition-root.ts` | Alterar arquivo existente na main |
| `packages/arquipelago-contracts/src/plataforma.ts` | Alterar arquivo existente na main |
| `packages/core/src/access-rights/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/application/access-rights/access-decision.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/member-shell/tests/proposta/p1-13.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Gate de ResourceRef arquipelago/vagalume em host, API e sessão do jogo; ferramentas usam a mesma decisão de recurso livre/local. Bundle separado por manifesto/CDN permanece.

**Implementação e invariantes:** Entregar jogo incluído no plano direto e avulso fora dele por perfil, união de fontes, desconexão/revalidação e patrimônio preservado. Compra não salta pré-requisito pedagógico nem controles do responsável. Ferramentas livres são as existentes, com contexto uniforme; Pinta/Molda/Pensa/Estúdio não são reimplementados. Arquipélago nunca usado pode substituir autenticação/modelos internos antigos sem migração de jogadores fictícios. Manter contrato externo de bundle/host e dados compartilhados com avatar/quarto já produtivos. Validar quotas de IA/executor e conclusão sem IA.

**Persistência, efeitos e migração:** Sem importação de base legada de jogadores. Grants no Members; jogo conserva apenas seu estado de domínio. Remover caminhos mortos, mantendo leitura segura de recursos nativos compartilhados.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP113 = {
  openGameWithoutGrant(): Promise<{hostAllowed:boolean; apiAllowed:boolean; nativeAvatarAllowed:boolean}>
}

export async function assertP113(sut: ProbeP113) {
  const r = await sut.openGameWithoutGrant();
  expect(r.hostAllowed).toBe(false);
  expect(r.apiAllowed).toBe(false);
  expect(r.nativeAvatarAllowed).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/member-shell/tests/proposta/p1-13.test.ts` depois de registrar `assertP113` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-13 ferramentas livres, arquipélago e fronteiras do jogo`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. URL direta de jogo sem grant é negada.
2. Direta concede jogo nos dois perfis selecionados.
3. Fim da base não apaga quarto.
4. Vaga institucional futura sem adicional não recebe jogo.
5. Pacote não importa UI/sessão interna da plataforma.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-14"></a>

### P1-14 · Ajuda familiar, recados e moderação Sistema Zero

**Responsável:** Members + Helpdesk + Hub + Messaging. **Depende de:** `P1-02`, `P1-03`, `P1-11`

**Cobertura:** R12 · R50 · R51 · R54 · R57 · R78 · R79 · R94 · R95; E14/E15; T12/T19/T27/T36.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/application/teacher-threads/teacher-threads.service.ts` | Alterar arquivo existente na main |
| `packages/helpdesk/src/interfaces/http/routes/customer-tickets.routes.ts` | Alterar arquivo existente na main |
| `packages/hub/src/interfaces/http/routes/moderation.routes.ts` | Alterar arquivo existente na main |
| `packages/members/src/domain/support-routing/support-route.ts` | Criar arquivo alvo (ausente na main) |
| `packages/core/src/support-routing/index.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/ajuda/page.tsx` | Alterar arquivo existente na main |
| `packages/members/tests/proposta/p1-14.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** SupportSubject, HelpRoute e HelpRoutingDecision: atividade→origem; geral sem vínculos→Sistema Zero; com vínculos e sem principal válida→route_pending privado. Regras institucionais são schemas/políticas testadas, ativadas na fase 2.

**Implementação e invariantes:** Unificar entrada Preciso de ajuda com referência confiável de aula/atividade/oficina e responsável familiar visível. Atendimento formal adulto fica no Helpdesk; recado pedagógico contextual fica no Members; não criar terceira caixa de mensagens. Famílias diretas sem vínculos falam com SZ. Financeiro, privacidade e denúncia protegida independem de perfil/plano; denunciado não recebe denúncia por padrão. Moderar espaços próprios SZ com consentimento e alternativa privada para atividade que dispensar publicação. Preparar destino institucional sem gerar destinatário inexistente; prazo e responsável de triagem constam do runbook.

**Persistência, efeitos e migração:** Ampliar threads com owner/contexto, histórico de roteamento e ACL de guardiões. Helpdesk conserva tickets formais e trilha protegida; Hub conserva moderação do espaço, não da instituição principal.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP114 = {
  openProtectedTicketBeforeProfile(): Promise<{created:boolean; childProfileRequired:boolean; sentToAccused:boolean}>
}

export async function assertP114(sut: ProbeP114) {
  const r = await sut.openProtectedTicketBeforeProfile();
  expect(r.created).toBe(true);
  expect(r.childProfileRequired).toBe(false);
  expect(r.sentToAccused).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-14.test.ts` depois de registrar `assertP114` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-14 ajuda familiar, recados e moderação sistema zero`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Financeiro disponível antes do primeiro perfil.
2. Criança não altera destinatário no payload.
3. Guardião autorizado lê ajuda pedagógica.
4. Denúncia contra guardião não é enviada a ele.
5. Thread privada não vira publicação de comunidade.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-15"></a>

### P1-15 · Montador e player de oficinas oficiais em dois modos

**Responsável:** Members/live + Admin + member-shell. **Depende de:** `P1-10`, `P1-11`, `P1-12`

**Cobertura:** R04 · R62 · R63 · R65 · R66 · R68 · R70 · R71 · R72 · R73 · R83 · R85 · R87 · R96; E17; T09/T21/T24/T25/T30/T31/T32/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/core/src/live/contracts.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/live/live.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/live/live-workspace.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/live/workshop-content-plan.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/member-shell/src/components/live/live-classroom.tsx` | Alterar arquivo existente na main |
| `packages/admin/src/lib/live-schedule.ts` | Alterar arquivo existente na main |
| `packages/members/tests/proposta/p1-15.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** WorkshopOwner, WorkshopOffering, WorkshopPresentation, WorkshopEnrollment, WorkshopLearningUnit e WorkshopOccurrenceContentPlan; mesma matrícula/item conserva trabalho entre encontros.

**Implementação e invariantes:** Substituir modelo que exige curso live por fonte de curso publicado ou atividade da biblioteca; não criar curso artificial por oficina. Mapear cada encontro para aulas/partes/etapas e requisitos de mídia convertidos por política aprovada. Online troca vídeo gravado por palco; presencial remove mídia e prioriza tablet com layout adaptativo conforme tarefa, sem obrigação de coluna única. Presencial não solicita câmera/microfone e inicia mesmo sem mediaReady. Ingresso abre somente o conteúdo dos encontros adquiridos, nunca o curso inteiro. Como live não teve uso, substituir tabelas/API internas obsoletas de forma coerente, sem leitor antigo paralelo.

**Persistência, efeitos e migração:** Members/live: offerings, occurrences, occurrence_content_plans, enrollments e learning_units; autor único da agenda/workspace. Remover LiveProgram/caminhos mortos sem adaptar dados de uso inexistente.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP115 = {
  startOnsiteWithoutMedia(): Promise<{started:boolean; mediaTokenCreated:boolean; sourceCourseDuplicated:boolean}>
}

export async function assertP115(sut: ProbeP115) {
  const r = await sut.startOnsiteWithoutMedia();
  expect(r.started).toBe(true);
  expect(r.mediaTokenCreated).toBe(false);
  expect(r.sourceCourseDuplicated).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-15.test.ts` depois de registrar `assertP115` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-15 montador e player de oficinas oficiais em dois modos`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Curso gravado vira oficina sem duplicação no catálogo.
2. Ingresso de um encontro não abre outras aulas.
3. Presencial inicia sem token de vídeo.
4. Trabalho do encontro anterior retoma no mesmo item.
5. Tablet retrato/paisagem e teclado virtual preservam atividade.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-16"></a>

### P1-16 · Ingressos, confirmação e grupos exclusivos oficiais

**Responsável:** Members + Auth + Funnel + Payments. **Depende de:** `P1-02`, `P1-05`, `P1-07`, `P1-15`

**Cobertura:** R19 · R20 · R27 · R35 · R36 · R40 · R70 · R83 · R84 · R87 · R88; E18/E02/E08/E10; T03/T04/T13/T15/T22/T30/T32/T33.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/application/live/official-workshop-booking.service.ts` | Criar arquivo alvo (ausente na main) |
| `packages/members/src/domain/live/group-booking.ts` | Criar arquivo alvo (ausente na main) |
| `packages/auth/src/application/profiles/profile-admission.service.ts` | Alterar arquivo existente na main |
| `packages/funnel/src/server/official-workshop-checkout.ts` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/oficinas/page.tsx` | Alterar arquivo existente na main |
| `packages/members/tests/proposta/p1-16.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** GroupBooking e GroupInvitation; claim reservado→admissão Auth pending→participação/licença Members→Auth ready, mesma operationId. Pagador financeiro não é guardião dos convidados.

**Implementação e invariantes:** Oficial online 89,90/criança, 6–8; grupo exclusivo 699/grupo até oito, sem mínimo seis compradores; presencial referência 69,90, 12–20 e cotação local antes de pagar. Reservar capacidade por ocorrência e impedir venda individual nas mesmas vagas do grupo exclusivo. Confirmar até 72h antes; venda tardia só em turma já confirmada. Se não formar, devolução integral ou alternativa escolhida. Após confirmar, menor contagem não cancela os demais. Convite de convidado exige guardião próprio; uma única compra de grupo, sem multiplicar preço por criança. Substituições só antes do início do conjunto comprado. Cancelar futuro devolve preço líquido alocado sem reprecificar encontros passados; criança retirada não gera reembolso integral do grupo.

**Persistência, efeitos e migração:** Members: official_bookings, occurrence_slots, group_bookings, invitations e participant_operations; Auth só identidade/guarda. Convites opacos/hash, geração, expiração, claiming state; matrícula estabilizada sem dependência circular de compra.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP116 = {
  acceptInviteAfterSetStarted(): Promise<{accepted:boolean; chargedGroupCents:number; payerBecameGuardian:boolean}>
}

export async function assertP116(sut: ProbeP116) {
  const r = await sut.acceptInviteAfterSetStarted();
  expect(r.accepted).toBe(false);
  expect(r.chargedGroupCents).toBe(69900);
  expect(r.payerBecameGuardian).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-16.test.ts` depois de registrar `assertP116` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-16 ingressos, confirmação e grupos exclusivos oficiais`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Dois aceites concorrem pela última vaga.
2. Grupo de oito cobra 699 uma vez.
3. Não formado devolve sem voucher obrigatório.
4. Conjunto já iniciado não aceita troca entre encontros.
5. Admissão sem assinatura recupera após queda.
6. Grupo paga sem ganhar guarda de outra criança.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-17"></a>

### P1-17 · Mídia oficial, supervisão, gravação e limites

**Responsável:** Members/live + live-supervisor + live-recorder. **Depende de:** `P1-15`, `P1-16`, `P1-14`

**Cobertura:** R35 · R52 · R53 · R54 · R63 · R68 · R73 · R84 · R87 · R96; E17/E18/E15; T19/T20/T21/T25/T30/T32/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/members/src/application/live/live.service.ts` | Alterar arquivo existente na main |
| `packages/members/src/application/live/live-materials.service.ts` | Alterar arquivo existente na main |
| `packages/live-supervisor/src/index.ts` | Alterar arquivo existente na main |
| `packages/live-recorder/src/server.ts` | Alterar arquivo existente na main |
| `packages/live-recorder/src/recording-job.ts` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/live/live-media-panel.tsx` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/live/live-recording-stage.tsx` | Alterar arquivo existente na main |
| `packages/core/src/live/contracts.ts` | Alterar arquivo existente na main |
| `packages/members/tests/proposta/p1-17.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Autorização de mídia depende de ocorrência aberta, participação, guardião, política e sessão efetiva; revogação tem confirmação do provedor. Uma conexão de mídia de criança por ocorrência.

**Implementação e invariantes:** Qualificar oficial online oito e presencial vinte, supervisão e até quatro educadores conforme operação. Handoff/rejoin revoga conexão antiga; salvar independe do término da mídia. Gravação começa desligada e exige consentimentos específicos; revogação remove a fonte ativa no SFU, não apenas token novo. Replay não está incluído por padrão. Materiais liberam após confirmação e continuidade conta 30/90 dias após último encontro comprado. Contabilizar tempo de preparo e transmissão em janela aceita; waiting/preflight não abre SFU ilimitado. Presencial jamais cria sala de vídeo. Adaptar Python/executor ao runtime alvo sem preservar protocolo que nunca serviu usuário.

**Persistência, efeitos e migração:** Estados de consentimento e mídia append-only por ocorrência; leases e checkpoints no workspace canônico. Homologação real de SFU/TURN/gravação, não apenas SDK mockado.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP117 = {
  revokeConnectedParticipant(): Promise<{sfuStillConnected:boolean; projectSaved:boolean; replayGranted:boolean}>
}

export async function assertP117(sut: ProbeP117) {
  const r = await sut.revokeConnectedParticipant();
  expect(r.sfuStillConnected).toBe(false);
  expect(r.projectSaved).toBe(true);
  expect(r.replayGranted).toBe(false);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/members/tests/proposta/p1-17.test.ts` depois de registrar `assertP117` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-17 mídia oficial, supervisão, gravação e limites`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Revogação remove publisher já conectado.
2. Duas abas não mantêm duas conexões efetivas.
3. Fim da mídia não perde autosave.
4. Presencial não chama SFU.
5. Sem consentimento não produz gravação.
6. Replay não aparece como benefício automático.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-18"></a>

### P1-18 · Oferta familiar, compra e área dos responsáveis completa

**Responsável:** Funnel + Kids + design + produto. **Depende de:** `P1-06`, `P1-08`, `P1-09`, `P1-13`, `P1-14`, `P1-16`, `P1-17`

**Cobertura:** R20 · R28 · R29 · R31 · R32 · R34 · R35 · R36 · R38 · R45 · R57 · R69 · R70 · R74 · R80 · R81 · R88 · R94 · R96; E08/E09/E12/E16/E19/E20; T02/T13/T14/T16/T23/T26/T29/T34/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/funnel/src/pages/familias/index.astro` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/src/pages/bibliotecas/index.astro` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/src/pages/oficinas/index.astro` | Criar arquivo alvo (ausente na main) |
| `packages/funnel/src/content/legal/termos-comunidade-kids.ts` | Alterar arquivo existente na main |
| `packages/community-kids/src/app/pais/page.tsx` | Alterar arquivo existente na main |
| `packages/community-kids/src/app/pais/acompanhamento/page.tsx` | Alterar arquivo existente na main |
| `packages/community-kids/src/app/pais/conta/page.tsx` | Alterar arquivo existente na main |
| `packages/member-shell/src/components/family/family-overview.tsx` | Criar arquivo alvo (ausente na main) |
| `packages/community-kids/src/app/pais/_components/parent-shell.tsx` | Alterar arquivo existente na main |
| `packages/ui/src/tokens/palettes.ts` | Alterar arquivo existente na main |
| `packages/ui/src/tokens/recipe.ts` | Alterar arquivo existente na main |
| `packages/funnel/tests/proposta/p1-18.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** BFF do Kids resolve ator familiar e usa APIs dos donos. Cartões/preços são projeções da quote Catalog; CTA leva a componente/termos correspondentes. Responsáveis continuam no Kids /pais.

**Implementação e invariantes:** Entregar páginas de venda, comparação incluído/avulso, checkout, confirmação, indicação de pendência, seleção de perfis, convites de guardiões, acompanhamento factual, ajuda, compras/notas, renovação, cancelamento e exportação. Explicar o catálogo ampliável e a cobertura completa das bibliotecas contratadas, jogo incluído no direto, oficinas separadas e avatar/quarto nativos. Recursos domésticos de orientação aos pais permanecem; área dos responsáveis não é área de aluno adulto. Jornada 5–17 informa apoio/adequação. Copy fala de criar e praticar, sem garantia de habilidade, diagnóstico ou encontro semanal obrigatório. Medir funil por eventos sem conteúdo privado de crianças. Aplicar o catálogo visual inventariado em P1-01 e V01–V12; cada tela Kids/pais herda a identidade de seu espaço, com acabamento e uso real aprovados antes do gate F1.

**Persistência, efeitos e migração:** Estados da compra recuperados no servidor; frontend não armazena CPF ou conteúdo privado em analytics. Preferências/consentimentos versionados no Auth.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP118 = {
  completeFamilyPurchaseFromOffer(): Promise<{displayedCents:number; chargedCents:number; parentsAreaReachable:boolean}>
}

export async function assertP118(sut: ProbeP118) {
  const r = await sut.completeFamilyPurchaseFromOffer();
  expect(r.displayedCents).toBe(r.chargedCents);
  expect(r.parentsAreaReachable).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/funnel/tests/proposta/p1-18.test.ts` depois de registrar `assertP118` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-18 oferta familiar, compra e área dos responsáveis completa`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Valor do cartão coincide com checkout e contrato.
2. Responsável sem perfil resolve financeiro.
3. Terceiro perfil mostra extra antes de cobrar.
4. Assinatura não aparenta incluir oficinas/bibliotecas.
5. Navegação por teclado e leitor de tela em erro/pagamento pendente.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-19"></a>

### P1-19 · Produzir e publicar o conteúdo vendido às famílias

**Responsável:** Pedagogia + produção + revisão + operação. **Depende de:** `P1-10`, `P1-11`, `P1-15`

**Cobertura:** R01 · R02 · R03 · R04 · R10 · R12 · R58 · R65 · R73 · R81 · R86 · R87; E05/E16; T08/T11/T24/T25/T29/T31.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/familias-e-escolas/proposta-recomendada/bibliotecas.py` | Referência documental da proposta; fora da main analisada |
| `packages/members/scripts/publish-course.ts` | Alterar arquivo existente na main |
| `docs/conteudo/fase-1/matriz-editorial.json` | Criar arquivo alvo (ausente na main) |
| `docs/conteudo/fase-1/aceites.md` | Criar arquivo alvo (ausente na main) |
| `tests/proposta/p1-19.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Cada brief ganha activityId/publicationRevisionId, variantes, materiais, ensaio e aprovação. Manifesto comercial usa apenas publicações aptas ao catálogo familiar; material profissional não é copiado ao doméstico.

**Implementação e invariantes:** Transformar os doze briefs em conteúdo completo; liberar no catálogo doméstico apenas variantes e guias qualificados para a família. Produzir adequações/apoios para idades ofertadas, soluções, cenários, minijogos e alternativas sem IA ou social. Conferir completude da Jornada anunciada, fontes das oficinas que serão vendidas e materiais de orientação aos responsáveis. Cursos e bibliotecas podem ser construídos em paralelo à engenharia, com publicação antes da venda. Os doze exemplos não são teto da licença e não há frequência futura prometida. Uma faixa etária não pode ser anunciada sem cobertura/apoio editorial aprovados.

**Persistência, efeitos e migração:** Manifesto editorial versionado e ativos privados/licenciados. Publicar pelo protocolo preview/view/approve/resume do Members, não seed direto em banco; registrar versão/hash/ambiente.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP119 = {
  auditFamilyCatalog(): Promise<{soldWithoutPublishedContent:number; missingDomesticGuides:number; briefsReviewed:number}>
}

export async function assertP119(sut: ProbeP119) {
  const r = await sut.auditFamilyCatalog();
  expect(r.soldWithoutPublishedContent).toBe(0);
  expect(r.missingDomesticGuides).toBe(0);
  expect(r.briefsReviewed).toBe(12);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p1-19.test.ts` depois de registrar `assertP119` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-19 produzir e publicar o conteúdo vendido às famílias`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Cada atividade oferecida possui solução e partida real.
2. Doméstica não depende de validação profissional indisponível.
3. Roteiro de oficina funciona presencial e online.
4. Tablet físico executa o baseline e a solução.
5. Brief sem publicação não aparece como atividade disponível.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-20"></a>

### P1-20 · Migração familiar, controles, privacidade e operação

**Responsável:** Engenharia + segurança + operação. **Depende de:** `P1-03`, `P1-06`, `P1-07`, `P1-08`, `P1-09`, `P1-12`, `P1-14`, `P1-17`

**Cobertura:** R35 · R39 · R40 · R46 · R47 · R52 · R53 · R54 · R55 · R56 · R57 · R59 · R60 · R93 · R95 · R96; E00/E01/E02/E10/E14/E15; T01/T03/T10/T13/T15/T16/T19/T20/T27/T34/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `packages/auth/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/members/src/infrastructure/persistence/drizzle/schema.ts` | Alterar arquivo existente na main |
| `packages/api-gateway/gateway.config.ts` | Alterar arquivo existente na main |
| `.github/workflows/ci.yml` | Alterar arquivo existente na main |
| `.github/workflows/deploy-production.yml` | Alterar arquivo existente na main |
| `.railway/variables.ts` | Alterar arquivo existente na main |
| `docs/implantacao/fase-1/runbook.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-1/dados-retencao.md` | Criar arquivo alvo (ausente na main) |
| `packages/auth/tests/proposta/p1-20.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Operations/outbox/inbox existentes, correlationId, auditActorId e versões de autorização. Gates por capacidade e audiência preservam autosave e direitos já comprados.

**Implementação e invariantes:** Ensaiar expansão/backfill/troca/restrição para família produtiva com contagens, amostras e retomada. Definir retenção por categoria, exportação, exclusão e restauração com tombstones. Controle de tempo distingue aula/criação/jogo e sempre permite salvar; IA fica desligada sem política/quota configurada, negativa parental vence. Medir filas, pagamento sem direito, estorno desconhecido, obrigação fiscal, salvamento e custos. Estabelecer escalonamento, severidade, horário/prazo efetivamente ofertado e responsáveis. Testar queda de serviços/worker/R2/executor e backup real. Recursos sem uso recebem substituição limpa; não criar migração de usuário inexistente nem eliminar dados compartilhados produtivos.

**Persistência, efeitos e migração:** Migrações geradas por pacote/journal real, sem números futuros. Banco de teste isolado, dry run e checkpoint. Sem dual writer concorrente de concessão; reversão por compatibilidade de leitor e compensação, nunca DROP de dado produtivo.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP120 = {
  restoreDeletedProfileBackup(): Promise<{profileResurrected:boolean; financialHistoryPreserved:boolean}>
}

export async function assertP120(sut: ProbeP120) {
  const r = await sut.restoreDeletedProfileBackup();
  expect(r.profileResurrected).toBe(false);
  expect(r.financialHistoryPreserved).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test packages/auth/tests/proposta/p1-20.test.ts` depois de registrar `assertP120` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-20 migração familiar, controles, privacidade e operação`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Backfill repetido não muda IDs ou saldo.
2. Restauração não ressuscita dado excluído.
3. Flag de vendas desligada mantém exportação contratada.
4. Tempo esgotado permite salvar.
5. Nenhuma credencial real de produção aparece em teste.
6. Suíte de banco ignorada bloqueia aceite de integração.
7. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

<a id="p1-21"></a>

### P1-21 · Homologar e implantar a oferta familiar inteira

**Responsável:** Direção + QA + engenharia + financeiro + pedagogia. **Depende de:** `P1-18`, `P1-19`, `P1-20`

**Cobertura:** R04 · R57 · R58 · R59 · R60 · R74 · R76 · R93 · R96; E16; T01/T02/T03/T04/T08/T09/T10/T11/T13/T14/T15/T16/T17/T19/T20/T21/T22/T23/T24/T25/T26/T27/T28/T29/T30/T31/T32/T33/T34/T36/T37.

**Arquivos e responsabilidades.** Caminhos relativos à raiz; a classificação é da main congelada, não da staging. Um arquivo alvo pode ter sido criado por tarefa anterior deste conjunto: nesse caso ampliá-lo, sem duplicar o módulo. As responsabilidades descritas abaixo delimitam a alteração; diretórios compartilhados não autorizam reescrita geral.

| Caminho | Ação na execução |
|---|---|
| `docs/implantacao/fase-1/aceite.md` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-1/publicacao.json` | Criar arquivo alvo (ausente na main) |
| `docs/implantacao/fase-1/rollback.md` | Criar arquivo alvo (ausente na main) |
| `.github/workflows/deploy-production.yml` | Alterar arquivo existente na main |
| `.railway/services/members.json` | Alterar arquivo existente na main |
| `tests/proposta/p1-21.test.ts` | Criar contrato de teste e suíte desta tarefa; ligar a operações reais |

**Interfaces consumidas/produzidas:** Gate F1 exige G0/G2/G3/G4/G5/G6/G7 nos recortes familiares. G1 e pacotes de organizador institucional não bloqueiam F1; não podem estar publicamente à venda como prontos.

**Implementação e invariantes:** Executar jornada real oferta→compra→admissão→criação→ajuda→nota→troca/cancelamento→continuidade/exportação, com bolsa SZ, terceiro perfil, biblioteca independente, oficina individual/grupo e pagamento interno. Qualificar oficial online8/presencial20 e tablets físicos. Revisar preços por hipóteses e medição antes de publicar. Promover SHA main com CI e plano de deploy aprovados; Auth/Members na onda coordenada exigida; publicar conteúdo e bundle do jogo por canal próprio. Smoke público com contas sintéticas e verificação de negócio sem mensagens/cobranças reais não autorizadas. Reverter vendas/novos inícios por capacidade se necessário, preservando direito e projeto.

**Persistência, efeitos e migração:** Registro de aceite com evidência real por cenário, sem testes skipped tratados como sucesso. Publicação de catálogo/ofertas só após os gates financeiros, editoriais e operacionais.

**Passos de implementação, revisão e prova:**

- [ ] **1. Preparar o caso que falha.** Ler os capítulos e contratos citados na matriz; escrever no arquivo de teste abaixo o cenário principal e os casos de risco listados. O contrato de aceite a seguir define o resultado observável e tipos do probe de teste. Implementar o conector do probe no próprio teste ou fixture local do pacote, chamando HTTP/casos de uso reais e consultando os estados persistidos; não devolver objetos fixos nem mockar a decisão que se pretende provar.

```typescript
import { expect } from 'bun:test'

export type ProbeP121 = {
  exerciseFamilyWithoutInstitutions(): Promise<{purchase:boolean; scholarship:boolean; workshop:boolean; help:boolean; export:boolean}>
}

export async function assertP121(sut: ProbeP121) {
  const r = await sut.exerciseFamilyWithoutInstitutions();
  expect(Object.values(r).every(Boolean)).toBe(true);
}
```

- [ ] **2. Demonstrar a falha.** Rodar `bun test tests/proposta/p1-21.test.ts` depois de registrar `assertP121` em um teste Bun que forneça o conector. A falha deve corresponder à regra ainda ausente; erro de import/configuração/banco não é evidência suficiente. Cenário de banco/concorrência precisa de PostgreSQL isolado e migrações reais; UI usa Playwright e assertions de comportamento além do probe.
- [ ] **3. Construir o fluxo inteiro.** Implementar as regras e transições acima nos arquivos donos, integrar persistência/portas, expor as APIs da proposta com schemas de runtime e ligar telas/estados/mensagens previstos. Testar expectedVersion, authorizationVersion e operationId nos efeitos que os exigem. Dados inválidos retornam erro da taxonomia canônica; dependência indisponível não concede acesso nem inventa pagamento/conclusão. Alterações de schema incluem migração gerada, backfill e relatório quando houver dado produtivo.
- [ ] **4. Executar os casos de aceite.** Rodar o teste específico, suítes dos pacotes afetados, typecheck, lint e build se a tarefa mudar UI. Recolher resultado/ambiente/hash e confirmar os cenários abaixo. Falha de integração ou teste ignorado mantém a tarefa aberta.
- [ ] **5. Revisar operação e interface.** Conferir permissionamento, estados vazio/pendente/erro/retomada, concorrência, logs sem dado sensível, métrica/alerta e recuperação dos efeitos externos desta tarefa. Anexar evidência à matriz, documentação e migrações correspondentes. O dono do domínio revisa código e o responsável de produto/pedagogia/financeiro aceita a regra quando aplicável.
- [ ] **6. Fechar unidade revisável.** Criar commit/PR apenas com arquivos desta tarefa e os arquivos de contrato compartilhado necessários, sem incluir alterações de terceiros. Mensagem sugerida: `feat: p1-21 homologar e implantar a oferta familiar inteira`. Merge/deploy seguem o fluxo autorizado do repositório; um commit isolado não libera venda.

**Cenários obrigatórios:**

1. Todos os caminhos da família funcionam sem Institutions disponível.
2. CPF automatizado e refund conciliado.
3. Conteúdo e direitos correspondem à oferta pública.
4. Modalidades oficiais têm capacidade própria comprovada.
5. Registros de smoke identificam SHA, ambiente, versão, responsável e data.
6. V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

**Saída e retomada:** tarefa pronta somente com os cenários provados e o fluxo utilizável no ambiente de homologação. Em interrupção, persistir checkpoint/operationId e retomar pela mesma chave; compensar efeitos externos confirmados. Se for tarefa editorial/operacional, o artefato versionado e seu ensaio são a entrega, sem criar endpoint ou tabela apenas para cumprir o probe. Nunca marcar como implementado com base neste plano.

## Verificação técnica executável da fase 1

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
bun run --filter @sistemazero/auth check
bun run --filter @sistemazero/members typecheck
bun run --filter @sistemazero/catalog typecheck
bun run --filter @sistemazero/payments typecheck
bun run --filter @sistemazero/fiscal typecheck
```

No diretório `packages/community-kids`, usar `bun run e2e:smoke` e `bun run e2e:lesson-layout` para fixtures locais; adicionar os E2E da fase à configuração correspondente. Esses E2E locais não substituem fluxo integrado contra serviços/DB reais nem tablets físicos. `packages/community/playwright.config.ts` também exige origem local sintética. Nunca apontar fixture/parity para cliente real.

**Banco real:** configurar explicitamente as variáveis exigidas pelas suítes, incluindo `MEMBER_COMMERCE_TEST_DATABASE_URL`, `CATALOG_SEED_TEST_DATABASE_URL`, `TEST_DATABASE_URL` e as variáveis específicas indicadas nos testes Auth/Members. Conferir ambiente por pacote; não herdar fallback silencioso de banco. Rodar migrações reais com `db:generate`/`db:migrate` dos pacotes alterados, validar diffs, journal e dry run. Na execução, selecionar migrações pela lista gerada no PR; nenhum número futuro é fixado aqui.

**Integrações externas:** homologação fiscal e de cobrança usa credenciais/ambiente explicitamente separados; suíte comum não executa spikes ou scripts de emissão/cobrança reais. Mídia precisa confirmar SFU/TURN/revogação ativa e custos. Certificado fiscal expirado ou ausência de credencial deixa gate bloqueado; build verde não homologa provedor.

**UI/acessibilidade:** estados loading/vazio/pendente/erro/recuperação, foco e navegação por teclado, leitura de labels/erros, contraste, zoom, touch e alternativa ao arraste. Coletar capturas de desktop/tablet/celular e ensaio físico dos contextos presenciais. Segurança inclui JWT ainda válido após revogação, IDOR, enumeração, arquivo/export e tenant cruzado.

**Evidência mínima:** comando, commit, ambiente, data UTC, responsável, resumo do caso, saída/artefato privado, resultado e skips. Grupo T é escopo de comportamento, não nome de um teste já existente. Só marcar R como concluído quando todas as tarefas/recortes desse requisito liberados até esta fase estiverem comprovados.

## Implantação, operação e aceite F1

1. **Fechar prontidão:** P1-21 reúne produto, engenharia, QA, financeiro, pedagogia e operação. Conferir conteúdo/publicações, preços aprovados, suporte, formação, contratos, licença/capacidade, privacidade e métricas. Exigir V01–V12, comparação visual por espaço e aceite de acabamento/UX em desktop/tablet/celular. Zero P0/P1 aberto em dinheiro, isolamento, custódia, execução, salvamento ou fluxo visual essencial. Risco material não é escondido por flag.
2. **Ensaiar a onda:** backup e recuperação, migrações idempotentes, variáveis/certificados/segredos, matriz de produtores/consumidores e plano de retorno. Para produtivo, publicar leitores compatíveis antes de writers; para live/jogo/Python ainda sem uso, substituir o modelo de forma única e remover o caminho velho, preservando dependências compartilhadas. Auth/Members coordenados conforme regra canônica.
3. **Promover código:** PR/CI aprovados e SHA main exato. Seguir `.railway/` e o workflow `deploy-production.yml`; novo serviço e mudanças de infraestrutura exigem plano explícito, sem burlar a lista de serviços/variáveis. Essa etapa só é executada quando a implantação estiver autorizada no trabalho de implementação, não por abrir este documento.
4. **Publicar conteúdo e ofertas:** usar `packages/members/scripts/publish-course.ts` com arquivo JSON de ação `preview/view/approve/cancel/resume`, versão/hash/ambiente. Publicar catálogo/termos/preços aprovados. Não considerar seed equivalente a publicação editorial. Quando jogo mudar, preparar/enviar/promover bundle no canal `estavel` pelo script `packages/arquipelago/scripts/publicar.ts`, com plano real gerado e versão existente, depois de qualificação do host/API.
5. **Verificar o ambiente publicado:** health/readiness e smoke de negócio por todos os papéis/fluxos afetados, sem mensagens externas ou compras reais não autorizadas. Conferir domínio, versão de serviço, conteúdo e bundle. Operação tem alerta e fila com responsável; medir erros/direitos/dinheiro/salvamento/mídia desde a abertura.
6. **Ativar o público:** somente após aceite integral do recorte. Implantação controlada pode ordenar ondas/organizações, mas não vender versão incompleta como produto final. Confirmar primeira utilização acompanhada sem depender de intervenção em banco.
7. **Reverter com preservação:** se gate falhar, fechar novas vendas/ativações/inícios da capacidade afetada, manter leitura/salvamento/export e obrigações pagas, revogar mídia insegura e compensar financeiramente efeitos confirmados. Voltar à imagem compatível sem DROP/downgrade destrutivo; filas reprocessam a mesma operação, sem repetir cobrança/refund/publicação.
8. **Registrar passagem:** preencher `docs/implantacao/fase-1/aceite.md` e os registros de publicação da tarefa de gate, ligar PRs/migrações/testes/conteúdo aos requisitos e nomear mantenedores. Falha em outro público provoca regressão bloqueante, não aceite isolado desta fase.

**Riscos que bloqueiam a liberação:** capacidade/credencial fiscal não homologada; saldo ou estorno incerto sem controle; falta de conteúdo anunciado; formação ausente; mídia sem revogação; tenant/perfil cruzado; salvamento sem recuperação; acesso adulto produtivo removido sem solução; preço divergente; suporte sem destino. O tratamento já está nas tarefas — não é trabalho opcional de F4.

**Entrega desta fase:** código, contratos, schemas/migrações, interfaces, conteúdo/material de formação, termos/ofertas/tabela, operação/runbooks/monitoramento, implantação e provas de saída. [Voltar ao índice e matriz](2026-11-29-implantacao-por-publico.md).
