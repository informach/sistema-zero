# Encerramento dos vínculos Auth na remoção adulta

Este bloco da P1-02 prepara uma operação transacional e retomável para encerrar
os vínculos da conta adulta cuja remoção foi confirmada. Ele não conclui a P1-02
nem a remoção física entre serviços. O repositório permanece sem composição,
rota mutadora ou worker até o corte conjunto dos consumidores.

## Autoridade e execução

O comando contém somente a finalidade literal, o ID da operação, o alvo no
namespace `adult_account` e o hash esperado do propósito. O Auth confere a
confirmação persistida, suas correlações e hashes; não aceita sessão antiga,
aprovação do navegador ou uma lista de crianças como autorização.

A primeira execução exige a conta presente, bloqueada, na versão cercada pela
confirmação e sem papel administrativo protegido. Ausência ou divergência exige
revisão. A aprovação durável permite executar depois do TTL do caso ou da saída
do operador. O trabalho tem uma janela própria de dois segundos, inclusive após
a última gravação; falha ou expiração desfaz todos os efeitos e o recibo.

As travas seguem conta/usuário, operação e relacionamentos. Emissores de refresh,
desktop, OTP, recuperação de senha e handoff respeitam a cerca atual da conta.
Para handoff, as duas contas são travadas em ordem determinística. Ler um
`UserAggregate` antes da remoção não permite emitir depois dela. Fluxos silenciosos
de OTP/reset retornam `false`; emissores diretos recusam conta indisponível.

## Efeitos e preservação

| Escopo | Efeito |
|---|---|
| Família com principal A e estado ativo | Principal nulo e recuperação financeira pendente; sem promover B. |
| Família fechada com principal A | Principal nulo, conservando o estado fechado. |
| Família ambígua ou versão esgotada | Revisão e rollback integral. |
| Participação financeira de A | Encerrar; uma participação futura fica com intervalo vazio no próprio início. |
| Guarda de A | Revogar e incrementar a versão da autorização. |
| Convites pendentes | Retirar os emitidos por A, destinados a A ou ao email atual de A ainda sem destinatário identificado. |
| Vínculo institucional de adulto A | Encerrar somente `subject_kind=account`; conservar as versões das fontes externas. |
| Credenciais de A | Revogar famílias de refresh, desktop, grants e códigos de estudo; retirar desafios de OTP/reset/handoff e pareamentos aprovados. |

O perfil, o ID da família, a custódia, os outros responsáveis, os convites aceitos
e as evidências de autoridade continuam intactos. O aparelho de estudo conserva
seu registrante histórico, mesmo se A o cadastrou e B o autorizou depois. Não se
transfere autoria histórica, não se concede gestão financeira a B e não se altera
licença, cobrança, conteúdo ou aprendizagem.

Os vínculos institucionais do perfil dependem do próprio perfil, sem exigir que
o criador histórico conserve login. Uma conta cercada não pode reativar seu
vínculo adulto por simples mudança de status. Sinais externos de encerramento
continuam podendo registrar o término. Um perfil com UUID igual ao da conta
continua sendo outro sujeito.

## Recibo e retomada

A migration Auth `0047_damp_wild_pack`, gerada pelo comando oficial, acrescenta
somente `adult_auth_detachments`, com FK para a operação confirmada e sem FK para
o usuário. As tabelas anteriores e os registros publicados do journal não mudam.

O recibo inclui comando e hashes, propósito mínimo, contagens exatas dos treze
efeitos e horários. Repetir o mesmo pedido devolve o recibo histórico antes de
consultar o estado mutável do alvo, inclusive depois de sua ausência. Não renova
prazo, recria identidade nem repete efeitos. Outro comando com o mesmo ID
conflita; corrupção resulta em indisponibilidade, sem presumir conclusão.

## Verificação e limites

As provas SQL usam um banco local descartável com migrations oficiais. O cenário
principal cria o convite e a aceitação reais de B, autoriza estudo no tablet
registrado por A, confirma e desvincula A e verifica JWT e renovação reais de B.
O DELETE de A ocorre somente nessa fixture para provar independência; não
substitui o protocolo operacional entre serviços.

Também são conferidos estados financeiros, participação futura, namespace com
UUID igual, desafios e credenciais somente do alvo, nonce, concorrência, timeout
real, rollback após INSERT final, execução tardia e ACK sem ator/alvo. O achado
de recriação de desafios tem prova RED/GREEN e concorrência observada por
`pg_locks`; não foi identificado ciclo de FK em OTP/reset/handoff, que não
possuem essa FK no schema atual.

Continuam obrigatórios os recibos reais de Members/Hub, a finalização física,
os consumidores públicos, a experiência de gestão e o corte da P1-02. A questão
021001 e a reconciliação do journal produtivo do Members permanecem abertas.
Nenhuma operação deste bloco foi executada em produção.

Evidência local: 265 testes SQL/1388 asserts e 41 testes focados/159 asserts,
sem falhas. A revisão independente teve um achado, corrigido e reavaliado.
Qualificação global de tipos, builds e navegador permanece no GitHub; o resultado
de outro commit não qualifica este delta.
