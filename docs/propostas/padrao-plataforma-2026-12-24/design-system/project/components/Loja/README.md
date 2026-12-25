# Peças para escolher

Mostra as roupas e os móveis, por família, com o que já é da pessoa e o que custa moedas.

## Quando usar

- **Usar:** Em Meu personagem e em Meu quarto.
- **Não usar:** Para responder uma pergunta (é o cartão de escolha) nem para mostrar criações (é a galeria).

## Como é

- **Partes:** As famílias (`Familias`): desenho em cima e palavra embaixo. A prateleira (`Prateleira`) com as peças (`PecaDaLoja`): figura, nome e "É seu", "Usando" ou o preço. As cores e os tecidos (`Amostras`) são quadrados, e a escolhida tem contorno e o desenho de certo. `Moedas` é a moeda com o número. As `Setas` andam com a peça sem arrastar, um passo por toque.
- **Texto:** O nome da peça sem a palavra da família: "Azul", e não "Pele azul".
- **Para todos usarem:** A peça sem nome à vista diz o nome e o preço para o leitor de tela.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Quatro famílias; as outras em "Mais partes". Peças sem nome, três por linha. No quarto cada família abre uma tela, e por isso vem com o desenho grande e na cor dela (`grandes`). |
| Explorador | Cinco famílias no personagem e oito no quarto. |
| Construtor | Entra o nome embaixo da peça, com quatro por linha no personagem e três no quarto. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Igual ao Construtor, mais compacto. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `Familias`, `Prateleira`, `PecaDaLoja` e `Amostras`, em `packages/ui/src/kids/loja.tsx`
- **Substitui:** As abas e as grades de peças do personagem e do quarto, e os círculos de cor
