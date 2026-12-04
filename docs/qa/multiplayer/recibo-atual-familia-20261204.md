# Recibo corrente da integração Família

O CI normal `47368372872`, no SHA `d6e3ebd80`, encontrou a comparação com o recibo histórico de 03/12, anterior ao delta Família já qualificado. A fonte atual tem 264 migrações de Members e cinco de Multiplayer. O recibo histórico não foi alterado.

`MP-09-banco-familia-atual.json` passa a ser o alvo comum da coleta e do teste. Seu conteúdo é idêntico ao recibo `MP-09-banco-familia-20261204-c29.json`, anteriormente conferido no PostgreSQL. O teste estático confere todos os hashes e horários dos SQL antes de qualquer coleta. A execução normal de `schema-receipt.ts` compara e falha se encontrar diferença; somente `--write` recolhe o arquivo, sempre em serviços descartáveis próprios.

## Provas

- Controle negativo local: o teste estático reprova apontando o recibo histórico e passa com o corrente.
- Candidato `df15630032c1f4c749503b861ff6bbd65ec68ab7`, execução `47389207833`: comparação real sem escrita, corrupção deliberada recusada sem sobrescrever os bytes e coleta explícita reproduzível aprovadas. Na fundação, 586 testes passaram e um teste existente do orçamento de cursores excedeu seus 20 segundos. A execução completa permanece registrada como falha.
- Candidato `ce990ca56437e84000dee3d700356ebb56112018`, execução `47390700649`: os mesmos controles do recibo passaram novamente. Onze testes em três arquivos, com 327 asserções, passaram no banco descartável. Incluem o teste do orçamento de cursores, em 4,6 segundos, sem mudar fonte, limite ou expectativa. Os tipos completos de Multiplayer e a conferência de que o recibo permaneceu intacto também passaram.

A segunda execução isolou os arquivos pertinentes; não substitui uma nova execução completa do CI. Nenhum banco compartilhado, staging ou produção foi acessado. A qualificação não encerra a ligação dos motores ao SDK e à prévia.
