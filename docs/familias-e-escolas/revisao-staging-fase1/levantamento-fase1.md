# Levantamento da staging para a fase 1 completa

Este adendo compara a implementação dos lotes 1–19 com as 21 tarefas da nova fase 1 familiar. A referência de revisão dos lotes 18/19 é `becc5f75f6099e5795555d1204afce04ca7bf6c6`; o SHA de integração mais recente e as provas das correções constam do relatório da revisão. O arquivo `matriz-fase1.json` registra o HEAD consultado durante a geração. Arquivos novos das correções são identificados no mesmo conjunto revisado. Presença de código não significa comportamento homologado em produção.

A base tem mecanismos úteis de identidade, cobrança, controles, aprendizagem e comunidade. A nova proposta exige mudar contratos centrais; não é suficiente completar os 13 lotes restantes da proposta antiga. Nenhuma das 21 tarefas é declarada concluída por esta auditoria. As correções 009 e 001, por exemplo, melhoram a segurança da base, mas não entregam respectivamente a razão de crédito parcial ou a família com múltiplos responsáveis.

## Fontes e precedência

1. Decisões da direção nesta conversa, incluindo o uso de staging para este levantamento.
2. [Proposta técnica 1.5](../proposta-tecnica/README.md), comercial 7 e configuração de [preços e hipóteses](../proposta-recomendada/precificacao.py).
3. [Plano completo da fase 1](../../superpowers/plans/2026-11-29-fase-1-familias.md) e [matriz original](../planos-implementacao/matriz.json), baseados na main `7fe1073a8f918782aa55369b885a5bfe5d4441fe`.
4. Código da staging e correções desta revisão, examinados como base de reaproveitamento.

O plano original continua histórico e não foi reescrito para parecer que já analisava staging. Este levantamento é o complemento de execução: onde o plano diz inventariar somente main, a nova autorização exige conferir também staging corrigida e preservar os direitos efetivamente produtivos. A documentação de lotes antigos permanece como descrição daquele trabalho, sem prevalecer sobre os contratos atuais.

A [consulta final da main](atualizacao-main.md) registra a entrega LG07 posterior à referência original: 27 caminhos alterados, 21 já equivalentes na staging e 6 diferenças de configuração/documentação. Os arquivos de execução observados já coincidem. P1-01 reconcilia os registros e confirma novamente os SHAs antes da implantação, preservando as alterações de ambas as frentes.

## Decisões que mudam a implementação

| Tema | Direção para a fase 1 |
|---|---|
| Família | Entidade durável, criança com mesmo perfil e vários responsáveis autorizados; não é família de refresh token. |
| Acesso | Grants positivos por fonte/recurso/ação/contexto; união de fontes e direitos históricos comprovados. |
| Direta | 97/mês ou 970 antecipado por 12 meses; dois perfis selecionados, ferramentas livres e jogo incluídos. |
| Adicionais | Biblioteca completa dinâmica por acervo; perfis extras e demais produtos por unidade/vigência definida; não duplicar algo já incluído. |
| Avatar/quarto | Recursos nativos, sem produto avulso. |
| Biblioteca | Criança constrói/completa/adapta e depois joga; não é uma lista renomeada de aulas. |
| Bolsa | Programa próprio SZ independente de instituição; não cortesia automática por 20 pagantes. |
| Oficinas | Compra separada; fonte publicada do SZ; montador não duplica curso; online computador primeiro, presencial tablet primeiro com layout adaptativo. |
| Capacidade | Oficial online 6–8, exclusivo até 8, oficial presencial 12–20; institucional/classroom até 40 em fases 2/3, sem aumentar todo teto indiscriminadamente. |
| Atendimento | Famílias diretas sem vínculos institucionais são atendidas pelo SZ; o esquema já prepara origem de atividade e principal por perfil, com canais protegidos. |
| Áreas | Responsáveis ficam em `/pais` no Kids; portal institucional é community e amadurece na fase 2; retirada do aluno adulto só após inventário/acordo. |
| Conteúdo | Tudo o que se vende nesta fase é publicado/qualificado antes da venda. Fase 4 expande, não termina obrigação pendente. |
| Qualidade | Identidade por espaço, V01–V12, acessibilidade, acabamento e dispositivos reais são aceites de produto. |

Todos os valores acima são hipóteses da tabela comercial, sujeitos ao aceite por custo medido antes da venda; este levantamento não ativa preço ou cobrança.

## Arquitetura de reaproveitamento

```mermaid
flowchart LR
  F[Oferta e responsáveis] --> C[Quote e snapshot por componente]
  C --> P[Payments: captura, crédito e devolução]
  C --> M[Members: operação e grants por fonte]
  P --> FI[Fiscal: obrigação e conciliação]
  M --> A[Auth: família, guarda e admissão]
  M --> L[Publicação, tentativa e JourneyExecution]
  L --> T[Ferramentas e projetos por contexto]
  M --> O[Oficinas oficiais e ingressos]
  O --> S[SFU online; presencial sem mídia]
  L --> H[Ajuda e comunidade por origem]
  I[Institutions: reservado às fases 2/3] -. contrato futuro .-> M
```

Members continua dono de direitos/aprendizagem; Catalog de oferta/preço; Funnel de aceitação/checkout; Payments de dinheiro e razão; Fiscal de obrigação/documento; Auth de identidade/guarda; Hub de publicação/moderação; Helpdesk/recados de atendimento. Não criar outro serviço para cada adicional nem acoplar família ao serviço Institutions. Família → compra → uso deve passar com Institutions indisponível.

## Sequência de execução

- Primeiro integrar e homologar as correções da revisão. Não iniciar venda nova sobre achado de segurança/financeiro aberto.
- P1-01 fixa contratos/baseline; P1-02/03 e P1-04 criam identidade/direitos e preço. Editorial P1-19 prepara conteúdo desde o início.
- P1-05/06/07/08 fecham pedido, assinatura, dinheiro e fiscal; P1-09 fecha bolsas independentes.
- P1-10/11/12 entregam biblioteca, execução e projetos. P1-13/14 aplicam isso em jogo/ferramentas/ajuda.
- P1-15/16/17 fecham oficina, ingresso e mídia, apoiados no financeiro e nas publicações anteriores.
- P1-18/19/20 completam experiência, conteúdo e operação; P1-21 homologa e implanta a família inteira.

As dependências exatas continuam em cada tarefa abaixo. Uma divisão em commits menores é permitida; não libera oferta pela metade. Não é necessário esperar escola/clínica para liberar a família, mas todos os aceites familiares são necessários.

## Delta por tarefa

Os caminhos de evidência são existentes na árvore revisada. Os alvos originais indicados como ausentes são arquivos a construir, não erro de localização. Interfaces, requisitos, responsáveis e casos do plano original foram preservados na matriz deste adendo. Os casos são critérios futuros, não testes executados por esta revisão.

### P1-01 · Fixar baseline, contratos e decisões de transição

**Decisão:** Adaptar a fundação e atualizar a referência de execução. **Dono:** Liderança técnica + produto. **Depende de:** início.

**Rastreabilidade:** R55, R56, R57, R59, R60, R76, R93, R96; E00; T01, T13, T20, T34, T37.

**Evidência de código:** `packages/core/src/commerce/index.ts`; `packages/core/src/family-tier/index.ts`; `packages/core/src/learning/index.ts`; `docs/familias-e-escolas/CONTROLE.md`.

**O que há na staging.** A staging contém os lotes 1–19 da proposta antiga, com contratos Core, direitos por matrícula, componentes familiares e um domínio institucional. O plano original continua corretamente documentado contra a main de origem. O CD de staging exige autodeploy nativo desligado em 21 serviços, com consulta real antes de configurar e publicar; a fonte literal de Institutions foi preservada sem deriva no plano. O verificador de texto dos cursos respeita também a fronteira privada de projectExamples.

**Alteração necessária.** Congelar o SHA da staging já corrigida e comparar também a main atual, inventariando alterações de terceiros sem reclassificá-las como implementação desta revisão. Registrar a precedência da proposta técnica 1.5/comercial 7 e das decisões posteriores sobre a documentação antiga. Levar apenas os contratos da fase 1 aos módulos donos do Core; nenhum aplicativo deve importar contratos documentais. Criar inventário de ofertas e dados produtivos por leitura real, quando começar a implementação. Fotografar tokens, shells, fontes, ícones e telas de Kids, responsáveis e portal separadamente.

**Substituição e limite de reaproveitamento.** As instruções antigas de executar o lote 20 em sequência deixam de orientar a nova fase 1. Nenhum lote anterior equivale automaticamente a tarefa concluída da fase 1. A análise de staging deste adendo substitui apenas a ordem antiga de execução, sem apagar sua história.

**Transição e persistência.** Sem escrita em produção. Confirmar a alegação de ausência de uso em oficinas, Arquipélago e Python; proteger seus contratos e dados compartilhados produtivos. Adultos compradores exigem inventário individual na fase 2; responsáveis permanecem no Kids.

**Provas adicionais exigidas.** SHA, hash da proposta, tabela de decisões e inventário de direitos têm dono e data; alterações remotas classificadas; V01–V12 vinculados a telas reais.

**Contrato a cumprir.** Exportar schemas de runtime correspondentes aos contratos propostos a partir de Core; consumidores não importam docs. Registrar commit, hash dos contratos, responsáveis e decisões comerciais.

**Alvos do plano e estado atual:**

- `docs/familias-e-escolas/proposta-tecnica/contratos.ts` — existe; adaptar no módulo dono.
- `packages/core/src/commerce/index.ts` — existe; adaptar no módulo dono.
- `packages/core/src/learning/index.ts` — existe; adaptar no módulo dono.
- `docs/implantacao/fase-1/baseline.md` — ausente; criar conforme contrato.
- `docs/implantacao/fase-1/decisoes.md` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Hash do plano corresponde ao SHA de origem/main consultado.
- Recurso sem uso não recebe trilha legada obrigatória.
- Direito familiar antigo não é reduzido pela classificação nova.
- Mudança na main desde o baseline é classificada antes de codificar.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-02 · Família durável, responsáveis e admissão por fonte

**Decisão:** Construir família durável; adaptar admissão e controles existentes. **Dono:** Auth + Members + experiência de responsáveis. **Depende de:** P1-01.

**Rastreabilidade:** R19, R20, R23, R28, R31, R55, R59, R77, R80, R95; E01, E02; T01, T02, T03, T04, T27, T36.

**Evidência de código:** `packages/auth/src/infrastructure/persistence/drizzle/schema.ts`; `packages/members/src/application/profile-allowance/get-profile-allowance.service.ts`; `packages/members/src/application/parent-controls/parent-controls.service.ts`.

**O que há na staging.** Auth possui contas, perfis e famílias de refresh token. Members resolve capacidade da conta por matrículas e benefícios live. Há admissão e controles parentais, mas isso não constitui uma família com vários guardiões.

**Alteração necessária.** Criar família e vínculos de responsáveis por perfil, distinguindo pagar, consentir, acompanhar e administrar. Reusar a admissão durável para fontes de compra, bolsa e ingresso, com reserva de capacidade. Atualizar consultas, exclusão de conta, consentimentos e BFFs para a guarda atual. Convite opaco, expirável e de uso único; revogação deve afetar sessão aberta. Preparar custódia institucional como contrato futuro, sem exigir Institutions no fluxo familiar.

**Substituição e limite de reaproveitamento.** familyId de refresh é identidade de sessão, nunca chave da família comercial. Limite calculado para uma conta não autoriza copiar posse da criança para cada pagador.

**Transição e persistência.** Expandir tabelas e backfill por IDs reais; preservar profileId e projetos. Não unir famílias só por email/CPF. Uma conta com outro guardião não pode apagar a criança por cascata.

**Provas adicionais exigidas.** Dois responsáveis com permissões diferentes; revogação online; exclusão de comprador; disputa pela última vaga; ingresso oficial sem base; suporte não consente voz em nome do responsável.

**Contrato a cumprir.** Auth publica LearnerIdentity, VerifiedActor e AgeAssuranceDecision; Members recebe a identidade durável e devolve admissão pending/ready por operationId. familyId do produto é distinto da cadeia de refresh tokens.

**Alvos do plano e estado atual:**

- `packages/auth/src/domain/profile/profile.aggregate.ts` — existe; adaptar no módulo dono.
- `packages/auth/src/application/profiles/create-profile.service.ts` — existe; adaptar no módulo dono.
- `packages/auth/src/application/profiles/profile-admission.service.ts` — existe; adaptar no módulo dono.
- `packages/auth/src/infrastructure/persistence/drizzle/user.repository.ts` — existe; adaptar no módulo dono.
- `packages/auth/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.
- `packages/auth/src/domain/family/family-account.ts` — ausente; criar conforme contrato.
- `packages/auth/src/application/guardians/guardian.service.ts` — ausente; criar conforme contrato.
- `packages/core/src/family-identity/index.ts` — ausente; criar conforme contrato.
- `packages/community-kids/src/app/pais/familia/page.tsx` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Dois guardiões aceitam e um é revogado com sessão aberta.
- Excluir o comprador não exclui a criança com outro responsável.
- Dois pedidos concorrem pela última capacidade.
- Ingresso oficial admite perfil sem plano familiar.
- Suporte não liga consentimento de voz pela família.

### P1-03 · Direitos positivos, contexto e recursos nativos

**Decisão:** Substituir a decisão negativa de acesso por grants positivos. **Dono:** Members + Core + Gateway. **Depende de:** P1-01, P1-02.

**Rastreabilidade:** R01, R06, R08, R19, R28, R29, R31, R33, R35, R39, R55, R59, R69, R77, R78, R80, R81; E01, E08, E19; T01, T02, T23, T27, T29.

**Evidência de código:** `packages/core/src/family-tier/index.ts`; `packages/members/src/domain/entitlement/family-tier.ts`; `packages/members/src/domain/entitlement/entitlement.aggregate.ts`; `packages/members/src/domain/entitlement/entitlement-snapshot.ts`; `packages/core/src/parent-controls/index.ts`.

**O que há na staging.** Matrículas guardam fonte, validade e snapshot. O lote 12 fecha recursos apenas para quem tem somente instituição/plano pelo código; qualquer outra matrícula não neutra mantém o degrau completo. Essa regra protege legados, mas não representa os módulos novos.

**Alteração necessária.** Criar grants por fonte, beneficiário, recurso, ação, contexto e intervalo, com união de fontes. Separar licença, guarda, controle parental, pré-requisito pedagógico e continuidade. Migrar os pontos de decisão em Members, Gateway, Hub, ferramentas e jogo para o mesmo resolvedor. Avatar e quarto são nativos do perfil admitido. Implantar 30 dias para continuar editar/testar/jogar/salvar e 90 para consultar/exportar trabalho iniciado; expiração não permite novo início.

**Substituição e limite de reaproveitamento.** Não ampliar familyTier com mais exceções de SKU. Desativar sua autoridade para novas compras após o backfill. A leitura legada deve preservar exclusivamente direitos comprovados, sem transformar qualquer compra de curso em acesso universal novo.

**Transição e persistência.** Conceder fontes legadas determinísticas por matrícula/snapshot, comparar decisões antiga/nova em relatório e tratar divergências antes de ativar. Não reconsultar preço/catálogo atual para inventar direito antigo.

**Provas adicionais exigidas.** Fonte desconhecida negada; uma de duas fontes expira sem cortar a outra; ferramenta em aula não abre criação livre; biblioteca não dá XP/jogo; limites 30/90 com relógio controlado e salvamento preservado.

**Contrato a cumprir.** AccessDecisionPort.decide(actor, profileId, resource: ResourceRef, action: AccessAction): Promise<AccessDecision>. A decisão referencia as fontes e sua versão; não aceita autorização construída pelo browser.

**Alvos do plano e estado atual:**

- `packages/core/src/access-rights/index.ts` — ausente; criar conforme contrato.
- `packages/core/src/learning-context/index.ts` — ausente; criar conforme contrato.
- `packages/members/src/domain/access-rights/access-decision.ts` — ausente; criar conforme contrato.
- `packages/members/src/application/access-rights/access-decision.service.ts` — ausente; criar conforme contrato.
- `packages/members/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.
- `packages/api-gateway/gateway.config.ts` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Fonte desconhecida é negada.
- Duas fontes para jogo, uma termina e outra continua.
- Expiração não apaga quarto ou criação.
- Ferramenta de aula não abre editor livre.
- Bordas exatas dos 30/90 dias, relógio controlado.

### P1-04 · Preço versionado, catálogo e cotações

**Decisão:** Adaptar Catalog e substituir a configuração comercial antiga. **Dono:** Catalog + produto + financeiro. **Depende de:** P1-01.

**Rastreabilidade:** R29, R32, R36, R69, R74, R75, R76, R80, R88, R92; E20, E08, E19; T13, T26, T29, T33, T34.

**Evidência de código:** `packages/catalog/src/domain/offer/offer.aggregate.ts`; `packages/catalog/scripts/catalog-seed-definitions.ts`; `packages/core/src/commerce/index.ts`; `docs/familias-e-escolas/proposta-recomendada/precificacao.py`.

**O que há na staging.** Catálogo de produto/oferta, intervalos, prazo, combos, termos, meios de pagamento, maxProfiles e extraProfiles. O lote 13 cadastrou plano por código mensal/6 meses e perfil extra mensal segundo a proposta anterior.

**Alteração necessária.** Transportar a tabela canônica para configuração runtime versionada, com hash e aceite financeiro. Direta 97/mês ou 970 por 12 meses antecipados, dois perfis selecionados, ferramentas livres e jogo incluídos. Extra 39,90/mês e antecipados 6/12 meses da tabela, alinhados à base. Biblioteca 19,90/mês ou 199/ano por biblioteca até dois perfis, acervo dinâmico; jogo 19,90/199 por perfil fora de uma fonte já inclusa; ferramentas 14,90/149 onde ainda não concedidas. Modelar componentes, beneficiários, termos, fonte de oferta e renovação independentes. Preparar as faixas institucionais sem publicá-las nesta fase.

**Substituição e limite de reaproveitamento.** Seed antigo não define o preço novo. O anual novo é compra antecipada de prazo fixo; não converter automaticamente assinatura anual já adquirida. Não vender adicional incluído nem usar biblioteca como compra de capacidade extra.

**Transição e persistência.** Ofertas novas em vez de alterar snapshots históricos; arquivar venda nova das ofertas substituídas no corte, mantendo leitura/cobrança de contratos em vigor. Preços são hipóteses até medir custo e aprovar a tabela.

**Provas adicionais exigidas.** Uma mesma configuração produz preço público, quote e cobrança; mudança posterior não altera cotação aceita; anual sem autorrenovação; compra duplicada de jogo/ferramentas bloqueada; biblioteca recebe publicações durante a vigência.

**Contrato a cumprir.** Catalog é autoridade de PricingQuoteSnapshot; cada quote identifica tabela/revisão, validade, componentes, unidade, quantidade, períodos, garantia e termos. Exportar schema em Core; UI não calcula cobrança soberana.

**Alvos do plano e estado atual:**

- `packages/catalog/src/domain/product/fulfillment.ts` — existe; adaptar no módulo dono.
- `packages/catalog/src/domain/offer/offer.aggregate.ts` — existe; adaptar no módulo dono.
- `packages/catalog/src/application/get-offer/get-offer.service.ts` — existe; adaptar no módulo dono.
- `packages/catalog/src/domain/pricing/pricing-table.ts` — ausente; criar conforme contrato.
- `packages/catalog/src/application/quote/quote.service.ts` — ausente; criar conforme contrato.
- `packages/catalog/scripts/catalog-seed-definitions.ts` — existe; adaptar no módulo dono.
- `packages/core/src/family-commerce/index.ts` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Editar catálogo depois da cotação não altera aceite já congelado.
- Biblioteca extra não aumenta perfil do plano.
- Plano direto não recomprará jogo ou ferramentas incluídos.
- Anual novo é compra única; assinatura anual antiga não é convertida.
- Alteração de parâmetros muda tabela e quote pelo mesmo valor.

### P1-05 · Checkout misto, snapshot e entrega idempotente

**Decisão:** Ampliar checkout e entrega para pedido por componentes. **Dono:** Funnel + Catalog + Members + Payments. **Depende de:** P1-03, P1-04.

**Rastreabilidade:** R27, R28, R32, R34, R36, R55, R56, R59, R70, R88; E08; T02, T13, T29, T33.

**Evidência de código:** `packages/funnel/src/server/purchased-offer-snapshot.ts`; `packages/funnel/src/server/member-commerce-charge.ts`; `packages/funnel/src/server/member-commerce-store.ts`; `packages/core/src/commerce/index.ts`; `packages/members/src/domain/entitlement/entitlement-snapshot.ts`.

**O que há na staging.** PurchasedOfferSnapshotV1 congela uma oferta, preço, garantia e termos; o funil tem claim idempotente, recuperação e entrega por matrícula. Snapshot da matrícula preserva fulfillment e prazo. Há bons mecanismos a ampliar, sem duplicar um segundo checkout.

**Alteração necessária.** Implementar snapshot V2 por componente: base mensal, biblioteca anual e ocorrência de oficina no mesmo pedido, com termos, validade, beneficiário, alocação líquida e financiamento próprios. Agrupar recorrência apenas quando compatível; reservar capacidade para escolha tardia de perfil. Criar leitura de operação paga/entrega pendente e recuperação por fonte. Financeiro e compra protegida devem funcionar antes de existir criança.

**Substituição e limite de reaproveitamento.** Uma oferta/combo global não pode impor a mesma validade e garantia a todo o pedido. V1 permanece só para compras antigas reais. Snapshot inválido deve abrir pendência operacional, sem regeneração a partir do catálogo atual.

**Transição e persistência.** Parser discriminado V1/V2, índices de unicidade por operação/componente/fonte, entrega idempotente e reconciliação. Compra 100% crédito não gera pagamento externo fictício.

**Provas adicionais exigidas.** Webhook duplicado/fora de ordem não duplica licença; Members indisponível recupera entrega; escolha tardia não recobra; mensal/anual/ocorrência mantêm períodos independentes.

**Contrato a cumprir.** PurchasedOfferSnapshotV2 e FundingAllocation são congelados por componente; checkoutOfferRef é entrada comercial. Payments confirma financiamento; Members materializa licença por order/component/source.

**Alvos do plano e estado atual:**

- `packages/funnel/src/server/purchased-offer-snapshot.ts` — existe; adaptar no módulo dono.
- `packages/funnel/src/server/members-grant.ts` — existe; adaptar no módulo dono.
- `packages/funnel/src/server/member-commerce-store.ts` — existe; adaptar no módulo dono.
- `packages/funnel/src/server/checkout-components.ts` — ausente; criar conforme contrato.
- `packages/core/src/commerce/index.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/commerce/fulfill-purchased-components.service.ts` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Mensal+anual+encontro não compartilham validade artificial.
- Reentrega de webhook produz uma licença.
- Escolha tardia não cobra novamente.
- Pagamento confirmado e Members indisponível recuperam.
- 100% crédito entrega sem pagamento externo fictício.

### P1-06 · Assinatura familiar, extras, trocas e inadimplência

**Decisão:** Adaptar Conta e Planos; substituir a régua de troca antiga. **Dono:** Payments + Funnel + área dos responsáveis. **Depende de:** P1-05.

**Rastreabilidade:** R28, R29, R30, R31, R37, R38, R39, R82, R88; E09; T02, T14, T15, T28, T33.

**Evidência de código:** `packages/core/src/family-plan/index.ts`; `packages/funnel/src/server/family-plan.ts`; `packages/funnel/src/server/extra-profile-slots.ts`; `packages/community-kids/src/app/pais`.

**O que há na staging.** Lote 15 tem plano por grupo, troca imediata/agendada, crédito da primeira cobrança, cancelamento da anterior, renovação 6 meses e vaga extra. Correções 002/003 eliminam nova recorrência com cancelamento incerto e impedimento de reposição de uma vaga livre.

**Alteração necessária.** Usar componentes/fontes do V2; alinhar extra ao aniversário da base com fração inicial aceita e períodos antecipados. Upgrade cobra diferença proporcional, downgrade entra no ciclo futuro; antecipado vence sem débito automático. Implementar carência de sete dias e retries por acordo, conservando outras compras. Área dos responsáveis mostra fonte, crianças, vigência, próximo valor, autorrenovação e cancelamento por componente. Preparar perda futura de condição parceira sem subir preço automaticamente.

**Substituição e limite de reaproveitamento.** Não tratar crédito de troca como mera redução monetária sem origem; não manter política de extra mensal independente quando o contrato novo exige alinhamento. Três vagas extras do fluxo antigo não significam limite novo sem decisão da tabela.

**Transição e persistência.** Preservar recorrências antigas e terminar mudanças por operação durável; nunca criar segunda assinatura para contornar timeout. Slots antigos tornam-se reservas/fontes rastreáveis, sem perder o lead após checkout rotacionado.

**Provas adicionais exigidas.** Upgrade 69,90 → 97 em 15/30 dias=13,55; extra proporcional; cancelamento desconhecido pendente; biblioteca independente segue ativa após inadimplência da base.

**Contrato a cumprir.** PlanChangeQuote e CancellationRequest; operações de mudança têm expectedVersion, quoteId e operationId. A resposta indica estado aceito/processando/concluído, data e valores, sem afirmar cancelamento ainda não confirmado.

**Alvos do plano e estado atual:**

- `packages/payments/src/application/cancel-subscription/cancel-subscription.service.ts` — existe; adaptar no módulo dono.
- `packages/payments/src/domain/family-agreement/family-agreement.ts` — ausente; criar conforme contrato.
- `packages/funnel/src/server/family-plan-change.ts` — ausente; criar conforme contrato.
- `packages/community-kids/src/app/pais/conta/page.tsx` — existe; adaptar no módulo dono.
- `packages/member-shell/src/components/family/plan-components.tsx` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Upgrade 69,90→97 nos 15/30 dias gera 13,55.
- Extra entra no meio do ciclo com fração aceita.
- Falha de uma assinatura não revoga biblioteca avulsa.
- Antecipado vence sem cobrança automática.
- Cancelamento do provedor em estado desconhecido aparece pendente.

### P1-07 · Razão de crédito e estorno parcial durável

**Decisão:** Construir razão financeira; ampliar a operação integral corrigida. **Dono:** Payments + financeiro. **Depende de:** P1-05, P1-06.

**Rastreabilidade:** R38, R40, R56, R82, R89; E10; T15, T28, T33.

**Evidência de código:** `packages/payments/src/application/refund-payment/refund-payment.service.ts`; `packages/payments/src/domain/payment/payment.aggregate.ts`; `packages/payments/src/domain/payment/refund-operation.ts`; `packages/payments/src/infrastructure/persistence/drizzle/payment.repository.ts`.

**O que há na staging.** Payments tem agregado com controle otimista, outbox e operações de assinatura. A correção 009 protege estorno integral com execução durável, consulta após resultado incerto e confirmação antes de REFUNDED. A correção 011 acrescenta reserva específica na captura para arbitrar o crédito da troca legada contra esse estorno, com assinatura de destino e geração identificadas. Isso não implementa crédito reutilizável geral nem estorno parcial por componente.

**Alteração necessária.** Criar ledger append-only de captura, reserva, crédito, aplicação e devolução por fonte/componente. Reservar saldo elegível antes do efeito externo e conservar a reserva em UNKNOWN. Separar devolução bancária de retorno de crédito; reconstituir as fontes originais e seus donos. Novos parciais respeitam alocação líquida e garantia congeladas. Reusar CAS/outbox/reconciliação de 009 como mecanismo, ampliando o modelo de forma explícita e sem um motor financeiro paralelo.

**Substituição e limite de reaproveitamento.** Não declarar P1-07 entregue pelas correções 009/011. Operação integral e reserva específica da troca não são razão de alocações e não suportam, sozinhas, conservação de saldo entre vários componentes, fontes e estornos.

**Transição e persistência.** Registrar capturas e operações legadas com referência original, saldo demonstrável e nenhuma receita inventada. Introduzir invariantes SQL/transacionais por captura e fonte. Pendências antigas entram em conciliação, sem repetir cartão cegamente.

**Provas adicionais exigidas.** Créditos aplicados/reservados+devoluções confirmadas/reservadas≤captura elegível; duas disputas; crash após aceite do provedor; origem mista; refund parcial não cancela outro componente.

**Contrato a cumprir.** RefundOperation, CreditApplication, FundingAllocation e OperationView; estorno solicitado, aceito pelo provedor e liquidado são estados distintos.

**Alvos do plano e estado atual:**

- `packages/payments/src/application/refund-payment/refund-payment.service.ts` — existe; adaptar no módulo dono.
- `packages/payments/src/domain/ledger/funding-ledger.ts` — ausente; criar conforme contrato.
- `packages/payments/src/application/refunds/refund-operation.service.ts` — ausente; criar conforme contrato.
- `packages/payments/src/infrastructure/persistence/drizzle/outbox.repository.ts` — existe; adaptar no módulo dono.
- `packages/payments/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Dois estornos parciais disputam mesmo saldo.
- Provedor aceita e processo cai antes de persistir.
- Crédito+cartão volta a cada origem.
- Resultado desconhecido não é reenviado cegamente.
- Estorno parcial não cancela licença ou nota de outro componente.

### P1-08 · Obrigações fiscais por financiamento e tomador

**Decisão:** Adaptar Fiscal a obrigação comercial e financiamento. **Dono:** Fiscal + Payments + financeiro. **Depende de:** P1-05, P1-07.

**Rastreabilidade:** R36, R46, R47, R54, R56, R89; E10, E15; T16, T20, T33.

**Evidência de código:** `packages/fiscal/src/application/handle-payment-webhook/handle-payment-webhook.service.ts`; `packages/fiscal/src/domain/dps/dps-builder.ts`; `packages/fiscal/src/infrastructure/persistence/drizzle/schema.ts`.

**O que há na staging.** Fiscal agenda nota a partir de payment.paid, lê garantia atual no catálogo e usa idempotência por pagamento. O estorno confirmado é evento financeiro; a correção 009 evita publicá-lo prematuramente. A obrigação por componente/crédito ainda exige outro contrato.

**Alteração necessária.** Criar obrigação fiscal derivada de operação comercial, snapshot e financiamento; separar pagador e tomador. Garantia vem do snapshot aceito, não da oferta editada. Entrega 100% crédito cria obrigação sem payment.paid falso. Implementar emissão/ajuste/cancelamento e conciliação por componente, com trava de contingência manual e retorno por documento já existente. Preparar CPF/CNPJ; CPF homologado bloqueia a liberação familiar, CNPJ homologado é gate antes da fase 2.

**Substituição e limite de reaproveitamento.** Não manter paymentId como único identificador da obrigação nova nem cancelar nota integral por qualquer devolução parcial. Não alterar retroativamente obrigações emitidas de compradores atuais.

**Transição e persistência.** Relacionar notas históricas ao pagamento de origem; criar expansão/backfill sem reemissão. Homologar integrações fiscais em ambiente próprio, com dados sintéticos e sem efeito real não autorizado.

**Provas adicionais exigidas.** Garantia editada não antecipa nota antiga; crédito puro e misto; tomador distinto; concorrência manual/automática; ajuste parcial preserva documento e outros componentes.

**Contrato a cumprir.** FiscalObligation e FiscalRecipient; origem comercial única, snapshot e financiamento são autoridade, não apenas evento payment.paid. API consulta obrigação/documento/ajuste por operação.

**Alvos do plano e estado atual:**

- `packages/fiscal/src/application/handle-payment-webhook/handle-payment-webhook.service.ts` — existe; adaptar no módulo dono.
- `packages/fiscal/src/domain/dps/dps-builder.ts` — existe; adaptar no módulo dono.
- `packages/fiscal/src/domain/fiscal-obligation/fiscal-obligation.ts` — ausente; criar conforme contrato.
- `packages/fiscal/src/application/reconcile-funding/reconcile-funding.service.ts` — ausente; criar conforme contrato.
- `packages/fiscal/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Venda 100% crédito cria obrigação sem payment.paid fictício.
- Garantia editada no catálogo não move emissão antiga.
- Tomador diferente do titular do cartão.
- Webhook em contingência não emite segunda nota.
- Refund parcial cria ajuste correto e preserva documento histórico.

### P1-09 · Bolsas próprias do Sistema Zero

**Decisão:** Construir bolsas próprias; reaproveitar transporte de concessão. **Dono:** Members + operação educacional. **Depende de:** P1-02, P1-03, P1-04.

**Rastreabilidade:** R28, R35, R45, R57, R77; E12; T01, T02, T17.

**Evidência de código:** `packages/members/src/application/manage-entitlement/manage-entitlement.service.ts`; `packages/members/src/interfaces/http/routes/webhooks.routes.ts`; `packages/institutions/src/application`.

**O que há na staging.** Há grant manual/resgate em Members. Lote 16 implementa cortesia ligada a contagem de famílias pagantes da instituição, sob uma regra comercial anterior. Não é programa de bolsas do Sistema Zero.

**Alteração necessária.** Programa SZ em Members com orçamento em vagas/valor, critérios, aprovador, beneficiário, escopo, período, renovação e motivo restrito. Reservar orçamento e conceder por fonte idempotente; não contar bolsa como receita, indicação ou família pagante. Notificar concessão/vencimento/renovação sem expor justificativa sensível ao financeiro.

**Substituição e limite de reaproveitamento.** Não criar instituição fictícia para conceder bolsa. A cortesia automática por 20 famílias não é regra da nova oferta; impedir sua ativação para novas fontes e preservar concessões legítimas já existentes, se houver.

**Transição e persistência.** Inventariar eventuais cortesias realmente concedidas antes de classificar. Programa novo nasce independente; revoke de bolsa não revoga compra de outra fonte nem apaga projeto.

**Provas adicionais exigidas.** Duas aprovações para última vaga; replay sem consumo duplo; operação familiar com Institutions fora; término da bolsa preserva compra própria e exportação.

**Contrato a cumprir.** ScholarshipOwner = {kind:"platform"} | {kind:"institution"; institutionId:string}; Members é dono canônico de programa/orçamento/concessão. Instituições futuras são patrocinadoras, não pré-requisito do programa SZ.

**Alvos do plano e estado atual:**

- `packages/members/src/domain/scholarships/scholarship-program.ts` — ausente; criar conforme contrato.
- `packages/members/src/application/scholarships/scholarship.service.ts` — ausente; criar conforme contrato.
- `packages/members/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.
- `packages/admin/src/app/scholarships/page.tsx` — ausente; criar conforme contrato.
- `packages/core/src/scholarships/index.ts` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Duas aprovações concorrem pelo último lugar.
- Programa SZ funciona sem instituição.
- Revogar bolsa não revoga plano comprado.
- Replay não consome orçamento duas vezes.
- Bolsa não entra em volume de famílias pagantes.

### P1-10 · Autoria central e publicação das bibliotecas

**Decisão:** Construir biblioteca editorial sobre publicação existente. **Dono:** Members + Admin + pedagogia. **Depende de:** P1-01, P1-03.

**Rastreabilidade:** R02, R03, R04, R05, R10, R65, R81, R86; E05; T08, T29, T31.

**Evidência de código:** `packages/core/src/lesson-sets/index.ts`; `packages/members/src/domain/lesson-sets/lesson-set.ts`; `packages/members/src/application/lesson-sets/lesson-set-admin.service.ts`; `packages/members/src/infrastructure/persistence/drizzle/schema.ts`.

**O que há na staging.** Lote 18 agrupa IDs de aulas publicadas de um curso Kids gravado. Learning e a publicação de cursos oferecem blocos, avaliadores, armazenamento e processamento durável. Um conjunto de aulas não contém ficha de minijogo, revisões imutáveis ou variantes.

**Alteração necessária.** Criar bibliotecas Escolar e Autonomia/Convivência, atividade, revisão, variante, etapas e materiais com audiência. Ficha descreve objetivo, conteúdo/habilidade praticada, contribuição autoral, baseline, solução, critérios, partida, duração, apoios, pré-requisitos, alternativas sem IA/social, guias e licença dos ativos. Reusar publicação durável/preview, com aprovação e versão fixa; o acervo licenciado inclui atuais e novas publicações durante o período. Publicação central é do SZ; instituições apenas selecionam e conduzem em fases futuras.

**Substituição e limite de reaproveitamento.** Não renomear lesson_sets como biblioteca nem transformar seis/doze exemplos em limite comercial. Baseline já completo é recusado; instruções e guia também precisam existir, não só avaliador.

**Transição e persistência.** Manter conjuntos úteis como curadoria de cursos, sob seu nome. Novas atividades têm IDs próprios e publicação imutável; tentativa antiga referencia revisão antiga. Retirada insegura bloqueia novos usos, conservando recuperação e histórico.

**Provas adicionais exigidas.** Dois publicadores concorrentes; ativo sem licença; baseline que já passa tudo; ausência de solução/guia; guia profissional inacessível na API infantil; tentativa não muda com nova revisão.

**Contrato a cumprir.** ActivityRevision, ActivityVariant, ActivityStep, MaterialRef, ObjectiveDefinition e CollectionEdition. Publicação fixa publicationFichaRef e learnerDocumentRef completos; rascunho tem expectedVersion.

**Alvos do plano e estado atual:**

- `packages/members/src/domain/learning/published-lesson-revisions.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/course-publication/activity-publication.service.ts` — ausente; criar conforme contrato.
- `packages/members/src/domain/activity-library/activity-revision.ts` — ausente; criar conforme contrato.
- `packages/members/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.
- `packages/admin/src/app/activity-libraries/page.tsx` — ausente; criar conforme contrato.
- `packages/core/src/activity-library/index.ts` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Baseline satisfaz todos os objetivos: publicação recusada.
- Duas aprovações concorrentes publicam uma revisão.
- Documento de etapa ausente bloqueia publicação.
- Guia profissional não sai na API infantil.
- Nova revisão não muda tentativa iniciada.

### P1-11 · Player de atividades e execução contextual da Jornada

**Decisão:** Construir tentativas e JourneyExecution; reaproveitar player e evidências. **Dono:** Members + member-shell + Kids. **Depende de:** P1-03, P1-10.

**Rastreabilidade:** R01, R05, R06, R07, R08, R09, R10, R11, R12, R13, R14, R17, R18, R35, R83, R85, R96; E06; T09, T10, T11, T19, T30, T31, T37.

**Evidência de código:** `packages/members/src/application/lesson-sets/lesson-set-catalog.service.ts`; `packages/members/src/infrastructure/persistence/drizzle/lesson-evidence.repository.ts`; `packages/core/src/learning/index.ts`; `packages/member-shell/src`.

**O que há na staging.** Aulas/etapas e evidências globais, habilidades praticadas e motor institucional de tarefas sobre conjuntos. Correção 007 trata resultado ausente como não aprovado. Não há equivalência entre essas evidências e execução isolada por origem/publicação.

**Alteração necessária.** Criar tentativa de atividade com explorar/criar/testar/jogar/fechar, revisão fixa, contribuição e ajuda reais; pausar, retomar, reiniciar explicitamente e criar sucessora sem sobrescrever anterior. JourneyExecution fixa estudo próprio ou atribuição de curso, conforme JourneyOrigin; oficina usa LearningContext.workshop com sua participação/item e ocorrência, sem inventar outra origem de JourneyExecution. Os contextos isolam projetos, ajuda e evidências, preservando conclusão/XP de curso global deduplicada. Variante doméstica não depende de profissional ausente; caso profissional encerrado sem validação fica closed_pending_validation, completedAt nulo.

**Substituição e limite de reaproveitamento.** Biblioteca não produz XP, moedas ou posto; jogar não comprova construir, cópia não comprova autoria e treino não certifica aquisição de habilidade nem diagnóstico. Não usar apenas profileId+lessonId para identificar contexto.

**Transição e persistência.** Progresso global produtivo continua legível, vinculado a uma origem histórica demonstrável; contexto novo não reabre premiação já concedida. Projetos de dupla têm contribuição individual.

**Provas adicionais exigidas.** Partida obrigatória pendente; reinício preserva histórico; mesma aula em duas origens sem mistura; sem prêmio duplicado; apoio registrado; ausência de validador não conclui automaticamente.

**Contrato a cumprir.** ActivityAttemptPort.start/get/complete conforme contratos.ts; JourneyExecution fixa origin, coursePublicationRevisionId e execução canônica. Etapas usam avaliadores existentes, não flags de aprovação do cliente.

**Alvos do plano e estado atual:**

- `packages/members/src/application/learning/section-progression.service.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/activity-attempts/activity-attempt.service.ts` — ausente; criar conforme contrato.
- `packages/members/src/application/journey-executions/journey-execution.service.ts` — ausente; criar conforme contrato.
- `packages/member-shell/src/components/activity-library/activity-player.tsx` — ausente; criar conforme contrato.
- `packages/core/src/learning-context/index.ts` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Jogar obrigatório ainda pendente impede concluir.
- Reinício preserva tentativa anterior.
- Variação não duplica XP de curso.
- Mesmo conteúdo em dois contextos não mistura projeto.
- Encerramento com validação profissional ausente não conclui sozinho.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-12 · Salvar, executar e importar projetos com consentimento

**Decisão:** Adaptar persistência de projetos e construir importação consentida. **Dono:** Members + ferramentas + segurança. **Depende de:** P1-02, P1-03, P1-11.

**Rastreabilidade:** R05, R06, R07, R09, R18, R35, R54, R55, R59, R83, R85; E06, E08; T09, T10, T19, T30, T31.

**Evidência de código:** `packages/members/src/application/studio`; `packages/members/src/application/live/live-workspace.service.ts`; `packages/members/src/infrastructure/persistence/drizzle/schema.ts`; `packages/studio/src`.

**O que há na staging.** Persistência/runtime de criações e workspace live, com mecanismos de revisão, upload e publicação. São base técnica útil, mas cópia existente não equivale a autorização de compartilhar projeto entre origens.

**Alteração necessária.** Uniformizar reserva/upload/commit, revisão otimista, hash, lease/epoch e runtime limitado ao contexto. Criar ProjectImportProposal com fatia autorizada, guardião, revisão/hash fixos, prazo 24 h, consumo único e proveniência. Consumo compete atomicamente com revogação; destino editado recusa ou cria sucessora. Exports infantis excluem guias profissionais. Recuperar queda banco/objectstorage sem novo upload/operação incompatível.

**Substituição e limite de reaproveitamento.** Não copiar workspace live inteiro para creations nem dar leitura permanente cruzada. Profissional e criança não substituem aceite do responsável. Python não utilizado pode ter modelo substituído, preservando segurança do executor e outros projetos em uso.

**Transição e persistência.** Inventariar quais repositórios e buckets têm dados produtivos; manter IDs e revisões. Cópias novas registram mediação/procedência e não geram autoria ou partida fictícias.

**Provas adicionais exigidas.** Duas abas com revisão velha; proposta expira 24 h; consumo/revogação concorrentes; retomada após falha R2; export sem guia restrito; executor falha sem perder salvamento.

**Contrato a cumprir.** ProjectImportProposal fixa projeto/revisão/hash e destino autorizado; estados proposed/approved/consuming/consumed/declined/expired/revoked. Aprovação/consumo têm operationId e expectedVersion; janela de 24 horas.

**Alvos do plano e estado atual:**

- `packages/members/src/application/creations/lesson-draft-access.service.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/studio/authorize-lesson-runtime.service.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/projects/project-import.service.ts` — ausente; criar conforme contrato.
- `packages/core/src/studio/runtime-authorization.ts` — existe; adaptar no módulo dono.
- `packages/member-shell/src/routes/studio-lesson-runtime.ts` — existe; adaptar no módulo dono.
- `packages/member-shell/src/components/projects/project-import-preview.tsx` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Duas abas tentam gravar revisão antiga.
- Importação aprovada expira em 24h.
- Consumo concorre com revogação e não duplica destino.
- Guia profissional não aparece no export infantil.
- Executor falha sem perder revisão salva.

### P1-13 · Ferramentas livres, Arquipélago e fronteiras do jogo

**Decisão:** Adaptar ferramentas e substituir a fronteira de acesso do jogo. **Dono:** Members + ferramentas + Arquipélago. **Depende de:** P1-03, P1-05, P1-12.

**Rastreabilidade:** R06, R29, R35, R52, R53, R69, R80, R96; E19; T01, T19, T23, T29, T37.

**Evidência de código:** `packages/arquipelago-api/src/domain/acesso.ts`; `packages/core/src/family-tier/index.ts`; `packages/arquipelago-contracts/src`; `packages/members/src/application/studio`; `packages/avatar-quarto/src`.

**O que há na staging.** Arquipélago usa decisão de acesso/degrau; ferramentas e avatar/quarto têm implementação própria. O usuário informou que jogo e Python ainda não tiveram uso produtivo. Isso permite substituir modelo não utilizado, mas não dados compartilhados produtivos.

**Alteração necessária.** Aplicar grants por perfil/contexto em entrada, URL direta, sessão e revalidação/desconexão. Direta inclui jogo e ferramentas nos perfis licenciados: dois da base e as crianças extras expressamente adicionadas ao mesmo plano. Avulso só para quem não possui fonte suficiente; biblioteca conserva cobertura própria e não aumenta automaticamente com perfil extra. Preservar patrimônio ao expirar. Manter pré-requisito pedagógico e controle parental distintos. Pinta, Molda, Pensa e Estúdio continuam suas ferramentas; uniformizar o contexto, não reimplementá-las. Quotas de IA/executor e caminho sem IA fazem parte do aceite.

**Substituição e limite de reaproveitamento.** Retirar decisões negativas de SKU como autoridade nova. Não migrar jogadores fictícios ou manter compatibilidade com autenticação interna de jogo nunca usada; contrato externo bundle/host permanece explícito e sem importar sessão/UI interna da plataforma.

**Transição e persistência.** Corte de autenticação/modelo interno do jogo com inventário de dependências; preservação do avatar/quarto e projetos compartilhados. Publicação do bundle do jogo tem canal próprio e versão compatível.

**Provas adicionais exigidas.** URL direta negada sem grant; duas fontes com término independente; encerramento não apaga quarto; ferramenta contextual não abre editor livre; revalidação ativa; tablet e IA desativada.

**Contrato a cumprir.** Gate de ResourceRef arquipelago/vagalume em host, API e sessão do jogo; ferramentas usam a mesma decisão de recurso livre/local. Bundle separado por manifesto/CDN permanece.

**Alvos do plano e estado atual:**

- `packages/member-shell/src/components/arquipelago-host.tsx` — existe; adaptar no módulo dono.
- `packages/arquipelago/src/entrada.tsx` — existe; adaptar no módulo dono.
- `packages/arquipelago/src/contrato-da-entrada.ts` — existe; adaptar no módulo dono.
- `packages/arquipelago-api/src/index.ts` — existe; adaptar no módulo dono.
- `packages/arquipelago-api/src/composition-root.ts` — existe; adaptar no módulo dono.
- `packages/arquipelago-contracts/src/plataforma.ts` — existe; adaptar no módulo dono.
- `packages/core/src/access-rights/index.ts` — ausente; criar conforme contrato.
- `packages/members/src/application/access-rights/access-decision.service.ts` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- URL direta de jogo sem grant é negada.
- Direta concede jogo nos dois perfis selecionados.
- Fim da base não apaga quarto.
- Vaga institucional futura sem adicional não recebe jogo.
- Pacote não importa UI/sessão interna da plataforma.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-14 · Ajuda familiar, recados e moderação Sistema Zero

**Decisão:** Adaptar ajuda, conversas e moderação; construir roteamento explícito. **Dono:** Members + Helpdesk + Hub + Messaging. **Depende de:** P1-02, P1-03, P1-11.

**Rastreabilidade:** R12, R50, R51, R54, R57, R78, R79, R94, R95; E14, E15; T12, T19, T27, T36.

**Evidência de código:** `packages/members/src/application/teacher-threads/teacher-threads.service.ts`; `packages/members/src/application/help/help.service.ts`; `packages/hub/src/application/moderation/feedback.service.ts`; `packages/hub/src/application/moderation/moderation.service.ts`; `packages/helpdesk/src`.

**O que há na staging.** Recados pedagógicos, ajuda, fluxos de suporte e Hub com retorno/recurso. Lotes 7/17 e correções 004–006 entregam moderação e proteção na mudança de mural; não resolvem o destinatário pedagógico do modelo novo.

**Alteração necessária.** Na fase 1, famílias diretas sem vínculos institucionais recebem ajuda pedagógica e moderação pelo SZ. Persistir origem/contexto, destinatário responsável, participantes e visibilidade; preparar atividade institucional → professor/profissional e dúvida geral → principal escolhida por perfil. Com vínculos e sem principal, manter dúvida geral privada pendente de escolha/triagem, sem enviar a todos. Gestão/equipe institucional fala com SZ; família vinculada segue seu atendimento local. Financeiro, privacidade e denúncia de abuso têm canais protegidos antes de existir perfil e não são encaminhados automaticamente ao possível denunciado.

**Substituição e limite de reaproveitamento.** Não usar o degrau/preço como roteador de ajuda nem dar a uma instituição acesso a todo histórico da criança. Moderação de publicação e suporte pedagógico continuam finalidades diferentes, ligadas por contexto e escalonamento.

**Transição e persistência.** Preservar histórico legítimo e registrar origem legada sem inventar destinatário. Fila de pendências e substituição de responsável impedem conversa sem atendimento. Definir horário/prazo realmente ofertados e escalonamento; não prometer suporte ilimitado.

**Provas adicionais exigidas.** Atividade própria/oficina vai ao dono certo; mudança futura de principal não expõe histórico; protegido funciona sem criança; indisponibilidade não dispara mensagem a outro tenant; recurso não repõe comentário em mural deslocado.

**Contrato a cumprir.** SupportSubject, HelpRoute e HelpRoutingDecision: atividade→origem; geral sem vínculos→Sistema Zero; com vínculos e sem principal válida→route_pending privado. Regras institucionais são schemas/políticas testadas, ativadas na fase 2.

**Alvos do plano e estado atual:**

- `packages/members/src/application/teacher-threads/teacher-threads.service.ts` — existe; adaptar no módulo dono.
- `packages/helpdesk/src/interfaces/http/routes/customer-tickets.routes.ts` — existe; adaptar no módulo dono.
- `packages/hub/src/interfaces/http/routes/moderation.routes.ts` — existe; adaptar no módulo dono.
- `packages/members/src/domain/support-routing/support-route.ts` — ausente; criar conforme contrato.
- `packages/core/src/support-routing/index.ts` — ausente; criar conforme contrato.
- `packages/community-kids/src/app/pais/ajuda/page.tsx` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Financeiro disponível antes do primeiro perfil.
- Criança não altera destinatário no payload.
- Guardião autorizado lê ajuda pedagógica.
- Denúncia contra guardião não é enviada a ele.
- Thread privada não vira publicação de comunidade.

### P1-15 · Montador e player de oficinas oficiais em dois modos

**Decisão:** Substituir modelo de oficina sem uso; reutilizar player e infraestrutura. **Dono:** Members/live + Admin + member-shell. **Depende de:** P1-10, P1-11, P1-12.

**Rastreabilidade:** R04, R62, R63, R65, R66, R68, R70, R71, R72, R73, R83, R85, R87, R96; E17; T09, T21, T24, T25, T30, T31, T32, T37.

**Evidência de código:** `packages/members/src/application/live/live.service.ts`; `packages/members/src/application/live/live-workspace.service.ts`; `packages/members/src/application/live/live-materials.service.ts`; `packages/member-shell/src`; `packages/admin/src/app/admin`.

**O que há na staging.** Live existente trabalha com curso de modalidade live, turma, ocorrências, materiais e workspaces. A direção confirmou ausência de uso em produção. A capacidade atual 1–8 não é modelo universal para todos os formatos.

**Alteração necessária.** Montador escolhe publicação de curso/atividade já criada pelo SZ e congela revisão, partes e etapas, sem criar curso duplicado por oferta. Uma oficina possui oferta, turma, encontros e seleção de fonte; online troca vídeo gravado por transmissão, preservando atividades; presencial remove vídeo e usa layout adaptativo tablet primeiro. Computador é primário no gravado/online, secundário no presencial; celular é terciário. Pausar/salvar/retomar e material seguem a ocorrência comprada.

**Substituição e limite de reaproveitamento.** Não impor uma coluna fixa nem apenas esconder elemento vídeo num curso live antigo. Novo domínio pode substituir o sem uso, com remoção dos caminhos obsoletos e testes de consumidores; manter estruturas produtivas compartilhadas.

**Transição e persistência.** Sem migração fictícia de turmas/alunos; comprovar ausência de dados reais e separar templates de conteúdo de agendamento comercial. Fontes de oficinas precisam publicação/guia prontos.

**Provas adicionais exigidas.** Mesma publicação funciona nos dois modos; tablet físico com toque/teclado virtual/orientação; nenhuma requisição de mídia no presencial; progresso/arquivos preservados na perda de conexão.

**Contrato a cumprir.** WorkshopOwner, WorkshopOffering, WorkshopPresentation, WorkshopEnrollment, WorkshopLearningUnit e WorkshopOccurrenceContentPlan; mesma matrícula/item conserva trabalho entre encontros.

**Alvos do plano e estado atual:**

- `packages/core/src/live/contracts.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/live/live.service.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/live/live-workspace.service.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/live/workshop-content-plan.service.ts` — ausente; criar conforme contrato.
- `packages/member-shell/src/components/live/live-classroom.tsx` — existe; adaptar no módulo dono.
- `packages/admin/src/lib/live-schedule.ts` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Curso gravado vira oficina sem duplicação no catálogo.
- Ingresso de um encontro não abre outras aulas.
- Presencial inicia sem token de vídeo.
- Trabalho do encontro anterior retoma no mesmo item.
- Tablet retrato/paisagem e teclado virtual preservam atividade.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-16 · Ingressos, confirmação e grupos exclusivos oficiais

**Decisão:** Construir ingresso, formação e grupo exclusivo por ocorrência. **Dono:** Members + Auth + Funnel + Payments. **Depende de:** P1-02, P1-05, P1-07, P1-15.

**Rastreabilidade:** R19, R20, R27, R35, R36, R40, R70, R83, R84, R87, R88; E18, E02, E08, E10; T03, T04, T13, T15, T22, T30, T32, T33.

**Evidência de código:** `packages/members/src/application/live/live.service.ts`; `packages/members/src/domain/live/live-course-rules.ts`; `packages/funnel/src/server/member-commerce-charge.ts`; `packages/auth/src/infrastructure/persistence/drizzle/schema.ts`.

**O que há na staging.** Turmas/encontros e matrículas live oferecem parte dos mecanismos de capacidade. Falta contrato comercial completo por ocorrência, formação de grupo e ingresso local sem plano base.

**Alteração necessária.** Oficial online 89,90/criança, mínimo 6 máximo 8; exclusivo 699 para até 8, um pagador e convites aceitos pelos responsáveis dos demais, sem exigir base; presencial 69,90 de referência, mínimo 12 máximo 20 e condições de orçamento da proposta. Ingresso inclui ferramentas/conteúdo local e não assinatura geral. Reservar capacidade temporária; confirmação 72 h; grupo não formado oferece escolha explícita de restituição/alternativa. Compra depois de iniciar mantém a mesma coorte e os encontros aceitos, com alocação de valor e regras de cancelamento por ocorrência.

**Substituição e limite de reaproveitamento.** Não aumentar o teto 8 para 40 em toda oficina. Formatos oficiais 8/20 têm custo e experiência próprios; institucional presencial/classroom até 40 é preparação contratual, implantação/qualificação em fases 2/3.

**Transição e persistência.** Novo domínio sem uso legado requer catálogo, reserva, aceite, ingresso e fonte de grant coerentes. Reembolso usa P1-07; não distribuir crédito do comprador a uma família diferente.

**Provas adicionais exigidas.** Última vaga concorrente; convite e aceite por guardião; não formado 72 h; grupo exclusivo sem assinatura; cancelamento individual de encontro; preço/alocação conservados.

**Contrato a cumprir.** GroupBooking e GroupInvitation; claim reservado→admissão Auth pending→participação/licença Members→Auth ready, mesma operationId. Pagador financeiro não é guardião dos convidados.

**Alvos do plano e estado atual:**

- `packages/members/src/application/live/official-workshop-booking.service.ts` — ausente; criar conforme contrato.
- `packages/members/src/domain/live/group-booking.ts` — ausente; criar conforme contrato.
- `packages/auth/src/application/profiles/profile-admission.service.ts` — existe; adaptar no módulo dono.
- `packages/funnel/src/server/official-workshop-checkout.ts` — ausente; criar conforme contrato.
- `packages/community-kids/src/app/pais/oficinas/page.tsx` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Dois aceites concorrem pela última vaga.
- Grupo de oito cobra 699 uma vez.
- Não formado devolve sem voucher obrigatório.
- Conjunto já iniciado não aceita troca entre encontros.
- Admissão sem assinatura recupera após queda.
- Grupo paga sem ganhar guarda de outra criança.

### P1-17 · Mídia oficial, supervisão, gravação e limites

**Decisão:** Adaptar SFU e completar operação de mídia oficial. **Dono:** Members/live + live-supervisor + live-recorder. **Depende de:** P1-15, P1-16, P1-14.

**Rastreabilidade:** R35, R52, R53, R54, R63, R68, R73, R84, R87, R96; E17, E18, E15; T19, T20, T21, T25, T30, T32, T37.

**Evidência de código:** `packages/members/src/infrastructure/live/cloudflare-sfu.provider.ts`; `packages/members/src/infrastructure/live/live-media.routes.ts`; `packages/members/src/infrastructure/live/drizzle-media-registry.ts`; `packages/live-supervisor/src/index.ts`; `packages/live-recorder/src/recording-job.ts`.

**O que há na staging.** Há adaptador SFU, registro de mídia, supervisor e gravador, materiais e controles live. Existência de código não prova revogação efetiva, consentimento atual ou qualificação da modalidade nova.

**Alteração necessária.** Autorizar por ingresso/ocorrência/perfil com uma conexão infantil; controlar emissão e revogação no provedor, incluindo encerramento forçado e reconexão. Consentimento de gravação opt-in por finalidade, com registro e revogação; padrão sem replay. Separar acesso de equipe/supervisor/gravador e prazo de material 30/90 após último encontro comprado. Presencial não depende de SFU. Qualificar custo, quotas, falhas e limpeza real de tracks/rooms.

**Substituição e limite de reaproveitamento.** Token expirado ou UI fechada não são prova de revogação da mídia no SFU. Não gravar/reproduzir por padrão nem prolongar material por data de encontro não adquirido.

**Transição e persistência.** Substituir registros/modelos live sem uso quando necessário; preservar o contexto de ferramentas compartilhadas. Secrets e configuração entram na fonte de infraestrutura, sem valor real em teste.

**Provas adicionais exigidas.** Sessão revogada perde track no provedor; segunda conexão nega/troca controlada; ausência de consentimento impede gravação; término 30/90 exato; oficial online 8 e presencial 20 em aparelhos reais.

**Contrato a cumprir.** Autorização de mídia depende de ocorrência aberta, participação, guardião, política e sessão efetiva; revogação tem confirmação do provedor. Uma conexão de mídia de criança por ocorrência.

**Alvos do plano e estado atual:**

- `packages/members/src/application/live/live.service.ts` — existe; adaptar no módulo dono.
- `packages/members/src/application/live/live-materials.service.ts` — existe; adaptar no módulo dono.
- `packages/live-supervisor/src/index.ts` — existe; adaptar no módulo dono.
- `packages/live-recorder/src/server.ts` — existe; adaptar no módulo dono.
- `packages/live-recorder/src/recording-job.ts` — existe; adaptar no módulo dono.
- `packages/member-shell/src/components/live/live-media-panel.tsx` — existe; adaptar no módulo dono.
- `packages/member-shell/src/components/live/live-recording-stage.tsx` — existe; adaptar no módulo dono.
- `packages/core/src/live/contracts.ts` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Revogação remove publisher já conectado.
- Duas abas não mantêm duas conexões efetivas.
- Fim da mídia não perde autosave.
- Presencial não chama SFU.
- Sem consentimento não produz gravação.
- Replay não aparece como benefício automático.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-18 · Oferta familiar, compra e área dos responsáveis completa

**Decisão:** Adaptar oferta e área dos responsáveis preservando identidade visual. **Dono:** Funnel + Kids + design + produto. **Depende de:** P1-06, P1-08, P1-09, P1-13, P1-14, P1-16, P1-17.

**Rastreabilidade:** R20, R28, R29, R31, R32, R34, R35, R36, R38, R45, R57, R69, R70, R74, R80, R81, R88, R94, R96; E08, E09, E12, E16, E19, E20; T02, T13, T14, T16, T23, T26, T29, T34, T36, T37.

**Evidência de código:** `packages/community-kids/src/app/pais`; `packages/community-kids/src/components/kids`; `packages/funnel/src/server/page-offer.ts`; `packages/funnel/src/pages`; `packages/member-shell/src`.

**O que há na staging.** Oferta/checkout, Conta e Planos, perfis, controles, mapa de habilidades e acompanhamento institucional. Lote 19 adicionou portal institucional em community e B10 nos pais; esse portal não substitui a área dos responsáveis.

**Alteração necessária.** Recompor jornada oferta → compra → perfil → uso, com comparação direta/plano financiado/adicionais e próximos valores explícitos. Mostrar biblioteca completa dinâmica, bolsas, ingresso oficial, faturas e operações pendentes, seleção de perfis, privacidade e ajuda. Manter pais em /pais no Kids com sua identidade e criança com a dela; portal community mantém identidade própria futura. Reusar tokens, componentes e shells atuais, estados de erro/vazio/carregamento, teclado e leitor de tela; validar beleza, hierarquia, toque e responsividade em capturas e uso real.

**Substituição e limite de reaproveitamento.** Retirar promessa de encontro semanal obrigatório/75 min, pacote limitado a seis atividades e nome de plano antigo da venda nova. Não mover responsáveis para portal adulto nem antecipar remoção de compradores adultos na fase 1. Preservar cursos e materiais destinados aos responsáveis conforme seus direitos; retirar o aluno adulto não significa retirar conteúdo parental.

**Transição e persistência.** Páginas antigas de contratos em vigor continuam verdadeiras para seus compradores; entrada de compra nova usa tabela/versionamento atual. Rotas protegidas, redirects, analytics, termos e acessibilidade são parte da mesma entrega.

**Provas adicionais exigidas.** Quem paga entende incluídos e avulsos; não compra jogo duplicado; pendência não aparece como concluída; pai sem criança consegue financeiro/ajuda; revisão V01–V12 aprovada por espaço e aparelho.

**Contrato a cumprir.** BFF do Kids resolve ator familiar e usa APIs dos donos. Cartões/preços são projeções da quote Catalog; CTA leva a componente/termos correspondentes. Responsáveis continuam no Kids /pais.

**Alvos do plano e estado atual:**

- `packages/funnel/src/pages/familias/index.astro` — ausente; criar conforme contrato.
- `packages/funnel/src/pages/bibliotecas/index.astro` — ausente; criar conforme contrato.
- `packages/funnel/src/pages/oficinas/index.astro` — ausente; criar conforme contrato.
- `packages/funnel/src/content/legal/termos-comunidade-kids.ts` — existe; adaptar no módulo dono.
- `packages/community-kids/src/app/pais/page.tsx` — existe; adaptar no módulo dono.
- `packages/community-kids/src/app/pais/acompanhamento/page.tsx` — existe; adaptar no módulo dono.
- `packages/community-kids/src/app/pais/conta/page.tsx` — existe; adaptar no módulo dono.
- `packages/member-shell/src/components/family/family-overview.tsx` — ausente; criar conforme contrato.
- `packages/community-kids/src/app/pais/_components/parent-shell.tsx` — existe; adaptar no módulo dono.
- `packages/ui/src/tokens/palettes.ts` — existe; adaptar no módulo dono.
- `packages/ui/src/tokens/recipe.ts` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Valor do cartão coincide com checkout e contrato.
- Responsável sem perfil resolve financeiro.
- Terceiro perfil mostra extra antes de cobrar.
- Assinatura não aparenta incluir oficinas/bibliotecas.
- Navegação por teclado e leitor de tela em erro/pagamento pendente.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-19 · Produzir e publicar o conteúdo vendido às famílias

**Decisão:** Produzir e qualificar conteúdo antes da oferta. **Dono:** Pedagogia + produção + revisão + operação. **Depende de:** P1-10, P1-11, P1-15.

**Rastreabilidade:** R01, R02, R03, R04, R10, R12, R58, R65, R73, R81, R86, R87; E05, E16; T08, T11, T24, T25, T29, T31.

**Evidência de código:** `packages/members/src/infrastructure/config/creator-journey-curriculum.json`; `docs/aulas-interativas/construtor`; `docs/familias-e-escolas/proposta-tecnica/03-bibliotecas-aprendizagem.md`; `docs/familias-e-escolas/proposta-recomendada/bibliotecas.py`.

**O que há na staging.** Há currículo, cursos e autoria de aulas; a outra frente atualizou O Jogo do Meu Jeito na staging durante a revisão. Briefs/exemplos da proposta não são publicações prontas, e conjuntos de aulas não os substituem.

**Alteração necessária.** Transformar os doze briefs em atividades com baseline, solução, instruções, regras, critérios, partida, apoios, variantes domésticas e guias completos. Verificar Jornada anunciada e fontes de todas as oficinas vendidas. Cobertura etária, tablet físico, licenças dos ativos e alternativa sem IA/social exigem aceite editorial. Calendário de produção acompanha engenharia desde o início e publicação precede venda; fase 4 expande acervo, não completa obrigação já vendida.

**Substituição e limite de reaproveitamento.** Não prometer periodicidade de novas atividades sem compromisso aprovado. Doze exemplos não limitam catálogo; variante profissional que exige validação ausente não pode ser vendida à família como doméstica.

**Transição e persistência.** Importação editorial preserva publicações e progressos produtivos. Atualização remota de curso é trabalho de terceiros preservado, não correção desta auditoria nem evidência de biblioteca pronta.

**Provas adicionais exigidas.** Cada item vendável tem publicação/solução/partida aprovadas; faixa etária anunciada tem apoio; roteiro da oficina funciona nos dois modos; preço público não aponta para brief indisponível.

**Contrato a cumprir.** Cada brief ganha activityId/publicationRevisionId, variantes, materiais, ensaio e aprovação. Manifesto comercial usa apenas publicações aptas ao catálogo familiar; material profissional não é copiado ao doméstico.

**Alvos do plano e estado atual:**

- `docs/familias-e-escolas/proposta-recomendada/bibliotecas.py` — existe; adaptar no módulo dono.
- `packages/members/scripts/publish-course.ts` — existe; adaptar no módulo dono.
- `docs/conteudo/fase-1/matriz-editorial.json` — ausente; criar conforme contrato.
- `docs/conteudo/fase-1/aceites.md` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Cada atividade oferecida possui solução e partida real.
- Doméstica não depende de validação profissional indisponível.
- Roteiro de oficina funciona presencial e online.
- Tablet físico executa o baseline e a solução.
- Brief sem publicação não aparece como atividade disponível.

### P1-20 · Migração familiar, controles, privacidade e operação

**Decisão:** Adaptar controles e preparar migração/ operação de ponta a ponta. **Dono:** Engenharia + segurança + operação. **Depende de:** P1-03, P1-06, P1-07, P1-08, P1-09, P1-12, P1-14, P1-17.

**Rastreabilidade:** R35, R39, R40, R46, R47, R52, R53, R54, R55, R56, R57, R59, R60, R93, R95, R96; E00, E01, E02, E10, E14, E15; T01, T03, T10, T13, T15, T16, T19, T20, T27, T34, T36, T37.

**Evidência de código:** `packages/members/src/application/parent-controls/parent-controls.service.ts`; `packages/members/src/application/usage-time/usage-time.service.ts`; `packages/core/src/usage-time/index.ts`; `.railway/variables.ts`; `.github/workflows/ci.yml`.

**O que há na staging.** Lotes 2/4 têm consentimentos/tempo de uso e mecanismos por abas; infraestrutura, CI, logs e filas existem. Isso não prova migração familiar completa, restauração, retenção ou custo da oferta nova.

**Alteração necessária.** Ensaiar expandir→backfill→comparar→trocar leitura→restringir, com contagens, amostras, repetição e retomada. Tempo separa aula/criação/jogo e sempre permite salvar. IA desligada sem política/quota; negativa parental prevalece. Definir retenção/exportação/exclusão por categoria e tombstones que sobrevivem restauração. Instrumentar pagamento sem grant, fonte com saldo divergente, refund UNKNOWN, obrigação fiscal, fila editorial, falha de salvamento/mídia e custo. Definir responsáveis, horário/prazo de suporte e runbooks de indisponibilidade.

**Substituição e limite de reaproveitamento.** Não usar cap de UI como única política de execução, nem flag de venda para cortar continuidade contratada. Banco pulado é ressalva e bloqueia aceite SQL; testes artificiais de export não contam como prova.

**Transição e persistência.** Backup/restauração real em ambiente isolado; recurso sem uso recebe substituição limpa, dados compartilhados produtivos permanecem. Vars e ordem de deploy coordenados; zero secrets em artefatos.

**Provas adicionais exigidas.** Backfill idempotente; restauração não ressuscita exclusões; limite de tempo salva; queda de Workers/R2/executor retoma; desligar venda mantém exportação; teste de banco real e alertas com destinatário.

**Contrato a cumprir.** Operations/outbox/inbox existentes, correlationId, auditActorId e versões de autorização. Gates por capacidade e audiência preservam autosave e direitos já comprados.

**Alvos do plano e estado atual:**

- `packages/auth/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.
- `packages/members/src/infrastructure/persistence/drizzle/schema.ts` — existe; adaptar no módulo dono.
- `packages/api-gateway/gateway.config.ts` — existe; adaptar no módulo dono.
- `.github/workflows/ci.yml` — existe; adaptar no módulo dono.
- `.github/workflows/deploy-production.yml` — existe; adaptar no módulo dono.
- `.railway/variables.ts` — existe; adaptar no módulo dono.
- `docs/implantacao/fase-1/runbook.md` — ausente; criar conforme contrato.
- `docs/implantacao/fase-1/dados-retencao.md` — ausente; criar conforme contrato.

**Casos do plano mantidos:**

- Backfill repetido não muda IDs ou saldo.
- Restauração não ressuscita dado excluído.
- Flag de vendas desligada mantém exportação contratada.
- Tempo esgotado permite salvar.
- Nenhuma credencial real de produção aparece em teste.
- Suíte de banco ignorada bloqueia aceite de integração.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

### P1-21 · Homologar e implantar a oferta familiar inteira

**Decisão:** Construir gate integral de homologação e implantação familiar. **Dono:** Direção + QA + engenharia + financeiro + pedagogia. **Depende de:** P1-18, P1-19, P1-20.

**Rastreabilidade:** R04, R57, R58, R59, R60, R74, R76, R93, R96; E16; T01, T02, T03, T04, T08, T09, T10, T11, T13, T14, T15, T16, T17, T19, T20, T21, T22, T23, T24, T25, T26, T27, T28, T29, T30, T31, T32, T33, T34, T36, T37.

**Evidência de código:** `.github/workflows/ci.yml`; `.railway/variables.ts`; `docs/superpowers/plans/2026-11-29-fase-1-familias.md`; `docs/familias-e-escolas/planos-implementacao/matriz.json`.

**O que há na staging.** Pipeline e contratos de qualidade antigos, com staging em evolução. Correções da revisão melhoram segurança e consistência, mas não tornam a oferta nova comercialmente pronta.

**Alteração necessária.** Executar jornadas completas com compra direta, antecipado, terceiro perfil, biblioteca independente, bolsa, ingresso individual/grupo, crédito, nota, ajuda, troca/cancelamento e continuidade. Famílias operam sem Institutions disponível. Qualificar online 8/presencial 20, tablets reais e custo medido; aprovar preços e conteúdo. Registrar SHA, ambiente, versões, evidências e donos. Promover produção somente sob a autorização explícita da direção, com ondas Auth/Members coordenadas, conteúdo e bundle do jogo, smoke e plano de reversão comercial.

**Substituição e limite de reaproveitamento.** Não declarar fase 1 concluída por CI verde, quantidade de lotes ou presença de telas. Modalidade institucional 40 fica em fases 2/3; não atrasar família para construir escola, nem vender família com conteúdo pendente.

**Transição e persistência.** Implantação ensaiada na staging e reversão de vendas/novos inícios por capacidade, preservando compras/projetos/continuidade. Nenhuma cobrança ou mensagem real de smoke sem autorização específica.

**Provas adicionais exigidas.** Todos os aceites P1 e T aplicáveis com prova; oferta = preço = grant = conteúdo = atendimento; CPF/reembolso conciliados; família independente; gate visual V01–V12 e responsável final de cada área. Preservar e comprovar as duas guardas readonly de autodeploy: toggle ativo ou desconhecido impede configuração/disparo, sem mutação automática. Manter a verificação de texto público dos 70 manifestos sem percorrer snapshots privados nem ampliar timeout.

**Contrato a cumprir.** Gate F1 exige G0/G2/G3/G4/G5/G6/G7 nos recortes familiares. G1 e pacotes de organizador institucional não bloqueiam F1; não podem estar publicamente à venda como prontos.

**Alvos do plano e estado atual:**

- `docs/implantacao/fase-1/aceite.md` — ausente; criar conforme contrato.
- `docs/implantacao/fase-1/publicacao.json` — ausente; criar conforme contrato.
- `docs/implantacao/fase-1/rollback.md` — ausente; criar conforme contrato.
- `.github/workflows/deploy-production.yml` — existe; adaptar no módulo dono.
- `.railway/services/members.json` — existe; adaptar no módulo dono.

**Casos do plano mantidos:**

- Todos os caminhos da família funcionam sem Institutions disponível.
- CPF automatizado e refund conciliado.
- Conteúdo e direitos correspondem à oferta pública.
- Modalidades oficiais têm capacidade própria comprovada.
- Registros de smoke identificam SHA, ambiente, versão, responsável e data.
- V01–V12 aprovados para os espaços e aparelhos afetados, com comparação visual e revisão humana.

## Contratos e fronteiras que precisam mudar juntos

| Contrato | Produtor → consumidores | Regra de transição |
|---|---|---|
| Família/guarda/admissão | Auth + Members → BFFs, consentimentos, financeiro | IDs estáveis; reserva de capacidade; guardião não é pagador obrigatório. |
| Grant por contexto | Members → Gateway, Hub, jogo, ferramentas e player | Mesmo resolvedor e fonte; controle parental/pedagógico em decisões próprias. |
| Quote/snapshot V2 | Catalog + Funnel → Payments, Members, Fiscal e pais | Componentes, fontes, termos, financiamento e períodos fixos; V1 só para compra antiga real. |
| Razão/operação financeira | Payments → checkout, pais, Fiscal e operação | Reserva antes do efeito; resultado incerto conserva saldo; evento confirmado uma vez. |
| Publicação/variante | Members + Admin → catálogo, player, guias e oficinas | Revisão imutável; audiência de cada ativo; baseline/solução/critérios revisados. |
| Tentativa/JourneyExecution | Members → ferramentas, evidências, ajuda e relatórios | Contexto isola projeto e origem; conclusão global não duplica prêmio. |
| ImportProposal | Members + Auth → responsável, ferramenta e operação |24 h, autorização específica, hash/revisão e consumo único; sem overwrite. |
| Oficina/ingresso/ocorrência | Members + Funnel → pais, criança, mídia e Fiscal | Fonte SZ fixa; ingresso local; capacidade por formato e financiamento por ocorrência. |
| Ajuda/protegido/moderação | Members + Helpdesk + Hub → responsáveis, equipe e mensagens | Origem define atendimento; compartilhamento mínimo; denúncia protegida não vai ao denunciado. |

Para cada contrato, implementar runtime schema no Core, DTO HTTP, erro tipado, produtor, consumidores, operação/outbox e teste de serialização/negação juntos. Documentação não é import de produção. Toda rota infantil nova precisa Gateway e kids-access-policy; BFF não aceita header de autoridade do navegador. Toda variável nova entra em `.railway/variables.ts` e no ambiente antes da ativação.

## Transição dos modelos antigos

| Modelo/regra existente | Tratamento |
|---|---|
| familyTier negativo | Preservar leitura histórica comprovada durante backfill; substituir autoridade para compras novas por grants. |
| Curso gravado, progresso e projeto produtivos | Preservar IDs, snapshot e histórico; novos contextos não premiam duas vezes. |
| lesson_sets | Manter curadoria útil de aulas; biblioteca tem entidade/publicação própria. |
| Plano pelo código e extra antigos | Arquivar venda substituída no corte; cumprir contratos adquiridos, sem conversão automática de preço/renovação. |
| Cortesia por volume | Não implementar como bolsa SZ nem ativar pela nova oferta; inventariar concessões antes de retirar direito. |
| Institutions/portal | Conservar base corrigida para F2/F3, sem dependência da compra/uso familiar. |
| Live, jogo e Python nunca usados | Substituição limpa do modelo sem uso; preservar dados e contratos compartilhados reais. |
| Aluno adulto | Retirada planejada na F2 após verificar compras/prazos e eventual acordo; não retirar guardiões. |

O inventário de quatro compradores adultos/30 dias e de recursos nunca utilizados é informação da direção, não auditoria de banco produtivo nesta revisão. Não reduzir acesso com base apenas nessa hipótese.

## Qualidade, implantação e limites desta entrega

Os testes verdes desta revisão comprovam suas correções e regressões específicas; não comprovam nenhuma funcionalidade nova ainda ausente. A validação pesada permanece no CI canônico; testes locais focados são serializados e SQL precisa PostgreSQL real. Antes de liberar cada nova tarefa, acrescentar os testes comportamentais e os gates do plano, com concorrência, indisponibilidade, idempotência, migração, acessibilidade e aparelho real quando aplicável.

Família completa exige conteúdo, atendimento, CPF/fiscal, conciliação, mídia e preços aprovados, além de software. Não há prazo inventado: estimar cada tarefa por engenharia, editorial, design, homologação externa e operação após congelar o inventário. Não usar contagem de arquivos/lotes ou porcentagem arbitrária como estimativa de esforço.

A aprovação para corrigir staging e elaborar este levantamento não autoriza promoção de produção, cobrança real ou envio de mensagens a compradores. O gate P1-21 continua explícito. O relatório desta revisão identifica exatamente o que foi corrigido, testado, integrado e o que permanece como ressalva.
