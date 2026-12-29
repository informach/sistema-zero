# Histórico Members após a integração remota

Estado: atualização qualificada em PostgreSQL descartável próprio. Nenhum banco compartilhado foi alterado. Isso não conclui a MP-09 nem as MP-30 à MP-38.

## Problema e correção

A revisão remota `2f09f44fa92e12acadcb12eb3690cc4fe0d63c2a` publicou as migrations editoriais 0235, 0236 e 0237. Seus carimbos são posteriores aos deltas ainda não publicados desta frente. Apenas juntar os dois journals faria o migrador considerar esses deltas antigos e pulá-los, apesar de terminar sem erro.

Foram preservados os 238 registros publicados, seus SQLs e os metadados correspondentes. O gerador oficial criou o delta 0238, com as 21 tabelas aditivas desta frente. Os 16 deltas customizados foram emitidos pelo gerador depois dele, em 0239 a 0254, conservando integralmente os bytes do SQL e a ordem de dependências. O journal resultante tem 255 entradas. As duas fontes geradas anteriores, ainda não publicadas, estão arquivadas na pasta `migration-sources-familia-20261204/members`; o manifesto registra suas correspondências. Nenhum carimbo foi ajustado manualmente.

A comparação dos snapshots confirmou a união das tabelas remotas com as 21 tabelas novas, sem alterações nas tabelas publicadas. O delta gerado não remove tabelas nem modifica dados existentes. A geração final não apontou diferença adicional de schema.

## Provas

[Qualificação remota 47272127022](https://github.com/informach/sistema-zero/actions/runs/47272127022), sobre a árvore isolada `a02897e6f053e97634e0d980becaef7d7a1fa58b`:

- Conferência dos quatro históricos: 8 testes, 526 asserções, zero falhas.
- Controle negativo com o journal anterior desta frente: o migrador real manteve 238 entradas, em vez das 253 esperadas. A falha foi a ausência dos deltas, reproduzindo o problema original.
- Atualização de Members e Payments, histórico, recibo de schema e primeira compra financeira: 58 testes, 1.216 asserções, zero falhas.
- Members partiu dos 238 registros publicados aplicados pelo migrador do próprio serviço. Um item editorial existente permaneceu idêntico após a atualização. Todos os 255 hashes e carimbos foram conferidos; a segunda execução não alterou o journal nem o item.
- Os 51 casos financeiros incluem a outbox nativa, HTTP assinado, fila SQL durável, repetição, estorno e recuperação de falhas.

O teste auxiliar inicialmente recusava os nomes históricos com hífen. A correção foi demonstrada com os arquivos publicados reais: o caso reprova antes e passa depois; continuam recusados nomes com barras, caminho relativo e extensão adicional. São dois testes locais e 289 asserções. O helper só copia arquivos de teste; os casos SQL continuam usando as conexões e os migradores reais de cada serviço.

Na conferência global da integração `6d1b26c7d`, três grupos de tipos passaram e o quarto apontou que a consulta ao mapa de hashes podia retornar `undefined`. O helper agora exige um SHA-256 publicado completo antes de ler ou copiar o arquivo. A ausência ou o hash malformado interrompem a preparação e limpam o diretório próprio. O conjunto local ficou com três testes e 291 asserções; os tipos do helper e desses testes também passaram. A próxima rodada global ainda é necessária.

O recibo `MP-09-banco-familia-20261203.json` veio da execução real em serviços descartáveis. Cada hash e carimbo foi comparado ao arquivo local antes da importação. O workflow temporário de diagnóstico fica apenas na branch de QA e não integra o produto.

## Operação e limites

Esta reorganização só é válida porque os deltas desta frente ainda não foram aplicados em ambientes compartilhados. Não aplicar esse journal sobre uma base que tenha recebido o histórico experimental anterior: primeiro inventariar seus hashes e elaborar uma transição específica. O prefixo publicado não pode ser reescrito.

Na publicação futura, a migração pertence a Members e deve preceder a ativação dos consumidores. Reverter código não remove as tabelas nem equivale a reverter o banco. Não há autorização comercial, ativação de direitos ou habilitação de Multiplayer neste lote. Tipos globais e regressões completas da árvore integrada continuam sujeitos ao CI canônico.
