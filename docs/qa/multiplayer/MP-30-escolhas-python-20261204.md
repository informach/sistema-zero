# MP-30: seletores Python legíveis e compatíveis

## Implementação e revisão

Os campos `quando`, `visto por` e `ao trocar de dono` passam a oferecer escolhas em português pelo componente `FieldDropdown` existente. As opções de gatilho e visibilidade vêm da mesma definição usada pelos blocos JavaScript. Não foram criados blocos, ids, categorias, cores ou operações adicionais.

Somente uma string simples reconhecida vira seletor. Expressões, valores futuros e strings com prefixo conservam seus encaixes e sua AST, inclusive quando o compilador posteriormente recusa a regra. Textos comuns como `print("public", "input", "reset")` continuam textos comuns. O codec da chamada continua sendo o dono da sintaxe e da ordem dos argumentos.

O workspace legado da fixture foi capturado pelo Blockly real antes da mudança. Ele guarda os dois blocos no formato anterior, com encaixes de gatilho e visibilidade. A versão nova abre, salva e reabre esse arquivo conservando a AST original. O encoder respeita os encaixes do formato anterior durante a conferência canônica do layout. O restore continua validando nomes de campos, encaixes e opções; não foi relaxado nem substituído.

## Verificação local

Antes da implementação, três dos cinco testes novos reprovaram pela ausência dos seletores. Depois da implementação, os cinco passaram com 25 asserções, incluindo edição do dropdown real, salvamento, workspace anterior e recusa de opção inventada.

Arquivos executados separadamente, sem falhas:

| Grupo | Casos | Asserções |
| --- | ---: | ---: |
| Catálogo Multiplayer Python | 37 | 1.005 |
| Ida e volta nos cinco motores e compilador real | 6 | 54 |
| Negativas | 13 | 117 |
| Revisão anterior da MP-30 | 6 | 30 |
| Mapa de fonte | 3 | 13 |
| Instalação e composição | 5 | 13 |
| Blockly | 10 | 393 |
| Restauração de workspace | 1 | 6 |
| Rascunho do workspace | 9 | 68 |
| Blocos JavaScript | 48 | 571 |

`check:python-visual-examples` e `check:validation-profile` passaram sem regeneração. Biome confere os arquivos alterados. Os tipos globais e a suíte integral desta alteração ainda dependem do CI; não foram executados localmente em concorrência com a MP-39.

O orçamento do pacote inicial passou em um caso/53 asserções, sem carregar o editor ou os catálogos pesados antecipadamente.

Logs locais: `.cache/mp30-choices-*.log` e `.cache/mp30-choice-compat-*.log`. A revisão não mudou o compilador, o contrato da ponte ou a autorização das releases.

## Limites do aceite

O dicionário de tipo compartilhado e os encaixes de direção/pulo permanecem explícitos. Não foram escondidos dados arbitrários para simular a superfície JavaScript. A aprovação do módulo Python real e dos ids pela MP-22 continua pendente; não foi criado `sz` provisório nem liberada rede. Esta alteração resolve parte da apresentação infantil da MP-30, sem marcar a etapa completa.
