# Ajustes da P1-05 para cumprir a compra comercial — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Os ajustes pertencem à coordenadora; não encaminhar sua execução às implementadoras.

**Goal:** corrigir vigência, renovação, idempotência e seleção de perfis da entrega publicada, sem alterar o que foi comprado nem criar efeitos parciais invisíveis.

**Architecture:** Core valida identidade do componente e calendário contratual; Members persiste o comando comercial e seu recibo no ledger existente, com transação única por entrega/seleção e projeção da cobertura já financiada. Não afrouxar a semântica geral de revisão/revogação dos direitos para corrigir o comércio.

**Tech Stack:** Bun1.3.11, TypeScript/Zod, Drizzle/PostgreSQL e contratos existentes; sem novo barramento/ORM.

**Spec:** proposta comercialv7 e técnicav1.5 identificadas em `docs/implantacao/fase-1/fontes-propostas-aceite.json`; política `criterios-revisao-propostas.md`; plano completo P1-05. Revisão somente leitura do delta320cfa2dc..fff917c90 encontrou os seis casos abaixo. Não é aceite de toda P1-05.

## Global Constraints

- As outras sessões entregam implementação geral e seguem; esta coordenação faz todos os ajustes.
- Preservar IDs e contratos produtivos; P1-05 é nova, sem transformar sua entrega experimental em compatibilidade artificial. A fonte da correção é a staging vigente.
- Instantes UTC e meses de calendário America/Sao_Paulo; não modificar aritmética UTC usada por contratos legados.
- Período adquirido e snapshot/aceite imutáveis por comando; compra mensal, anual e oficina mantêm vigências independentes.
- Transação e trava de fonte para capacidade; histórico/replay não depende de versão/relógio corrente.
- Sem simular D1/D2, financiamento, pagamento ou aceite da etapa. Sem produção/cobrança/deploy que dispense gates.
- Typecheck/build/browser pesados no GitHub. SQL local somente em banco descartável próprio, processos sequenciais.

## 1. Calendário e identidade/vigência do componente

**Arquivos:** `packages/core/src/time/sao-paulo.ts`, `packages/core/src/commerce/family-order.ts`, `packages/core/tests/family-order.test.ts` e testes do helper de tempo.

**Interface:** manter `addCalendarMonths(instant:string, months:number):string` na fronteira nova, calculando em São Paulo via helper reutilizável `addSaoPauloCalendarMonths(Date,number):Date`. Manter `addUtcCalendarMonths` existente com sua semântica anterior. `ComponentFulfillmentCommandSchema` exige componentId===component.id e período igual ao adquirido quando determinístico. Ciclo recorrente precisa de fim e conserva o período confirmado; oficina continua pendente de sua dependência, sem licença geral.

- [x] RED: `addCalendarMonths('2027-03-01T01:00:00.000Z',12)` deve ser `'2028-02-29T01:00:00.000Z'`, preservando28/02 às22h local; cobrir também fim de mês/ano bissexto/milissegundos.
- [x] RED: biblioteca12meses com endsAtNULL, fim mensal ou componentId divergente deve falhar em safeParse antes de qualquer fonte; contraparte válida aceita.
- [x] Implementar correlação usando componentPeriod, com exceção explícita do período próprio de oficina e validação de aquisição agendada/renovada. Não aceitar período arbitrário como assinatura de autoridade.
- [x] GREEN dos testes focados e regressão Core comercial/tempo; revisar delta e publicar sem encerrar P1-05.

Provas locais da primeira unidade: CoreRED6/5→GREEN39/173; SQLcomércio6/27,
com ausência de fonte/grant na recusa de vigência anual divergente. Revisão
independente corrigiu residual zero meses em hora repetida (RED0/1), sem outro
achado no delta final. Primeira unidade publicada em df536fbd5/3606c44ef. Qualificação remota do delta posterior ainda pendente.

## 2. Recibo comercial e seleção atômica

**Arquivos:** serviço `members/src/application/commerce/fulfill-purchased-components.service.ts`, porta/repositório de fulfillment próprios, `commerce.composition.ts`, schema/journal Members e `tests/db/commerce-fulfillment.test.ts`.

**Interface alvo:** porta de aplicação com `fulfill(command:ComponentFulfillmentCommand, now:Date):Promise<ComponentFulfillmentReceipt>` e `selectProfiles(command:ProfileSelectionCommand, now:Date):Promise<ProfileSelectionReceipt>`. A implementação SQL recebe o comando inteiro, usa o mesmo ledger de operações e funções de fonte/alocação existentes; não é segundo motor de licença.

- [x] Provar RED: mesmo nonce com outro snapshot/aceite/termos e mesma projeção de grants deve conflitar; componente B não pode gerar fonte A.
- [x] Provar RED: `selectProfiles(O,[A])` seguido de `selectProfiles(O,[A,B])` deve retornar409; o nonce representa o comando inteiro, não apenas suboperações por perfil.
- [x] Provar RED: com uma vaga, `[A,B]` falha sem consumirA; concorrência não deixa resultado parcial invisível.
- [x] Estender o ledger existente com resultado JSONnullable estritamente validado quando necessário para recibo histórico completo. Gerar avanço oficial após consultar/coordenar o journal vigente; não usar resultVersion como depósito de contadores ou inventar recibo a partir do estado atual.
- [x] Travas de operações em ordem, depois fonte e alocações; fonte+grants+escolhas iniciais na mesma TX. Replay do comando completo antes de estado mutável, recibo durável estável; hash não depende de nova versão lida ou do relógio de retry.
- [x] SQL real: falha no último efeito reverte tudo; replay após mudança de estado retorna o recibo original, comando diferente não escreve; atualizar DI/HTTP sem substituir autoridade familiar pendente por fake.

## 3. Renovação antecipada preserva cobertura já adquirida

**Arquivos:** repositório/planejamento puro de fulfillment, projeção de grants adquiridos e testes SQL do comércio.

- [x] RED: pagar em dezembro um período que começa em janeiro não retira o acesso de dezembro; conferir antes, no limite e depois do início de janeiro.
- [x] Ler sob a mesma trava os trechos de cobertura financiados da fonte e projetar a revisão nova preservando os trechos existentes. Conservar lacunas reais, recursos e ações de cada trecho; coalescer somente intervalos compatíveis que se tocam/sobrepõem.
- [x] Não desabilitar revogação geral ou segurança. Nova revisão continua explícita e íntegra; continuidade30/90 não encobre perda indevida de licença adquirida.
- [x] GREEN da regressão SQL de direitos/continuidade/comércio e revisão independente de concorrência/ledger/períodos.

## 4. Candidatos em crédito, ainda sem reprodução adversarial

`credit-application.repository.ts`: issue usa ON CONFLICT DO NOTHING sem comparar
valor da mesma referência; balance faz duas somas em READ COMMITTED sem trava
comum, podendo misturar snapshots de apply/reserve. Confirmar em PostgreSQL real
antes de fixar triagem/gravidade; corrigir aqui se válidos, sem devolver à outra
sessão. Consultar instruções/docs atuais do pacote Payments antes de alterá-lo.

**Verificado e corrigido em01/12:** ambos reproduzidos no Postgres próprio
(RED3/2), corrigidos com comparação de emissão sob trava e único SELECT para
o saldo (GREEN5/19). Revisão independente final limpa; reviews042 detalha
evidência. Sem DDL/integração Efí/cobrança real. Tipos do novo delta no GitHub.

## Entrega da revisão

Relacionar cada correção à promessa comercial e à evidência RED/GREEN. Registrar
o delta revisado e os gates pendentes; nenhuma solução isolada fecha financiamento,
autoridade D1/D2, checkout inteiro ou P1-05. As próximas implementações aproveitam
o contrato corrigido e recebem ajustes de integração feitos pela coordenação.

Blocos1–3 verificados: SQL78/351, revisão independente final limpa, migration
0201 oficial com somente result JSONnullable. Guia ajustes-entrega-comercial.md.
P1-05 não encerrada; candidatos Payments e checkout seguem abertos.
