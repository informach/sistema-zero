# Quanto já foi feito

Mostra o caminho andado: em bolinhas, na barra, no anel do dia ou na semana.

## Quando usar

- **Usar:** As partes da aula e as etapas em bolinhas até o Inventor; a barra do Arquiteto em diante. O anel é a meta do dia e a semana são os dias seguidos. Na página Dias seguidos, `fogo` troca o visto pelo foguinho.
- **Não usar:** Sem o número escrito ao lado.

## Como é

- **Partes:** Feita em amarelo com o visto, a de agora em branco ou azul, as outras apagadas. A barra é verde.
- **Texto:** "2 de 4 partes", "Agora: Monte".
- **Para todos usarem:** Diz o que mede e o número. A parte de agora é dita, e não só pintada.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Estrelas e bolinhas grandes. |
| Explorador | Número com o nome embaixo. |
| Construtor | Número com o nome ao lado. |
| Inventor | Igual ao Construtor, e entra o anel da meta do dia. |
| Arquiteto | Barra com a conta. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `Progresso`, `Anel`, `BarraDePartes`, `Bolinhas` e `Semana`, em `packages/ui/src/kids/progresso.tsx`
- **Substitui:** PartesNumeradas, KidsProgress, TrilhaBarra e as barras feitas à mão
