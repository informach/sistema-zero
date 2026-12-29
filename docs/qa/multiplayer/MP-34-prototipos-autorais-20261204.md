# MP-34: protótipos alterados no documento autoral

## Aceite

[Execução `47447049916`](https://github.com/informach/sistema-zero/actions/runs/47447049916), fonte `7273329bb6a0213762f38b1709f02313122c2485`: 21 testes pela configuração canônica, tipos completos do Estúdio e Biome aprovados. São sete cenários nos três navegadores, com isolamento de sites no Firefox e zero retries. Os três blobs de fonte foram comparados com a árvore qualificada antes do commit.

O lote acrescenta uma família de ataques de protótipo ao programa salvo que passa pelo compilador, pela fábrica do `PreviewIframe` montado, pelo SDK, pelo motor nativo e pelo Worker qualificado. Não foi preciso alterar código de produção, aumentar limites, modificar permissões ou regenerar arquivos.

## Prova

O próprio programa autoral substitui seis métodos: `WeakMap.prototype.get/set` e `Map.prototype.get/set/values/forEach`. Os hooks procuram o formato de vínculo privado já coberto pela revisão da porta nativa, com `binding.apply`.

O teste não presume que o ataque foi instalado: antes da partida, um objeto de controle pertencente ao programa passa pelo hook e produz exatamente uma captura. O contador é então zerado.

Depois de pelo menos 60 ticks reais, nas quatro telas:

- As consultas da API autoral continuam respondendo com a vaga correta e quatro jogadores.
- Os hooks permanecem ativos, mas não capturam vínculo privado.
- Uma tentativa de associar um `Proxy` forjado é recusada sem chamar seus traps de leitura ou de descritor.
- O teclado real continua movendo o personagem nativo do jogador 1, com o kernel decidindo o movimento.
- A inspeção drenada repete as negativas nas quatro telas.
- Encerrar a sala termina as execuções e reduz as instâncias de kernel a zero.

Cada documento possui seu próprio realm; a alteração de protótipos da criança não modifica o pai nem outras participações. A prova observa somente contadores e dados públicos, sem exportar as capacidades procuradas.

## Revisão e limites

Os hooks são parte do jogo hostil de teste, não uma implementação alternativa da ponte ou do motor. O detector tem controle positivo, a recusa do objeto forjado tem contagem de traps e o caminho legítimo continua sendo exercitado. Esses controles impedem aceitar um ataque que nunca foi instalado, uma janela que não abriu ou uma partida que parou antes da inspeção.

Este aceite amplia a qualificação dos três navegadores e preserva os cenários anteriores, incluindo as 31 operações e a revogação ao trocar de projeto. Ele cobre essa família de ataques a coleções e referência forjada; não substitui toda a auditoria de sandbox, privacidade entre participantes, toque e recomeços de documentos.

O CI completo `47445765269`, sobre `faba17284`, continua uma conferência separada da implementação de produção. Este lote muda somente as provas. A seção 3 do plano nativo e as MP-30 a MP-38 permanecem abertas. Não houve deploy nem banco compartilhado.
