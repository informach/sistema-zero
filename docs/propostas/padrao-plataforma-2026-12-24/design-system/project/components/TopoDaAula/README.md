# Alto da aula

Mostra a saída e quanto falta, igual em toda aula.

## Quando usar

- **Usar:** Em toda aula, de curso de jogo ou de biblioteca de vídeo.
- **Não usar:** Na página do curso.

## Como é

- **Partes:** Fechar, barra das partes e ajuda. É o alto que já existe hoje; muda o Fechar, que passa a ser o mesmo quadrado de toda a plataforma.
- **Texto:** "Sair da aula", "Parte 2 de 5".
- **Para todos usarem:** A barra diz em que parte está. A parte de agora tem contorno, e não só cor.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Barra inteira e três estrelas. A ajuda fica no pé. |
| Explorador | A barra é dividida em partes. Entram as moedas e "Me ajuda". |
| Construtor | Entra o nome da aula. O botão vira "Preciso de ajuda". |
| Inventor | Igual ao Construtor. |
| Arquiteto | Embaixo do nome entra "Parte 2 de 5". Entram os pontos da aula e "Como fazer". |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `AltoDaAula`, em `packages/community-kids/src/components/kids/aula/alto.tsx`, com a `BarraDePartes`
- **Substitui:** Os três altos por faixa e o KidsLessonProgress
