# Passos

Mostra onde a pessoa está numa tarefa de poucos passos que troca de tela.

## Quando usar

- **Usar:** Ao mostrar uma criação no Mural: Escolher, Combinar e Pedir.
- **Não usar:** Na aula, que tem a barra dela, nem com mais de quatro passos.

## Como é

- **Partes:** Uma bola com o número e o nome de cada passo. O que já foi feito fica verde com o desenho de certo. Numa explicação que está toda à vista, a peça `Numero` põe só a bola azul ao lado de cada passo; `suave` é a bola azul clara, para uma lista em que cada item abre uma explicação. Numa janela que faz uma pergunta por vez, `QualPasso` diz "Passo 2 de 3" com uma barrinha para cada um. Quando o próprio Estúdio está fazendo os passos (juntar os arquivos, montar o jogo), eles ficam um embaixo do outro, com `emPe`. A explicação com o desenho do botão de cada passo é o `PassoAPasso`: em lista, ou `ladoALado` na janela.
- **Texto:** Uma palavra por passo, sempre um verbo.
- **Para todos usarem:** O leitor de tela diz "Passo 2 de 3", qual é o de agora e quais já foram feitos.

## O que muda por faixa

Só o tamanho.

## No código

- **Peça:** `Passos`, `QualPasso` e `PassoAPasso`, em `packages/ui/src/kids/passos.tsx`
- **Substitui:** Os três passos do Mural do Explorador
