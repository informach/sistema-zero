# Agendamento durável da remoção adulta já confirmada

Correção046005 pela coordenação. Não habilita execução destrutiva, não altera
propósito/recibos de confirmação nem resolve os demais achados046. Gate V2
permanece false. Nenhuma purga real ou escrita em produção é autorizada aqui.

## Unidade completa

- Metadados operacionais 1:1 com adult_removal_operations, separados do registro
  imutável de confirmação. FK restrita para operação; sem FK de usuário/criança.
  Estado pending/review, próxima tentativa UTC, contagem, última tentativa,
  código público normalizado e lease com token/validade. Sem corpo de erro/PII.
- Worker reivindica uma operação por vez, devida, sem finalização, fora de review
  e sem lease vigente. Seleção por dueAt e ID; FOR UPDATE OF operation SKIP LOCKED
  mantém réplicas independentes. Nunca segura locks durante HTTP.
- O claim cria/atualiza somente os metadados de uma operação confirmada existente;
  não materializa pessoa, vínculo, propósito ou efeito de remoção. Operações
  anteriores sem metadados usam confirmedAt como vencimento inicial.
- Lease exclusivo por tentativa. Falha/agendamento só aceita o token atual e
  vigente. Processo interrompido pode ser retomado após a validade, com token
  novo; resposta atrasada não modifica a tentativa seguinte.
- Falha transitória recebe backoff limitado; erros explícitos de conflito ou
  revisão ficam em review e não ocupam o próximo lote. Ordenação pela próxima
  tentativa impede que cinco falhas escondam a sexta operação após reinício.
- Recibo final canônico continua sendo a autoridade da conclusão. Sucesso limpa
  lease, sem apagar metadados/recibos. Falha de registrar resultado interrompe
  ciclo; não simular ACK nem iniciar uma nova purga para corrigir agendamento.
- Orquestrador usa porta de agendamento; log contém operação/código, sem cast
  para ler exceptions. Ciclo interrompido não reivindica o restante do lote.

## Verificação

- PostgreSQL real com confirmações reais: mais de cinco pendências antigas,
  casos permanentes antes de caso elegível e retomada por outra instância.
- Claim concorrente não duplica lease; expiração permite token novo, e token
  antigo não adia nem completa a tentativa atual. Finalizadas são excluídas.
- Backoff de falha desconhecida não bloqueia pendência nunca tentada; sem strings
  de erro ou dados pessoais nos metadados. Relógio inválido recusa o comando.
- Provas pelo orquestrador com pares locais controlados; nenhuma chamada a
  serviços implantados ou cobrança. Pausa operacional continua sendo pré-condição.
- Migration Auth0050 reservada para este ajuste, somente gerador oficial sobre
  0049 publicada. Revisão independente, tipos/SQL no GitHub e registro de escopo;
  não fechar046005 apenas por plano ou metadados sem integração no worker.
