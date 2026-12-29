# Ajuda ao lado do trabalho

Mostra os três passos do que a pessoa está fazendo, sem tirar a pessoa do trabalho.

## Quando usar

- **Usar:** No botão "Me ajuda" ou "Como fazer" da barra, no Estúdio, no Pinta, no Molda e no Pensa.
- **Não usar:** Por cima do desenho, da mesa ou dos blocos. Para uma lição inteira, que mora em Como fazer.

## Como é

- **Partes:** O nome, o Ouvir e o Fechar; três passos com o botão de cada um, o número e o que fazer; outras ajudas da mesma ferramenta, que abrem no mesmo painel; no pé, "Chamar um adulto" ou "Ver tudo em Como fazer".
- **Texto:** Um verbo por passo, com o nome que o botão tem na tela: "Escolha o Balde."
- **Para todos usarem:** Esc fecha e o foco volta para o botão da barra. O trabalho continua ativo ao lado.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Uma janela com três figuras grandes, Ouvir e "Chamar um adulto". |
| Explorador | Coluna à direita, com Ouvir e "Chamar um adulto". |
| Construtor | Entra a busca. No pé, "Ver tudo em Como fazer". |
| Inventor | Igual ao Construtor. |
| Arquiteto | Igual ao Construtor. |
| Visionário | Igual ao Construtor. |
| Realizador | Igual ao Construtor, com os nomes das ferramentas originais. |

## No código

- **Peça:** `useAjudaAoLado` e `ComAjudaAoLado`, em `packages/member-shell/src/components/creator/ajuda-ao-lado.tsx`, com o `PainelDoEditor`, o `PassoAPasso` e o `LugarDoPainel` de `packages/ui/src/kids`. A ferramenta marca o lugar com `<LugarDoPainel />` no fim da linha do trabalho
- **Substitui:** A janela de dicas da Faísca e o link que saía da ferramenta
