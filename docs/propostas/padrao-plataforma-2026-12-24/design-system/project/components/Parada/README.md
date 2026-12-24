# Paradas e convite do mapa

A parada abre um jogo; o convite no alto leva direto para a parada certa.

## Quando usar

- **Usar:** Em toda biblioteca: um caminho com lugares, paradas e o desafio final no fim.
- **Não usar:** Lista de texto como primeira vista.

## Como é

- **Partes:** Círculo com desenho, número, nome inteiro e três estrelas. Convite com o nome da parada e a seta.
- **Texto:** "Começar", "Continuar", "Jogar de novo". O nome da parada em até duas linhas, sem corte.
- **Para todos usarem:** Lida como "Parada 3, Onde guardar?, 2 de 3 estrelas".

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Ilhas grandes, sem número. Zappy na parada de agora. |
| Explorador | Entra o número. O mapa pode crescer para baixo. |
| Construtor | Os lugares mostram "2 de 5". |
| Inventor | A parada mostra as três rodadas. |
| Arquiteto | Cenário mais leve. Entra "Todas as paradas", com busca. |
| Visionário | Barra de progresso em cada lugar. |
| Realizador | Caminho com paradas menores, busca e pendentes à vista, sem Zappy. |

## No código

- **Parte de:** `public/computacao-faisca` (desenho) e `faisca-mapa.tsx` (código)
- **Substitui:** Os 8 desenhos de mapa e a lista `library-step.tsx`
