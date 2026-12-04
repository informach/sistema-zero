# Correções da revisão dos Indicadores e da Revisão da semana

Recorte autorizado pela coordenação em 04/12/2026. Sem publicação ou alteração de ambiente.

## Fontes e regras

- Proposta Família: 70 h totais, 56 h planejadas e 14 h de reserva. O gatilho existente continua em 80% da capacidade planejada, por duas semanas consecutivas.
- `docs/implantacao/admin-melhoria/README.md`, lotes 12–16; implementação-base `22e046e19..203d3ef0766430e292714df84c0eee46391285c0`.
- Contas de teste ficam fora da população e dos custos comparados. Falha em conferir exclusões não representa uma lista vazia.
- O piso de dez se aplica a pessoas. Taxas não podem recompor um grupo positivo de uma a nove pessoas por subtração.
- Notas nativas possuem namespace. Candidatas V1 sem classificação não são promovidas por igualdade de UUID, nome ou público do curso.

## 1. Fechamento semanal

Prova RED oficial: `helpdesk/tests/integration/review-weekly-signal-provenance.test.ts`; uma chamada humana comum congelava números arbitrários (200 em vez de 403).

Manter a rota e o ator humano, exigindo JWT **e** HMAC do consumidor `admin-bff` na borda. O Gateway remove a declaração do cliente e injeta o produtor somente nessa rota qualificada. Helpdesk exige ambos os contextos. O BFF continua calculando os sinais e refaz a assinatura no retry após refresh, sobre método, caminho e corpo efetivamente enviados. Sem chave do produtor, nenhum fechamento é enviado. A leitura que falha permanece `null`/`missing`.

## 2. Aprendizagem e privacidade

- Contar os perfis distintos que sustentam cada etapa antes de permitir a exibição do número de tentativas.
- Ler notas de `learning_course_ratings`, preservando `(subject_kind, subject_id)` e o vínculo financeiro histórico existente. Não misturar `course_ratings` não classificado.
- Ativação: divulgar numerador/taxa somente se numerador e complemento forem zero ou pelo menos dez; população total também precisa alcançar dez. Não converter supressão em zero.
- Exclusões por e-mail usam filtro exato no Auth antes da paginação; busca textual com limite dez não é prova de inexistência.

## 3. Custo e origem

Filtrar a conta efetivamente cobrada antes de agregar o custo Studio. Conferir exclusões uma vez por leitura composta e falhar indisponível se a lista não puder ser qualificada. Não tratar custo incerto, catálogo incompleto ou fonte ausente como custo zero/saúde confirmada. Pensa e Mural não persistem custo monetário por chamada: a interface deve dizer que a medida cobre o Studio, sem inventar custos dos outros produtos.

Conferir a atribuição de crédito à conversão por origem factual, não por qualquer aplicação posterior na mesma conta. A origem de vendas do Referrals precisa distinguir a ausência de exclusões do restante do relatório que já as aplica.

## 4. Capacidade semanal e completude

Modelo aprovado: uma tabela nova Helpdesk `team_week_capacity` com `week_start` (PK), `captured_at` do banco e `members` JSON tipado, contendo pessoa, horas planejadas e reserva. O journal local termina em `0026_team_hours`; A coordenação reservou os dois ordinais; o CLI oficial gerou `0027_cool_random` e `0028_team_week_capacity_guards`. A segunda foi preenchida como custom oficial, sem editar migrations publicadas ou journal manualmente.

A captura acontece apenas na primeira submissão da semana **corrente**, na mesma transação das horas, sob lock da semana e lock compartilhado de `team_members`. GET nunca cria histórico. A capacidade capturada fica imutável; alterações posteriores no cadastro passam à base da próxima semana. Sem captura de uma semana passada, suas horas continuam reais e sua capacidade permanece desconhecida: não haverá backfill com o cadastro atual.

Submissão explícita de zero deve deixar registro. A coorte só está completa quando todas as pessoas do snapshot submeteram as próprias horas; a ausência de submissão não equivale a ausência de trabalho. Uma carga já acima do limite pode gerar atenção mesmo incompleta. A afirmação abaixo do limite exige capacidade conhecida e coorte completa. Sem isso, gráfico, selo e sinal semanal dizem indisponível/incompleto.

Não é necessário editar o TeamService protegido: a captura lê o cadastro na própria transação; o lock compartilhado impede concorrência com `saveMember`. A coordenação com a frente de identidade confirmou que essa escrita não acessa as tabelas de horas e não toma locks de capacidade em ordem inversa.

## Provas e entrega

Provas focadas de transporte, HTTP, proteção por população real, fontes nativas, exclusões e custo; SQL real em bancos GUID e processos seriais, mediante janela da coordenação. Horas: mudança de cadastro não altera duas semanas congeladas; zero explícito completa a coorte; semana legada permanece desconhecida; concorrência não gera dois snapshots.

Cada etapa deve registrar RED/GREEN, arquivos e limites no manifesto final. Nenhum gate remoto ou aceite de etapa é presumido a partir de testes locais.


## Fechamento pessoal da autoria

A professora cadastrada pode ler e registrar somente suas próprias horas por `hours/mine`, sem ganhar `TEAM_ROLES`, filas ou leitura coletiva. O DTO é estrito e pessoal. A mesma autoridade JWT regular do fluxo existente é exigida; estudante, contexto parental Kids, conta associada divergente e status não ativo são recusados. Cadastro ausente desabilita o formulário; a escrita continua recusada. A admissão de Professor no cadastro e a proteção dos destinatários operacionais são da unidade de identidade coordenada, não de um papel fictício criado aqui.

## Atribuição do crédito

`usedCredit` permite `null` quando não há atribuição completa. A ponte de origem existente é `subscription.metadata.planChangeCreditSource` e a reserva aplicada no pagamento de origem; `firstChargePricing` não tem sourcePaymentId. A leitura usa os parsers canônicos de reserva/histórico e confere consumidor, conta, fonte, assinatura, lead, mudança e chave idempotente. Aplicação de carteira de outro pedido não conta; aplicação no mesmo pedido sem origem da compra qualificada fica desconhecida. A assinatura de destino também passa pela exclusão de contas de teste antes de selecionar a conversão. Nenhum saldo, reserva, captura ou direito é alterado.
