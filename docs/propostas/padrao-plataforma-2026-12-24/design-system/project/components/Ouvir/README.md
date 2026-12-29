# Ouvir

Lê a tela com a voz do Zappy.

## Quando usar

- **Usar:** Ao lado do título, dentro do balão e na pergunta do jogo.
- **Não usar:** Em lugar sem a voz do Zappy pronta: nesse caso a peça não aparece. Nunca usar a voz do aparelho no lugar dela.

## Como é

- **Partes:** Alto-falante de traço e a palavra, ou só o desenho num círculo.
- **Texto:** "Ouvir", "Parar", "Tentar ouvir".
- **Para todos usarem:** Avisa quando está falando. Quem prefere pode ligar em Apoios em qualquer faixa.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Em toda tela, com a palavra. |
| Explorador | Em toda tela, com a palavra. |
| Construtor | Só o desenho. |
| Inventor | Só o desenho. |
| Arquiteto | Aparece quando "Botão para ouvir" está ligado em Apoios. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `Ouvir`, em `packages/ui/src/kids/ouvir.tsx`. Nas telas com a voz da casa, use as peças de `kids-com-voz.tsx`, na member-shell
- **Substitui:** As quatro cópias das galerias, `#audio`, `.listen` e o botão cru das três últimas faixas
