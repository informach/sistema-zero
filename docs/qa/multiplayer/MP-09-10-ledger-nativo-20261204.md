# Ledger nativo de autoria por revisão

Lote preparado sobre `32eb5c638`. O serviço novo não foi ligado às rotas operacionais: os consumidores de política, cobertura, cotas, publicação e SDK ainda precisam da composição Família. Nenhuma MP recebeu aceite integral por este lote.

## Mudança

A migration oficial `0252_multiplayer_native_publication_binding` cria somente `members.studio_publication_subject_bindings`, seus checks e índices. É aditiva, sem backfill ou conversão do histórico. O journal passa de 252 para 253 migrations. Gerar novamente não encontra diferença de schema. SQL, snapshot e carimbo foram produzidos pelo Drizzle, sem edição manual do gerado.

O recibo conserva evidência completa, geração UTC6, identidade tipada, owner original e hashes por revisão. O reader confere correlação de todas as colunas indexadas, contrato e digest, inclusive ao ler r1 depois de r2. Isso é leitura histórica e não uma autorização atual de execução.

O writer usa as travas canônicas do sujeito e a trava global da publicação, com janela original do Auth conferida durante a transação. A criança não usa a cerca de login do criador como se fosse sua própria remoção. O adulto respeita o fechamento do namespace adulto. Recibo e evento v2 entram juntos na outbox; replay idêntico devolve o recibo anterior. Os dois writers recusam publicação que já exista no outro ledger, sem promover o histórico automaticamente.

## Provas locais

- SQL real do ledger: 6 testes, 21 asserções, nenhuma falha. Duas conexões concorrentes, replay, r1/r2, adulteração, geração divergente, UUID igual em namespaces diferentes, cerca adulta, criador removido, conflito nos dois sentidos e rollback por janela e por outbox.
- A negativa do escritor histórico reprovou antes da correção, pois ele aceitava a publicação nativa. O ensaio passou após a cerca sob a mesma trava global.
- Integração real de Hub, Auth, Worker/R2 e Members: 1 teste, 14 asserções, nenhuma falha. O serviço preparado persiste e relê o recibo, conserva replay após suspensão do criador e mantém a leitura histórica ao arquivar o perfil. A verificação atual continua recusando o perfil arquivado.
- Regressão histórica e recibo de schema: 5 testes, 16 asserções, nenhuma falha. O inventário SQL inclui a tabela nova, índices, constraints e journal atualizado.

Todas as provas usam banco descartável próprio. As fixtures SQL do ledger declaram fatos já verificados para isolar persistência; a prova com fontes reais está separada. Consentimento parental, cobertura paga, hospedagem e salas não são inferidos desses ensaios.

## Revisão e continuidade

Uma primeira expectativa negativa usou o matcher assíncrono de Error do Bun 1.3.11 e ficou pendente. O problema desse matcher já está documentado no helper `sql-error.ts`. As expectativas foram escritas sobre o diagnóstico capturado explicitamente; isso revelou a aceitação indevida do writer histórico, sem aumentar timeout ou ocultar o achado.

Tipos globais do novo lote e suíte completa continuam pendentes. A operação só pode passar a produzir v2 depois dos consumidores, da origem nativa para criação livre/oficina e dos gates de publicação. Reversão de aplicação preserva a tabela e os recibos, sem DROP de dados. Implantação futura exige aplicar a migration antes do código que consulta o novo ledger.
