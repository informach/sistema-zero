# Rodar, Parar e Começo

Fazem o jogo andar e parar no Estúdio. O jogo só começa quando a pessoa aperta Rodar.

## Quando usar

- **Usar:** No Estúdio, livre e na aula. No Explorador, junto do jogo, com o lembrete em cima; do Construtor em diante, na barra.
- **Não usar:** Fazer o jogo andar sozinho porque um bloco mudou. Outro desenho ou outra cor para chamar o Rodar.

## Como é

- **Partes:** Rodar, Parar e, no Explorador, Começo e as três estrelas. A pílula ao lado do título diz Parado ou Rodando. Quando a criança muda um bloco, o jogo para na hora, com cada personagem onde está: o lembrete fica amarelo e o Rodar ganha um contorno amarelo por dentro, com a bandeira pulsando de leve. Os dois saem quando ela aperta Rodar, e o jogo roda inteiro, do começo.
- **Texto:** "Mude uma coisa e aperte Rodar.", "Você mudou 1 coisa. Aperte Rodar.", "2 mudanças. Rode depois de cada uma." Na aula, que manda pôr mais blocos de uma vez: "Você mudou 4 coisas. Aperte Rodar."
- **Para todos usarem:** O lembrete é lido quando muda. O botão não sai do lugar enquanto chama; só a bandeira se mexe. Para quem pediu menos movimento, fica só o contorno.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | O palco da Cena Viva continua como é hoje. |
| Explorador | Verde, com a bandeira, junto do jogo. Chama com o contorno amarelo. |
| Construtor | Azul, com o triângulo, na barra. Rodando, vira "Rodar de novo" e o Parar acende. Começo e o contorno saem. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Igual ao Construtor. |
| Visionário | Igual ao Construtor. |
| Realizador | Igual ao Construtor. |

## No código

- **Peça:** No Explorador, a folha do palco, em `packages/studio/src/official-extensions/cena-viva/palcoExplorador.ts`, e o lembrete `UmaMudancaUmTeste`, em `packages/studio/src/components/preview`. Do Construtor em diante, a `BarraDoEditor`
- **Substitui:** O jogo que recomeçava sozinho a cada bloco
