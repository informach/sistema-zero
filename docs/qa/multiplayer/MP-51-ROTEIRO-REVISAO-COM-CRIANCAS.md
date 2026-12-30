# MP-51: roteiro da revisão de compreensão com crianças (29/12/2026)

Este roteiro é para a equipe conduzir a última parte da MP-51: ver, com crianças de verdade, se os
projetos de referência do Multiplayer são entendidos. As provas de máquina já cobrem o resto
([recibo das referências](MP-51-REFERENCIAS-20261224.md) e
[recibo do e2e e da execução nativa](MP-51-E2E-E-NATIVO-20261229.md)). A caixa da MP-51 na
[matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md) só fecha
depois desta revisão, registrada num recibo próprio.

A revisão não testa a criança. Ela testa o exemplo: se a criança não entende, quem muda é o exemplo,
o passo a passo ou a tela.

## Antes da sessão

- **Autorização:** o responsável pela criança autoriza por escrito a participação, a observação e
  as anotações. Sem gravação de rosto nem de voz; se a equipe quiser gravar a tela, pede essa
  autorização à parte. Nenhuma anotação leva nome completo, escola ou foto: cada criança vira um
  código (C1, C2...) com a faixa e o dia.
- **Quem conduz:** uma pessoa da equipe conduz e outra anota. O responsável pode ficar perto, sem
  ajudar a jogar.
- **Onde:** o laboratório da equipe é uma tela só, com um teclado. Para que cada criança jogue no
  próprio computador, use a sala online da equipe na staging (aba "Quatro jogadores", seção da sala
  online) ou o pacote da rede de casa ("Baixar o código", nos exemplos Python), com dois a quatro
  computadores na mesma rede. Confira tudo antes de as crianças chegarem: abrir a sala, entrar com
  todos e jogar uma rodada inteira.
- **Quantas crianças:** de duas a quatro por sessão, da mesma faixa. Pelo menos duas sessões por
  faixa revisada, com crianças diferentes.
- **Tempo:** até 40 minutos por sessão na Faísca e no Explorador, até 60 minutos nas outras faixas,
  com pausa no meio.
- **Quais exemplos:** os do motor que a faixa já usa (tabela abaixo). Em cada sessão, no máximo dois
  modos (por exemplo, cooperação e turnos), sempre na ordem do percurso: cooperação, turnos, ação e,
  por último, o híbrido.

## Como conduzir cada exemplo

1. **Antes de jogar:** leia em voz alta o nome e o resumo do exemplo, como estão na seção
   "Exemplos de referência". Pergunte o que a criança acha que vai acontecer. Anote a resposta com
   as palavras dela.
2. **Primeira rodada sem ajuda:** deixe jogar. Não explique as teclas além do que a tela mostra.
   Anote quanto tempo leva até a primeira jogada certa e onde a criança trava.
3. **Perguntas depois da rodada** (as da faixa, abaixo). Pergunte uma de cada vez e espere. Não
   corrija na hora: anote e siga.
4. **Segunda rodada:** agora com o passo a passo do exemplo lido junto. Anote o que mudou.
5. **Mudança pequena (a partir do Construtor):** peça uma mudança só (a meta, o alvo, o passo
   máximo) e veja se a criança acha onde mudar e explica o que vai acontecer na sala.

## O que observar em todas as faixas

- Entende que cada um mexe só o seu personagem.
- Entende que o placar é um só, igual na tela de todo mundo.
- Espera a vez sem precisar de lembrete depois da primeira rodada (turnos).
- Entende por que um pedido foi recusado (fora da vez, longe da bandeira, depois do fim).
- Sabe dizer quem venceu e por quê, ou que a turma venceu junta (cooperação).
- Ninguém fica sem jogar por mais de uma rodada; ninguém fica irritado com outra criança por causa
  de uma regra que não entendeu.
- Palavras que a criança usa para falar da sala, da vez e do placar (servem para ajustar a tela e o
  passo a passo).
- Sinais de cansaço, frustração ou tédio, e em que momento aparecem.

Anote também o que a tela mostrou de confuso: texto que ninguém leu, tecla que ninguém achou, aviso
que sumiu rápido.

## Por faixa

As faixas seguem o Guia de Perfis Pedagógicos. A idade orienta a oferta; a observação orienta o
apoio.

### Faísca (5 e 6 anos)

- **Exemplos:** Jogo 2D (Pomar da Turma e Torre de Caixas). A equipe lê tudo em voz alta; a criança
  só joga.
- **Perguntas:**
  - Quem mexe o seu bichinho? E o do seu amigo?
  - Quantas maçãs a turma pegou? Na tela do seu amigo também?
  - De quem é a vez agora? Como você sabe?
  - O que acontece quando a turma pega todas?
- **Observar:** aponta para o próprio personagem na tela; espera a vez com um lembrete; comemora
  junto quando a turma completa a meta. Não exigir leitura nem explicação longa: vale apontar e
  mostrar.

### Explorador (7 e 8 anos)

- **Exemplos:** Jogo 2D (os quatro) e Turtle (Constelação da Turma e Escada de Traços).
- **Perguntas:**
  - Se você pegar uma maçã, ela some na tela de todo mundo? Por quê?
  - Na torre, por que a sua jogada não valeu quando não era a sua vez?
  - Na bandeira, você apertou e não ganhou. O que faltou?
  - Conte para mim, com as suas palavras, como se ganha este jogo.
- **Observar:** usa "a sala" ou "o jogo" para dizer quem decide; entende a recusa sem achar que o
  jogo quebrou; consegue contar as regras para outra criança.

### Construtor (9 e 10 anos)

- **Exemplos:** Jogo 2D Avançado, Turtle e Pygame Zero (os três modos), Jogo 3D (cooperação e
  turnos).
- **Perguntas:**
  - O que é da turma toda e o que é só da sua tela? Dê um exemplo de cada.
  - Por que o jogo não deixa passar do alvo, mesmo na sua vez?
  - Se duas pessoas apertam ao mesmo tempo perto da bandeira, quem ganha? Quem decide?
  - Mude a meta de 6 para 4. O que vai acontecer na tela dos outros?
- **Observar:** separa o placar (da sala) do aviso (da tela); acha no código a parte das regras e a
  parte da tela (o comentário "2. O jogo na sua tela"); prevê o efeito de uma mudança antes de rodar.

### Inventor (11 e 12 anos)

- **Exemplos:** pygame-ce, Raylib 2D, Jogo 3D e Jogo 3D Avançado (os três modos), os híbridos do
  Jogo 2D e do Pygame Zero.
- **Perguntas:**
  - No híbrido, o que faz o jogo passar dos baús para a escolha da equipe? E da escolha para as
    estrelas?
  - Por que o pedido de abrir o baú diz qual baú é?
  - Onde está a regra que recusa a jogada fora da vez? Leia para mim.
  - Que mudança você faria para o jogo ficar mais justo para quem chega depois?
- **Observar:** explica as fases pelo estado da sala; lê um bloco de regra e diz o que ele recusa;
  propõe uma mudança e confere com a turma se funcionou.

### Arquiteto (13 e 14 anos)

- **Exemplos:** todos os motores, inclusive Mundo 3D e Raylib 3D, e os três híbridos.
- **Perguntas:**
  - Por que a tela só mostra o que a sala confirmou, e não o que você apertou?
  - O que muda se cada tela contasse o próprio placar?
  - Escreva uma regra nova (por exemplo, um tempo máximo para a vez) e diga como testar com quatro
    pessoas.
  - No pacote da rede de casa, o que acontece quando chega uma quinta pessoa?
- **Observar:** usa estado compartilhado e pedido com as próprias palavras; planeja um teste com
  quatro jogadores; entende a recusa da quinta pessoa.

### Visionário (15 a 17 anos) e Realizador (18 anos ou mais)

- **Exemplos:** todos, com foco em Python (pacote da rede de casa) e nos híbridos.
- **Perguntas:**
  - Desenhe as três fases do híbrido e o que cada pedido precisa para ser aceito.
  - Como você garantiria que um item conta uma vez só, se duas pessoas encostam juntas?
  - Que parte do exemplo você mudaria para ensinar uma criança da Faísca? E o que deixaria igual?
- **Observar:** explica o resultado único e o fim final; adapta o exemplo para outra faixa; aponta
  texto de tela que uma criança menor não entenderia.

## Depois da sessão

- **Registro:** uma linha por criança e por exemplo, com o código da criança, a faixa, o exemplo, as
  respostas (com as palavras dela), onde travou e quanto tempo levou.
- **Decisão por exemplo:** "entendido" (a maioria responde certo depois da segunda rodada),
  "ajustar texto" (entende jogando, mas o passo a passo ou a tela confundem) ou "ajustar exemplo"
  (a regra não faz sentido para a faixa). Para cada ajuste, abra a mudança no catálogo
  (`packages/studio/src/examples/multiplayer/`) e rode de novo as provas de máquina.
- **Recibo:** `docs/qa/multiplayer/MP-51-REVISAO-COM-CRIANCAS-<data>.md`, com as sessões, o registro
  sem dados pessoais e as decisões. Só então a caixa da MP-51 fecha na matriz.
