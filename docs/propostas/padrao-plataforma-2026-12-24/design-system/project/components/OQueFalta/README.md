# O que falta para seguir

Um caminho com um desenho por passo: a pessoa vê o que já fez, o que é agora e o que vem depois.

## Quando usar

- **Usar:** No pé da aula, à esquerda do botão de seguir. É o único lugar que diz o que falta.
- **Não usar:** Repetido em cima do bloco. Com um desenho diferente do que está no título do bloco.

## Como é

- **Partes:** Um desenho por passo, com o desenho e a cor do bloco que pede aquilo. O feito fica verde, com o certo. O de agora ganha o contorno amarelo. O trilho entre eles enche; no vídeo, enche enquanto a pessoa assiste. Sem passo nenhum, sobra a frase com um desenho.
- **Texto:** A palavra é a do bloco: "Assista", "Jogue", "Objetivos", "Envie". A frase diz a ação: "Veja o vídeo até o fim."
- **Para todos usarem:** É uma lista: cada passo é lido com "feito", "é a vez deste" ou "depois". O Ouvir lê a frase do passo da vez.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Desenhos com a palavra embaixo e Ouvir. Sem frase e sem número. |
| Explorador | Igual à Faísca, menor. |
| Construtor | No lugar das palavras entra uma frase curta ao lado. O Ouvir sai. |
| Inventor | Entra a porcentagem do vídeo: "Veja o vídeo até o fim. 40%". |
| Arquiteto | O caminho encolhe e a frase continua. |
| Visionário | Igual ao Arquiteto. |
| Realizador | Igual ao Arquiteto. |

## No código

- **Peça:** `OQueFalta`, em `packages/ui/src/kids/o-que-falta.tsx`. Os passos saem de `packages/member-shell/src/lib/passos-da-parte.ts`
- **Substitui:** As frases "Para seguir: …" e a barra solta do vídeo, que pediam leitura na Faísca e no Explorador
