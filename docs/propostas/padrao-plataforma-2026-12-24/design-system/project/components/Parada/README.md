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
| Faísca | Ilhas grandes, com o número à direita da bola e só as estrelas embaixo, sem o nome das rodadas. O nome das ilhas fica embaixo do mapa. Zappy na parada de agora. |
| Explorador | O número passa para a esquerda, e cada ilha ganha a placa com o nome. O mapa pode crescer para baixo. |
| Construtor | Os lugares mostram "2 de 5". |
| Inventor | A parada mostra as três rodadas. |
| Arquiteto | Cenário mais leve. Entra "Todas as paradas", com busca. |
| Visionário | O mesmo mapa, com uma barra de progresso em cada lugar. |
| Realizador | O mesmo mapa, com busca e pendentes à vista. |

## No código

- **Peça:** `MapaDaBiblioteca`, em `packages/ui/src/kids/mapa`; `Parada` e `Convite`, em `biblioteca.tsx`
- **Substitui:** Os 8 desenhos de mapa e a lista `library-step.tsx`
