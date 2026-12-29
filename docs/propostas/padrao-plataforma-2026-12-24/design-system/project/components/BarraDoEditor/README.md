# Barra das ferramentas

É a mesma barra no Estúdio, no Pinta, no Molda e no Pensa, com cada coisa no seu lugar, nas sete faixas.

## Quando usar

- **Usar:** Com uma criação aberta. O trabalho ocupa a tela toda, com as ferramentas nas bordas.
- **Não usar:** Opção flutuando por cima do desenho. Sobra vazia dos lados.

## Como é

- **Partes:** Esquerda: Voltar, miniatura, nome, Guardado. Meio: comandos da ferramenta, como Carinhas. Direita: Apoios, ajuda, Desfazer e o último botão, que é Pronto! no Pinta, no Molda e no Pensa e Compartilhar no Estúdio. Dentro da aula, Recomeçar, Reduzir e "Enviar meu projeto" entram no lugar do último botão. O aviso que pede uma ação abre embaixo da barra, na largura dela. Sem espaço, primeiro somem as palavras dos botões; no tablet em pé, Versões, Apoios e a ajuda entram em "Mais opções"; no celular ficam Voltar, o nome, "Mais opções" e o último botão.
- **Texto:** "Pronto!" termina no Pinta, no Molda e no Pensa. No Estúdio o último botão é "Compartilhar", que leva o jogo ao Mural.
- **Para todos usarem:** A ordem é a mesma nas quatro, também para o teclado.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Poucos botões, com a palavra. |
| Explorador | Entram Refazer e o lápis do nome, que no Estúdio já existem na Faísca. |
| Construtor | Entram Plano, Versões e Conferir. |
| Inventor | Entram Registro e arquivos. |
| Arquiteto | Entra Decisões. O que não cabe vai para "Mais". |
| Visionário | Entram Proposta e Entrega. |
| Realizador | A mesma barra, com tudo o que as ferramentas originais têm. Função nova entra nelas também. |

## No código

- **Peça:** `BarraDoEditor`, com o `BotaoDePainel` e o `AvisoDaBarra`, em `packages/ui/src/kids/editor.tsx`. No Pinta, no Molda e no Pensa, `BarraDaFerramenta`, com `comandos`, `paineis`, `acoes` (Versões, Baixar), `mais` (o que vai para "Mais opções") e `onMudarNome` (o lápis); no Estúdio, `BarraDaFaixa`
- **Substitui:** EditorTopbar do Pinta e do Molda, as barras do Pensa e do Cenários
