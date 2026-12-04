-- Jornada única (J2b-2b): limite de espera para a 0257, que põe o público nas chaves do XP e dos
-- recados. Com fila na frente, o preDeploy desiste em 5 s, e a versão anterior segue servindo. O
-- índice único do XP trava a escrita de pontos até o commit: a promoção deve ser fora do horário
-- de aula, com a contagem de `xp_events` conferida.
SET LOCAL lock_timeout = '5s';
