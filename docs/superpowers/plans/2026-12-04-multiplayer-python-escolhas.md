# MP-30: escolhas legíveis nos blocos Python

Objetivo: apresentar as escolhas finitas de gatilho, visibilidade e troca de dono em português, com o seletor Blockly já utilizado pela plataforma. Preservar os 45 blocos, ids, cores e operações. O dicionário de tipo e os encaixes de direção/pulo continuam explícitos até seu contrato próprio; não ocultar dados do código para imitar JavaScript.

Estado: itens 1 a 4 implementados e revisados, com Blockly e CPython reais; verificações locais do item 5 aprovadas. Os tipos globais e a suíte integral ficam no CI, e a MP-22 permanece pendente. Evidências em `docs/qa/multiplayer/MP-30-escolhas-python-20261204.md`.

1. Compartilhar entre JavaScript e Python as listas de gatilho e visibilidade, sem mudar as opções JavaScript existentes.
2. Nos codecs Multiplayer Python, projetar somente strings simples reconhecidas como campos de escolha. Outras expressões, valores futuros e literais com prefixo permanecem nos encaixes originais, sem perda ou correção silenciosa.
3. O encoder deve reconstruir as chamadas canônicas e conservar a grafia e ordem dos argumentos. Layouts salvos anteriores, com os encaixes, devem continuar abrindo; o restore real do Blockly participa da prova.
4. Testar alteração da escolha, ids desconhecidos, palavra reservada como texto comum, código não reconhecido, ida e volta e workspace legado salvo. Verificar que AST, compilação e quantidade de blocos continuam iguais fora da escolha explicitamente editada.
5. Rodar um arquivo por processo: testes novos, catálogo, ida e volta, negativas, revisão e exemplos gerados. Tipos globais no CI, sem competir com a MP-39 pela memória local. Fazer review do diff antes do commit.

Não fornecer `sz`, abrir rede, aprovar release Python ou ativar a extensão nesta alteração. A MP-22 continua sendo uma dependência real do aceite da MP-30.
