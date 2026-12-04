# MP-34: programa autoral com as 31 operações

## Resultado e escopo

Aceito o critério final da seção 2 do plano de vínculos nativos do Jogo 2D: programa salvo com as 31 operações existentes, compilador, SDK, motor, quatro documentos opacos e Worker reais. Movimento e mudanças compartilhadas dependem do kernel; uma escrita autoral na posição nativa não cria autoridade. O lote também corrige uma falha do parser encontrada durante essa qualificação.

As MP-30 a MP-38 continuam abertas. Esta é uma bancada pela fábrica registrada no `PreviewIframe` montado, não uma ativação da interface do produto, uma publicação ou uma sala online. O descritor de compilação continua sendo o inventário controlado de teste, sem homologação de release.

## Fontes e execução

- Árvore qualificada: `92db7a6f918f65b0b35b2b10264c2b67d5497eab`.
- [Tipos completos, Biome e navegadores](https://github.com/informach/sistema-zero/actions/runs/47444387208): os jobs `types` e `browser` passaram. O workflow inteiro ficou vermelho porque a primeira chamada da bateria de regressões foi iniciada fora do pacote, sem o preload de DOM do seu `bunfig.toml`.
- [Regressões com o diretório correto](https://github.com/informach/sistema-zero/actions/runs/47444763067), árvore `3adbd696b50c5920d4ff7226a36e565b2acb36d8`: 101 arquivos, um processo por arquivo, 1.025 testes, 4.378 asserções, zero falhas e zero pulos. Inclui parsers, geradores, compilador e codecs do Multiplayer e os dois programas novos. O perfil de validação do runtime também conferiu.
- A diferença entre essas duas árvores é somente o workflow de QA. Os nove blobs de fonte foram comparados com a árvore de trabalho antes do commit.
- Tipos completos do Estúdio incluem `src`, `tests` e `e2e`; Biome conferiu 21.478 arquivos.
- Navegadores pela configuração canônica: 15 testes, Chromium, Firefox com isolamento de sites e WebKit, um worker e zero retries. Os nove testes anteriores de documentos, teclado e encerramento continuam passando; os seis novos executam cooperação e turnos.
- Kernel qualificado: `c10a1c5186323f3a1cd22d8810d0d3872519254af9347916c6f775a8361c56c6`. O spec verifica o hash do WASM antes de compilar e o navegador confere novamente os bytes recebidos.

O CI geral `47433235856`, sobre `91dda6c80`, é uma conferência anterior e separada; seu resultado não substitui a qualificação deste lote.

## O que as provas observam

O preparador compila declarações válidas e confere no mapa de fonte as 31 operações do contrato comum. A contagem não é usada sozinha como prova de comportamento.

| Operações | Observação efetiva |
| --- | --- |
| `define_shared`, `define_action_rule`, `define_objective` | Declarações do próprio programa conferidas pelo compilador e novamente pelo SDK contra o artefato aprovado. |
| `my_player`, `player_count`, `for_each_player`, `is_connected` | Cada documento enumera as quatro vagas confirmadas. Saída reduz a contagem para três; o pedido de entrada espera o ponto seguro antes de voltar a quatro. |
| `when_started`, `when_player_joined`, `when_player_left` | Início uma vez por execução; saída e entrada aparecem uma vez nos três documentos que permaneceram. O pedido de entrada não é confundido com sua confirmação. |
| `bind_player`, `use_player_controls`, `follow_player` | O programa associa o sprite nativo, seus controles e sua câmera à própria vaga. Os testes anteriores exercitam teclado e comparam poses nativas ao kernel. A regra também confirma a associação do herói existente. A escrita local de posição é recusada. |
| `spawn_shared`, `set_team` | Um projétil compartilhado do jogador 2 aparece no estado confirmado, e a equipe passa de `[1]` para `[1, 2]`. |
| `set_shared`, `shared_value`, `when_shared_changed` | O contador muda de 0 para 4 pela regra que enumera jogadores, depois para 5; cada documento recebe exatamente `[4, 5]`. O campo de servidor é recusado na API autoral. |
| `team_score`, `set_team_score`, `confirm_point` | Os quatro documentos observam a pontuação confirmada de 0 para 5 e depois 7. |
| `request_action` | O retorno prova somente encaminhamento. Os efeitos posteriores são afirmados separadamente no estado confirmado. |
| `when_objective_completed` | O objetivo chega ao alvo e dispara uma única vez por documento. |
| `current_player`, `is_my_turn`, `submit_turn`, `pass_turn` | O jogador 3 não consegue passar a vez do jogador 1. O pedido do jogador 1 entrega a vez ao jogador 2, nas quatro telas. |
| `end_round`, `start_round`, `round_result`, `declare_winner` | A rodada 1 termina sem vencedor, a rodada 2 começa com a vez correta e o resultado confirmado aponta o jogador 1 e sua época de vaga. |

Os mesmos programas passam por Código, Ponte e Blockly real. O compilador produz os mesmos bytes canônicos de regras após cada percurso e depois de reabrir o código gerado. Essa prova compara regras, não igualdade textual de apresentação ou identidade dos blocos: as chaves de loops nativos são derivadas do workspace.

## Defeito corrigido

`return mp.requestAction(...)`, `return mp.submitTurn(...)` e atribuições do retorno caíam no codec genérico de chamadas de objeto. Como não existe um bloco de valor para esse retorno, o parser fabricava uma referência de variável comum `mp`, e a análise semântica bloqueava a Ponte alegando que ela não havia sido declarada.

O codec agora distingue três resultados: consulta representável; chamada reconhecida que deve permanecer como código avançado; e expressão que não pertence ao namespace. O parser respeita essa distinção. Não se declarou `mp` como variável implícita, não se acrescentou um bloco, e não se relaxou o compilador. Namespace sombreado continua sendo um objeto comum; método desconhecido no namespace livre conserva o diagnóstico.

Controle negativo final, com os dois arquivos de produção originais: quatro falhas e um teste aprovado. Restaurada a correção: cinco aprovados e seis asserções. A suíte de 14 negativas do Multiplayer também passou localmente, antes da bateria remota completa. O perfil do runtime permaneceu válido, sem arquivo gerado alterado.

## Revisão e limites

A revisão manteve a alteração funcional em dois arquivos, `classicCodec.ts` e `parsers/js.ts`; o restante são provas e documentação. O suporte do runner do Estúdio já descobre `tests/multiplayer` em processos isolados. Não houve mudança de kernel, rede, direito, compra, catálogo, formato de documento ou serviço externo.

A primeira bateria de navegador (`47443067208`, fonte `ad99a1dd4`) aprovou 12 casos e recusou três. O teste esperava entrada imediata numa fase de `safe-checkpoint`. Foi corrigido para provar que a vaga fica esperando e só entra depois de a regra encerrar a rodada. A política do kernel e os limites de execução não foram alterados.

Permanecem para os próximos lotes: a interface do simulador usando esses documentos, os outros motores e o módulo Python, troca de projeto e demais provas hostis da prévia, publicação com recibo, admissão e reconexão remotas, autorização de execução e homologação assinada. A entrada de vaga deste teste não cria uma nova tela para o jogador que voltou e não qualifica reconexão de rede. O reinício de rodada não substitui a prova de recriação completa de documentos. Nenhuma etapa inteira foi encerrada, e não houve deploy nem banco compartilhado.
