# MP-08: compilador comum em qualificação

Registro histórico da implementação e revisão. A qualificação foi concluída em `3071318e6`; o [relatório de aceite](MP-08.md) contém os recibos finais. Não há Multiplayer instalável, novas telas ou salas hospedadas nesta etapa.

## Implementação atual

O compilador possui uma entrada exclusiva de servidor, sem DOM. Recebe o documento v3 pelo contrato já existente, captura uma cópia antes da primeira espera, confere composição e descritor e analisa os arquivos reais de JavaScript/TypeScript ou Python. IR e Blockly guardados no documento não são aceitos como autoridade. Documentos Pro usam a mesma análise declarativa dos arquivos da árvore.

Babel faz a análise de JavaScript. O analisador Python já usado pelo Estúdio roda em CPython 3.14.2 isolado, sem executar ou importar a fonte do aluno. O executável é configuração do servidor, com caminho absoluto, tempo e saída limitados. O CI prepara essa versão depois da paridade de Wasmtime, que conserva seu CPython 3.13 certificado.

Uma configuração `mp.rules.configure(...)` ou `sz.rules.configure(...)` declara o mundo tipado. Ações usam `rules.action`, com `when` estruturado e efeitos do IR. Builders reconhecidos e constantes estáticas compõem as mesmas regras nas duas linguagens. Funções, código em string, espalhamento dinâmico, nomes reservados substituídos e declarações de regra dentro de funções/condições são recusados com localização. Constantes usadas nas regras não podem escapar para código local nem sofrer mutações. Variáveis exclusivamente de apresentação continuam disponíveis.

O catálogo tem os 31 IDs aprovados, com distinção entre declarações, expressões, efeitos, pedidos e apresentação confirmada. Vínculos locais, enumeração e controles locais não recebem autoridade: o SDK e os adaptadores das próximas tarefas enviarão somente intenção e aplicarão estado confirmado. `round_result` é consulta de apresentação ao resultado confirmado, sem inventar uma expressão de vencedor no kernel. Mudanças compartilhadas em callbacks devem ser emitidas pelo gerador como pedido de uma ação declarada, nunca como setter local autoritativo.

O resultado separa regras canônicas de evidência da fonte. JavaScript e Python equivalentes produzem os mesmos bytes de regras; linguagem e localizações não entram nesse hash. Um recibo separado vincula todos os arquivos, apresentação, materiais declarados, mapa de fonte e manifesto. O gate de comparação exige uma compilação real feita neste processo, recusa recibo serializado, fonte alterada, kernel/adaptador diferentes e mudança do mínimo de jogadores. A publicação persistente deverá chamar essa entrada novamente em MP-31, junto ao novo formato de revisão.

## Revisão realizada

- Foi reproduzida a aceitação indevida de regras dentro de funções JavaScript. A coleta agora exige declaração principal ou builder comprovadamente consumido por uma declaração estática.
- Nomes de funções/classes/importações Python também não podem substituir o namespace reservado.
- A expansão de constantes tem orçamento próprio, evitando construir um grafo exponencial antes de validar as regras.
- A cópia dos dados respeita a profundidade já admitida pelo Estúdio. O vínculo ao projeto usa hash canônico por fluxo, com prova de uma cadeia de quatro mil caches visuais, sem recorrer à serialização recursiva nem excluir conteúdo do recibo.
- Aliases de namespace ou método e acessos indiretos conhecidos são recusados. Métodos, campos e propriedades locais chamados `mp` continuam permitidos. Um teste com análise Python real também confirma que editar a fonte ou o descritor durante a espera não mistura revisões.
- O analisador Python transmite floats em hexadecimal. O compilador reutiliza o decodificador binário do Estúdio, incluindo zero, para manter igualdade exata com JavaScript.
- O teste de “definir placar” reproduziu 20 ao definir 10 duas vezes. A revisão dos extremos mostrou que baixar para uma subtração também seria insuficiente: a diferença entre dois valores válidos pode ultrapassar a magnitude permitida. Foi acrescentado `set-score` ao schema dono, geração, orçamento, validação e kernel. Ele avalia o valor uma vez e atribui diretamente. O teste nativo cruza de −1 milhão para +1 milhão, lê o valor anterior em nova atribuição e confirma a soma seguinte.
- O replay híbrido exercita essa atribuição nos cinco hosts, além de cooperação, turnos, segredos e rewind. Nenhum limite numérico, de memória, fuel ou AST foi elevado.

## Evidência intermediária

Os 19 testes direcionados cobrem coleta, cartas privadas, híbrido e mapa de 512 colisores com bytes iguais entre linguagens; os 31 IDs; documentos Pro e os dez descritores; entrada sem DOM; fonte que não é executada; captura sem getters; alterações de fonte/geometria/kernel/adaptador; constantes, limites e uso do kernel real. A última execução teve 92 asserções e nenhuma falha. A checagem de tipos focada passou.

A suíte completa do Estúdio passou nos 1.014 arquivos e 183 processos isolados. O Core completo passou em 4.636 testes e 268.273 asserções. Os typechecks Core, Studio, simulação e cliente passaram, com repetição focada após as últimas correções. Os dois builds limpos produziram o mesmo WASM de 4.750.685 bytes, hash `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`, fontes `8e4d1b8af36d6bad2686e83370b231b53e7eb9be9a6bd0921e41ed4b5c431893`. O transporte real foi qualificado novamente e o lock foi atualizado.

A paridade integrada terminou sem falhas nos quatro cenários, inclusive no híbrido que exercita `set-score`. Os recibos finais e o aceite estão registrados no relatório. A identidade visual Kids será aplicada às telas nas tarefas de interface do plano.
