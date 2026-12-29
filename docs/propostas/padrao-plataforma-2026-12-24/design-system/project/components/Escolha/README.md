# Cartão de escolha

É a opção que a pessoa toca para escolher ou responder.

## Quando usar

- **Usar:** No quiz, no desafio final, no simulado, ao pedir ajuda, ao contar que algo incomodou, ao escolher o jogo que vai para o Mural e ao criar um projeto.
- **Não usar:** Para arrastar peças.

## Como é

- **Partes:** Figura, letra ou a arte de uma criação, e um texto curto. Numa janela de criar, uma frase embaixo do nome e, se preciso, um botão da própria opção, como "Ver rodando". A pergunta de poucas palavras, como "Em que linguagem?", é a `EscolhaCurta`, com o desenho das abas. Opções em níveis, como os modelos prontos, usam `EscolhasPorNivel`: uma coluna por nível. A escolhida ganha contorno azul e fundo claro; com arte, ganha também o desenho de certo no canto. Poucas opções curtas ficam lado a lado, com a marca redonda.
- **Texto:** Na Faísca, uma ou duas palavras e sempre uma figura.
- **Para todos usarem:** O que mostra a escolha é o contorno. A certa e a que ainda falta têm também desenho e palavra.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Três cartões grandes com figura. |
| Explorador | Figura e frase curta. |
| Construtor | Em lista, com letra. Figura quando ajuda. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Lista mais compacta. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `Escolhas`, `EscolhasPorNivel`, `Pergunta` e `EscolhaCurta`, em `packages/ui/src/kids/escolha.tsx`
- **Substitui:** Alternativas do formulário genérico, `.option` das bibliotecas, chips dos Recados
