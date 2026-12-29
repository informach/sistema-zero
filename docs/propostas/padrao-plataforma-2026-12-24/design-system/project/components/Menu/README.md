# Menu lateral

Leva a qualquer parte da plataforma e fica sempre à esquerda.

## Quando usar

- **Usar:** Em todas as páginas, nos mapas, nos jogos, no desafio final, no simulado e nas galerias. Na aula e com uma criação aberta ele começa recolhido e volta pela alça.
- **Não usar:** Nunca some sem deixar a alça.

## Como é

- **Partes:** Marca, itens com quadrado colorido, ajuda, Recados, pessoa. O número do que ainda não foi visto fica numa bolinha vermelha, no menu e no botão que abre a lista.
- **Texto:** Início, Aprender, Criar, Meu espaço. Os itens a mais entram antes de Meu espaço.
- **Para todos usarem:** O item aberto tem contorno, e não só cor. Dá para andar pelo teclado.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Cinco itens: Início, Aprender, Criar, Mural e Meu espaço. |
| Explorador | Os mesmos cinco itens, menores. |
| Construtor | Mural vira Comunidade, com grupos que abrem. "Me ajuda" vira "Como fazer". |
| Inventor | Entra Oficinas. Só o grupo da página aberta fica aberto. |
| Arquiteto | Menu mais estreito, com os números da semana no pé. |
| Visionário | O mesmo menu do Arquiteto. |
| Realizador | O mesmo menu do Arquiteto. |

## No código

- **Peça:** `MenuLateral`, em `packages/community-kids/src/components/kids/moldura/menu-lateral.tsx`, com o `ItemDoMenu` de `packages/ui/src/kids/menu.tsx`. Os lugares de cada faixa vêm de `packages/core/src/kids-platform`
- **Substitui:** `aq-menu-item` e `vi-icone` como peças separadas
