# Bolsas próprias do Sistema Zero (P1-09)

O Sistema Zero concede bolsas por programas próprios, com orçamento, critérios, análise e
concessão por período. O Members é o dono canônico de programa, orçamento e concessão. A bolsa
libera acesso por uma **fonte positiva `scholarship`** dos direitos (P1-03). Ela nunca é venda,
pagamento, assinatura, nota fiscal, indicação, comissão ou família pagante.

**Nada aqui foi concedido ou enviado de verdade.** As provas usam bancos descartáveis. A bolsa
gera a fonte real da P1-03, mas o acesso só passa a valer de fato quando a P1-03 sair do modo
sombra. Repasse: [repasse-implementacao-p1-09.md](repasse-implementacao-p1-09.md).

## Fluxo

1. **Programa.** A administração cria o programa em preparação, define o orçamento e abre para
   indicações. O dono é uma união discriminada: `platform` (sem instituição) ou `institution`
   (patrocínio, fase 2). Nesta fase só existe `platform`; `institution` responde 422 e o banco
   recusa dono sentinela.
2. **Cobertura.** O escopo usa o mesmo vocabulário das ofertas (`FamilyOfferBenefits`) e a mesma
   conversão da entrega comercial (`benefitDelivery`): plano familiar (Jornada e ferramentas, com
   ou sem o jogo), jogo avulso ou biblioteca publicada. Perfil extra (P1-06) e oficina (P1-16)
   ficam de fora. O programa define a duração de cada período (1 a 12 meses civis de São Paulo)
   e quantas renovações a equipe pode fazer.
3. **Orçamento.** Janela semiaberta em datas civis de São Paulo, com limite de vagas, de valor ou
   os dois. O valor de referência de cada período é só conta do orçamento, nunca preço ou receita.
   Janelas do mesmo programa não se sobrepõem. O ajuste nunca fica abaixo do já concedido.
4. **Indicação.** Qualquer pessoa da equipe indica perfis da mesma família, com justificativa.
   A família, o status do perfil e a guarda vêm do Auth (`legacy-family-bridge`), nunca do
   navegador. O mesmo perfil não tem duas indicações abertas no mesmo programa.
5. **Análise.** Só a administração aprova ou recusa, e **quem indicou não decide a própria
   indicação** (decisão da direção, 02/12; o banco também recusa). Quem indicou pode retirar.
6. **Aprovação**, numa única transação: confere a versão, trava o orçamento que cobre o início do
   período, reserva uma vaga e o valor, cria a fonte `scholarship` (beneficiário família,
   capacidade igual ao número de perfis indicados, concessões do escopo), aloca os perfis,
   registra o período e o aviso `awarded`. Qualquer falha desfaz tudo.
7. **Renovação** pela administração, com saldo e dentro do limite do programa: reserva o período
   seguinte, que começa no fim do atual, e publica nova versão da fonte cobrindo até o novo fim.
8. **Revogação** pela administração: nova versão `revoked` da fonte com fim comercial (a criança
   conclui por 30 dias e exporta por 90). Volta ao orçamento **só o período que ainda não
   começou**; o período em andamento continua consumido (decisão da direção, 02/12). Compras,
   outras fontes, perfil, projetos, avatar e quarto não mudam.
9. **Ciclo (15 min, uma réplica por vez).** Marca como encerrada a bolsa cujo período acabou sem
   renovação (a fonte não é revogada: a decisão já trata a vigência e a continuidade), enfileira o
   aviso de vencimento a sete dias do fim e entrega os avisos.

## Idempotência e concorrência

- Todo comando tem `operationId`. O mesmo id com o mesmo pedido devolve o recibo gravado, inclusive
  depois de resposta perdida; com outro pedido, 409 `SCHOLARSHIP_OPERATION_CONFLICT`. Falha não
  grava a operação.
- Mudanças de estado exigem `expectedVersion` (409 `SCHOLARSHIP_VERSION_CONFLICT`).
- Ordem das travas: operação → concessão → programa → orçamento → operação e fonte dos direitos →
  alocações. O orçamento é lido com `FOR UPDATE`; os `CHECK` de limite são a segunda barreira.
- Uma reserva por concessão e período (`unique`): replay ou corrida não consomem duas vezes.
- Ordem no serviço: atestado da equipe → recibo de um pedido repetido (lido antes de consultar a
  família, então resposta perdida devolve o recibo mesmo com a guarda mudada ou a ponte fora) →
  família no Auth → gravação. O hash do pedido só leva o que o cliente mandou e o ator.
- Textos medidos em caracteres, como o `char_length` do banco (emoji conta 1). Uma falha de
  gravação vira `ScholarshipStorageError` sem a consulta nem os parâmetros, que poderiam trazer o
  texto restrito para o log ou o Sentry.

## Papéis e visões

| Quem | Lê | Faz |
|---|---|---|
| Equipe (`staff`) | programas, filas, histórico, resumo financeiro | indica e retira a própria indicação |
| Administração (`admin`, `superadmin`) | tudo, inclusive a justificativa no detalhe restrito | programa, orçamento, aprova, recusa, renova, revoga |
| Responsável com gestão da família (Auth D2) | bolsas da própria família | nada |

- A autorização da equipe é atestada pelo Auth com a finalidade `access_rights_admin`: ler e
  indicar com `read`; programa, orçamento, aprovar e renovar com `grant_manual`; recusar e revogar
  com `revoke_manual`. O Gateway, a rota do Members e o serviço conferem o papel.
- A justificativa e os motivos ficam em `scholarship_award_notes`, lidos só pela rota
  `/restricted` (administração). Listas, resumo financeiro, visão da família, e-mails, histórico e
  logs não trazem o texto. O BFF do Admin e o do Kids remontam cada resposta pelo contrato do Core
  (objetos estritos): um campo a mais vira erro em vez de chegar à tela.
- Não existe papel financeiro separado. O "resumo financeiro" é uma visão própria, só com totais
  por programa e orçamento.

## Rotas

Equipe (`/members/admin`, Gateway `scholarship-routes.ts`, auditoria nas escritas):

- `GET|POST /scholarship-programs`, `PATCH /scholarship-programs/:id`,
  `POST /scholarship-programs/:id/state`, `POST /scholarship-programs/:id/budgets`,
  `PATCH /scholarship-budgets/:id`;
- `GET|POST /scholarship-awards` (filtros `pending|active|expiring|closed`, cursor),
  `POST /scholarship-awards/:id/{approve,reject,cancel,revoke,renew}`,
  `GET /scholarship-awards/:id/{restricted,history}`;
- `GET /scholarship-finance`.

Responsável: `GET /members/parents/families/:familyId/scholarships`.

Telas: Admin `Negócio > Bolsas` (`/admin/bolsas`) e Kids `/pais/conta`, cartão "Bolsas da
família" (some quando não há bolsa). Avisos: `scholarship-awarded`, `scholarship-expiring`,
`scholarship-renewed` e `scholarship-ended`, com espera crescente e abandono depois de 8
tentativas; destinatário é o responsável principal da família **da concessão** (se a guarda mudou
para outra família, o aviso é descartado). Aviso de bolsa ativa (concedida, a vencer, renovada)
que ainda estava na fila quando a bolsa foi revogada ou encerrada também é descartado.

## Persistência

Migration Members **0203** (`0203_medical_goliath`): `scholarship_programs`, `scholarship_budgets`,
`scholarship_awards`, `scholarship_award_notes`, `scholarship_award_periods`,
`scholarship_budget_reservations`, `scholarship_operations` e `scholarship_notifications`.
Nenhuma mudança nas tabelas de direitos: `access_grant_sources` já aceitava `scholarship`.

## Runbook

- **Aprovação recusada por orçamento:** criar orçamento cuja janela cubra a data de hoje em São
  Paulo, ou ajustar o limite. Nunca editar contadores no banco.
- **Auth fora (503):** nada foi gravado; repetir pela tela, que reaproveita a mesma operação.
- **Aviso parado:** `scholarship_notifications` com `state='pending'` e `attempts` alto; sem
  mensageria, Auth ou ponte familiar configurados, os avisos esperam na fila.
- **Bolsa antiga de indicação:** a "bolsa" do Referrals (`scholarship:<id>` em `entitlements`) é
  presente de campanha e continua separada. Não usar esse prefixo nem o grant-manual para bolsas.

## Dependências e pendências (sem simulação)

Conferência posterior ao repasse: CI completo46866229637 passou em f1e2417e6,
que contém as correções051/e906. Railway confirmou esse SHA SUCCESS no Members,
Admin e Messaging. Isso qualifica fonte/CI desses ajustes; não comprova seed,
acesso final, cenários familiares ou entrega de mensagens. P1-09 segue em andamento.
Indisponibilidade de dependência conserva503 no padrão Members, sem424 para
evitar circuit breaker. A cortesia institucional não compõe a oferta familiar
nem o orçamento das bolsas SZ; sua revisão pertence à fase2.

Leitura transacional somente de leitura confirmou0203 por hash/carimbo e as
tabelas de programas, concessões e avisos. O deploy f1e executou automaticamente
`db:deploy → templates:seed`: os quatro templates existem, ativos, canalemail,
versão0, com nome/programa/fim/renovacao/link. Não é mais pendência de cadastro
na staging. Contagens: zero programas, concessões, avisos e mensagens. Nenhum
seed adicional ou envio foi executado pela coordenação. Produção não foi
alterada; o cadastro dos templates lá continua sem qualificação nesta conferência.
Evidência: `evidencias/2026-12-02-conferencia-comercial.json`.

| Item | Dono | Situação |
|---|---|---|
| Acesso de fato pela fonte `scholarship` | P1-03 | fonte real gravada; P1-03 ainda em sombra |
| Família durável, guarda e gestão (D2/D3) | P1-02 | contratos reais consumidos; aceite integrado aberto |
| Biblioteca publicada | P1-10 | escopo de biblioteca exige o id publicado |
| Bolsa de perfil extra / ingresso | P1-06 / P1-16 | fora do escopo desta fase |
| Volume de famílias pagantes | P2-04 | o snapshot futuro deve excluir `scholarship`; a contagem atual (`listCodePlanPayerAccounts`) já exclui |
| Templates no banco da mensageria | operação | staging: quatro ativos conferidos após seed automático do deploy f1e; produção ainda não qualificada |
| Cortesia automática do Lote 16 (Institutions) | coordenação/direção | continua ativa; não é bolsa SZ e não foi alterada |
| Tela completa da família | P1-18 | cartão mínimo na Conta |

## Proteção transacional das decisões (revisão da coordenação, 02/12)

A autorização original da equipe acompanha cada comando de escrita, fora do
hash e do recibo histórico. A mesma transação cerca operação, orçamento e fonte
de acesso; expiração ou timeout desfaz todos os efeitos. O instante efetivo é
capturado após as travas relevantes. Na aprovação, o dia civil ainda deve caber
no orçamento; na renovação, o período deve continuar em curso. Na revogação,
um período que começou enquanto a operação esperava não é devolvido.

Repetir um pedido continua devolvendo o recibo original, com autorização atual,
sem consultar novamente a família para reconstruir um fato histórico. Sem DDL.
Provas locais dirigidas não substituem tipos, SQL remoto ou aceite integrado.

## Termos que a administração confere

A análise e o histórico apresentam a cobertura, os perfis contemplados, o limite
previsto, a duração de cada período e a regra de renovação da indicação. Alterar
o programa não muda esses termos. O resumo usa o mesmo visual dos diálogos do
Admin e se adapta à largura disponível. Mural e Clube respeitam os vínculos do
perfil; a bolsa não muda atendimento ou moderação. Justificativas e motivos
continuam exclusivamente na seção restrita.

Os recibos publicados antes destes dois campos são enriquecidos somente com os
termos imutáveis da própria concessão, sem regravar recibo ou hash. Não se usa a
versão atual do programa para reconstruir o passado. Termos ausentes ou inválidos
exigem revisão e não viram uma cobertura presumida.
