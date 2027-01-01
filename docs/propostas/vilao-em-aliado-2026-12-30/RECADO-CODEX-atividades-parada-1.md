# Recado: dez atividades, resposta da Parada 1

**O visual está aprovado. Pode seguir para o passo 5 (resto da aula 2 e aulas 4, 5, 6 e 7).** As telas estão fiéis aos prints, e os textos da
aula 3 batem com o pedido.

Antes de copiar as peças para as outras aulas, acerte os pontos abaixo. Quase todos estão em `shared.tsx` e `activities.css`, então o conserto
vale para todas. Não precisa parar de novo por causa deles: mostre o resultado na Parada 2.

## Para acertar

1. **Com filha, o texto sai errado.** `Frame` troca "seu filho" por "sua filha" e deixa o "do": "trabalhar a favor do sua filha". Troque junto
   "do seu filho" por "da sua filha", "no seu filho" por "na sua filha", "pro seu filho" por "pra sua filha" e "o seu filho" por "a sua filha". Acrescente um teste com
   os "Pra quê" das atividades, na versão com "ela".
2. **O resumo pode se contradizer.** O cartão mostra o jeito que a pessoa tocou, mas a frase é sempre a do jeito que cabe. Quem tocou em "Fazer
   junto" na segunda e escolheu a frase da pista lê "Fazer junto. A pista foi por mensagem." No resumo, use o jeito do momento (`item.method`). Assim
   o título "você usou os três jeitos" também fica verdadeiro. O pedido não dizia isso com clareza.
3. **A ideia combinada pode virar outra.** "Vou tentar" guarda a distância a partir do tipo de dia (`offset`). Se o tipo de dia mudar
   depois, por outra atividade ou pela ferramenta, o mesmo número passa a apontar para outra frase. Guarde o número da própria frase.
4. **A letra está maior e mais pesada que no print, e empurra a cena para baixo.** Em 360 px, a cena da aula 3 começa a uns 430 px do alto
   do cartão. Somando o cabeçalho da aula, ela fica fora da primeira tela de 360 × 640. No celular, use 15 px na linha embaixo do nome e no
   "Pra quê", 16 px no texto comum e peso normal. O negrito fica para títulos, perguntas e opções.
5. **A opção tocada não pode mudar de peso.** Hoje ela passa para 800, o texto fica mais largo e pode quebrar em outra linha bem na hora do toque. Marque só
   com a borda, o fundo e o sinal de feito. A linha de baixo de "Fazer junto", "Dar uma pista" e "Escolher uma atividade" também não engrossa.
6. **Detalhes do print que faltaram:**
   - "Ele exercitou": o nome da habilidade em negrito ("**Flexibilidade.** Largou a ponte...").
   - "Quem pensou aqui?": a segunda linha do texto começa embaixo do texto, e não embaixo do quadradinho.
   - Dias da semana: o sinal de feito está colado no nome ("✓Seg"). Dê um espaço.
7. **Voltar um dia apaga o sinal dos outros.** O verde depende de estar antes do dia aberto. Use "já respondeu" para o sinal e para liberar o toque.
   Quem volta de sábado para segunda continua vendo quarta e sexta feitas e pode voltar direto para onde estava.
8. **"Ouvir", no alto, lê os botões da tela** ("Theo, 8 anos, Ouvir, Fazer de novo"), porque usa o texto inteiro da seção. Leia o nome, o "Pra quê", a
   cena, a pergunta, as opções e a resposta que já apareceu.
9. **Ao terminar, a atividade inteira fica desligada enquanto guarda** (`fieldset disabled={busy}`). Não deixe a tela piscar nem apagar. O `project-play`, no
   mesmo arquivo, já resolve isso.
10. **O CI completo está vermelho:** `packages/familia/tests/semana.test.ts`, linha 61, erro de tipo TS2769 no `toEqual`, em `typecheck-3`. O CI focado não roda nesta
    branch, porque a mudança alcança 50 pacotes. Use o completo.

## Na Parada 2, mande também

- Cada atividade **dentro da página da aula**, com o cabeçalho e os botões de baixo. Agora ela apareceu solta. Inclua a primeira tela, sem rolar, em 360 × 640.
- Uma foto com **filha**, uma **sem filho cadastrado** e uma com o caminho das frases ◆, inclusive o resumo da aula 3.
- O resultado do CI completo e do WebKit na última versão do código.

Continua valendo o resto do pedido: não troque as atividades do curso, não publique aula e não mexa na produção.
