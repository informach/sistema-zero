# Abertura do jogo

Na primeira vez num jogo, o exemplo vem antes da primeira rodada.

## Quando usar

- **Usar:** Quando a pessoa abre um jogo em que ainda não mexeu, nas três matérias.
- **Não usar:** Quando já existe uma estrela ou uma rodada no meio: aí o jogo abre onde parou. Dentro da aula. Na Computação do Explorador, que abre direto por causa das aulas gravadas.

## Como é

- **Partes:** A fala do Zappy, os nomes das três rodadas e a telinha escura com o jogo de verdade, sem toque. No alto da telinha, "Exemplo, passo 1 de 3" e um botão branco: "Próximo passo" e, no último, "Ver de novo". Embaixo dela, o que o passo mostra e um só botão amarelo, "Vamos!". Na Computação, a telinha mostra a primeira rodada parada, e o exemplo é a fala do Zappy. Na Matemática não há nomes de rodada, e a carta não aparece.
- **Texto:** Construtor e Inventor: "Veja o exemplo. Depois é a sua vez!" Do Arquiteto em diante: "Veja o exemplo antes de começar." O botão é sempre "Vamos!".
- **Para todos usarem:** O jogo da telinha fica fora do teclado e do leitor de tela. O exemplo da abertura não conta como ajuda; aberto depois, em "Ver exemplo", conta.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | O Zappy em cima da fala, e a telinha joga sozinha uma vez, com a mãozinha apontando o "Vamos!". |
| Explorador | Igual à Faísca, menor, com os nomes das rodadas. Na Computação o jogo abre direto. |
| Construtor | Entra o exemplo passo a passo. |
| Inventor | Igual ao Construtor. |
| Arquiteto | A frase fica mais direta. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. Na Matemática o exemplo é escrito: o caso e, depois, a conta explicada. |

## No código

- **Peça:** `Abertura` e `Telinha`, em `packages/ui/src/kids/jogo/abertura.tsx`; nos jogos em roteiro, `moldura.abertura`, e o jogo encolhe até caber com `moldura.caber`
- **Substitui:** Os jogos que abriam direto na rodada e a janela "Exemplo resolvido" do Realizador
