# Vista autoral de confirmações

Em 04/12/2026 foi implementada a parte de consultas e eventos do SDK, em `multiplayer-client/authoring`. O anfitrião conserva o controlador de atualizações e descarte. Somente `api` pode chegar ao programa autoral.

## Comportamento

A abertura captura as entradas antes de esperar o digest das regras. Contexto, hash canônico e projeção do destinatário usam os validadores existentes. Outra simulação, kernel, regra, vaga ou época é recusada antes da entrega. Uma retomada cerca o processo anterior e não pode regredir o relógio; o mesmo tick/revisão não pode reescrever a confirmação já observada.

As consultas retornam jogador, participantes conectados, vez, campos globais públicos, placar e resultado confirmado. Valores estruturados retornam cópias. Campos do servidor, equipe inexistente e consultas após descarte são recusados. O resultado preserva a época do vencedor.

O início é ativado explicitamente depois de registrar os callbacks. Entrada, saída, mudança de global e conclusão de objetivo derivam de efeitos confirmados. O cursor canônico não esquece efeitos antigos em partidas longas. Objetivo parcial e atribuição do mesmo valor não disparam os respectivos eventos de conclusão ou mudança. O estado novo é instalado antes de chamar observadores, cada qual recebe sua cópia, e falha de um não impede os demais. Descarte durante uma entrega interrompe as chamadas seguintes.

Há no máximo 64 assinaturas. Confirmações que chegam antes da ativação conservam seus efeitos em uma fila limitada pelo orçamento canônico. Estourar o limite recusa o pacote inteiro, exigindo recuperação pelo executor; não descarta eventos silenciosamente.

## Verificação

Testes novos começaram recusando a ausência do módulo. A revisão encontrou uma reescrita possível dentro do mesmo tick/revisão: o teste reproduziu o problema, e passou depois da comparação canônica das projeções pública e privada.

- `authoring-state.test.ts`: 13 passam, 1.166 asserções, com kernel WASM qualificado.
- Cliente completo: 51 passam, 4.798 asserções, cinco arquivos, em 31,76 segundos.
- Typecheck completo do cliente: sem erros.
- Perfil oficial do studio-runtime: conferido sem regeneração.
- Biome e `git diff --check`: limpos.

Os casos positivos usam `createSimulation` e `createRecipientSnapshot` reais. A fixture acrescenta regras explícitas de atualização, objetivo, resultado e checkpoint seguro, e verifica o aceite do kernel. Casos de ataque adulteram cópias para testar a recusa. O teste longo processa 1.100 comandos reais; o reenvio combina efeitos antigos reais com um snapshot novo real, como o coalescimento do transporte, sem fabricar uma confirmação positiva.

Também foram conferidos descarte durante abertura assíncrona, erro de hash, perda de assinatura, exceção de observador, mutação de cópia, pacote conflitante seguido pelo pacote íntegro e limpeza por abort.

## Limites do aceite

Isto aceita a vista de consultas/eventos, não o SDK completo. A fachada dos 31 blocos, os vínculos autorais dos motores, a prévia efetiva, o módulo Python fornecido, admissão online, publicação e fim do direito continuam no plano. Não há acesso a banco, deployment ou ativação da extensão nesta entrega. As MP-30 à MP-38 não são marcadas completas por este lote.
