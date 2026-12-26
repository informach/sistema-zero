# Objetivos do projeto

Diz o que o projeto precisa ter e confere cada item.

## Quando usar

- **Usar:** Embaixo da ferramenta, na atividade "Crie" que pede uma conferência.
- **Não usar:** Para o passo a passo, que fica na aula. Com uma figura que entregue a resposta, como a seta ou o número certo.

## Como é

- **Partes:** O título, que abre e fecha a lista, "Verificar projeto" e a barra com uma parte por objetivo. Na Faísca e no Explorador cada parte tem as figuras do objetivo: o personagem e os blocos. Depois de verificar a lista abre: o que passou fica branco com o certo; o que falta fica amarelo, com a dica. O extra diz "Não precisa para seguir. Vale XP!". Na tela toda, fica no pé e a lista sobe por cima do trabalho.
- **Texto:** Cada objetivo diz o que tem que acontecer: "O robô chegou ao foguete."
- **Para todos usarem:** As figuras vêm dos mesmos blocos que a criança usa. O resultado é lido junto do objetivo, e não depende da cor.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Figuras no lugar da conta, e um Ouvir em cada objetivo. |
| Explorador | Igual à Faísca. |
| Construtor | As figuras saem. Entram a conta ("1 de 2 cumpridos"), a barra e "Passou" ou "Ainda não" em cada objetivo. |
| Inventor | Igual ao Construtor. |
| Arquiteto | Igual ao Construtor. |
| Visionário | Igual ao Construtor. |
| Realizador | Igual ao Construtor. |

## No código

- **Peça:** `ObjetivosDoProjeto`, em `packages/ui/src/kids/objetivos.tsx`. As figuras saem de `packages/core/src/learning/objective-symbols.ts`
- **Substitui:** O cartão de objetivos do Estúdio na aula e os selos do Explorador
