# Robô de inspeção

Programar um robô simulado com deslocamento, sensor e condição de segurança.

EM13CO16 · EM13CO02 · EM13CO11

## Entre os canteiros

computacao-visionario-a05-p01

Um robô se desloca numa grade. Norte significa uma casa para cima e leste uma casa para a direita. O centro está interditado. A sequência deve evitar o obstáculo e chegar ao sensor no canto oposto. Você pode distribuir os movimentos de mais de uma maneira.

**Na tela.** Acender cada célula visitada e parar em colisões.

**Faça você.** Chegue ao sensor em quatro movimentos sem passar pelo centro.

**Pistas.** A primeira curva não pode levar ao centro. Use duas casas para cima e duas para a direita.

## Pare antes do obstáculo

computacao-visionario-a05-p02

O caminho pode mudar. Agora o robô usa um sensor antes de cada avanço. Com uma casa livre ele anda. Diante de um obstáculo precisa parar, mesmo quando o plano original mandava continuar. Teste a regra em três leituras sucessivas.

**Na tela.** Mostrar sinal, decisão e posição para cada leitura em uma pista reta.

**Faça você.** Avance nas casas livres e pare quando o sensor detectar a caixa.

**Pistas.** A primeira leitura permite andar. O robô precisa ficar na posição 2.

## Para observar

Desenhe a rota antes de rodar. Troque quem prepara o teste e quem observa o sensor. Experimente os dois percursos possíveis.
