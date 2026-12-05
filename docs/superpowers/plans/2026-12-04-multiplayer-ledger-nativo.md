# Multiplayer: recibo durável por sujeito

Lote seguinte à [origem nativa](2026-12-04-multiplayer-origem-nativa.md), dentro das dependências do aceite MP-30–38. Aplicar `executing-plans`, `no-workarounds` e `drizzle-safe-migrations`.

## Contrato e ordem

A autoria nativa é gravada em tabela aditiva própria. O registro histórico não é convertido. A nova tabela preserva recibo completo, geração UTC6, origem, dono original do artefato e hashes por revisão. A identidade fica indexada pelo namespace canônico, sem um perfil artificial para adulto.

1. Criar porta de persistência e serviço sobre `NativePublicationEvidenceService`. Capturar argumentos antes do primeiro await. A persistência confere o digest e mantém a janela original até a última escrita da transação; esperar lock não renova a consulta ao Auth.
2. Expandir schema e gerar migration oficialmente. Sem backfill ou alteração das tabelas históricas. Colocar leitura estrita de recibo antes de ligar qualquer writer operacional.
3. Implementar repositório transacional com a ordem de travas canônica do sujeito e depois a trava global da publicação já usada pelo writer histórico. Criança usa o registro canônico independente de conta criadora ativa; adulto respeita o encerramento do namespace adulto.
4. Publicação presente no histórico exige migração explícita, nunca conversão no bind. Os dois writers recusam a publicação presente no outro ledger sob a mesma trava, impedindo split de autoria.
5. Novo recibo e evento v2 entram na mesma transação. Repetição idêntica retorna o recibo anterior sem novo evento. Revisão nova incrementa a versão conservando identidade, geração, público e owner original. Conflitos são recusados.
6. Leitura por revisão confere estrutura, correlação, geração e hash, sem consultar a revisão ativa nem conceder execução. r1 continua legível depois de r2. Ausência permanece explícita.

## Provas obrigatórias

- SQL real com migrations oficiais em banco próprio: replay, concorrência em conexões independentes, rollback, recibo/evento atômicos, r1/r2 e adulteração.
- Adulto sem perfil artificial, criança sem depender do criador ativo, UUID igual nos dois namespaces e recusa de geração trocada.
- Janela expirada aguardando lock não grava recibo, perfil ou evento; uma tentativa nova precisa de uma consulta nova.
- Conflitos nos dois sentidos entre ledger histórico e nativo. Nenhum backfill implícito ou troca de URL/ID.
- Conferência de SQL/journal/snapshot, tipos, Biome e regressões. Migration aditiva não destrói dados no rollback da aplicação; não remover tabela com recibos.

## Limite de saída

O lote implementa persistência e evento preparados. Não liga hospedagem, catálogo, cotas, sala, licença ou publicação operacional v2 antes dos respectivos consumidores. Não faz deploy nem usa banco compartilhado. O aceite integral de MP-09/10 e MP-30–38 continua exigindo os demais critérios do plano normativo.

Estado local: serviço e repositório preparados, migration aditiva gerada e conferida, seis provas SQL e integração com fontes reais aprovadas. [Recibo da revisão](../../qa/multiplayer/MP-09-10-ledger-nativo-20261204.md). Tipos globais e suíte completa aguardam a próxima rodada remota; nenhum writer operacional v2 foi ativado.
