-- Jornada única (J2b-1): limite de espera para a 0253, que monta os índices únicos com o tipo do
-- sujeito ao lado das chaves antigas. O drizzle roda as migrations pendentes numa transação só, e o
-- SET LOCAL vale até o commit dela (como o da 0241). Cada índice trava a escrita da tabela (SHARE)
-- do início da montagem até o commit:
-- - com fila na frente, o preDeploy desiste em 5 s, e a versão anterior segue servindo;
-- - a montagem em si não tem limite: a promoção deve ser fora do horário de aula, com a contagem
--   das tabelas conferida antes, como na expansão do J2.
SET LOCAL lock_timeout = '5s';
