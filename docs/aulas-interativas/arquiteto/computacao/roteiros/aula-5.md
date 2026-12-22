# A catraca por eventos

Construir um autômato e depurar transições com uma sequência de eventos.

EF09CO03 · EF09CO02

## Estados e eventos

computacao-arquiteto-a05-p01

[engaging, energetic, conversational voice] No jogo que a Debinha está programando, o guarda do castelo faz só duas coisas: ou patrulha, ou persegue. Cada situação é um estado. O que faz trocar de estado é um evento: se ele vê o jogador, passa a perseguir; se perde o jogador de vista, volta a patrulhar. [curious] No desenho, os estados viram caixas e os eventos viram setas entre elas. Um sistema assim se chama máquina de estados, ou autômato. Na versão antiga, quando o jogador pulava, o guarda saía correndo atrás dele. [interested, animated voice] Começando em patrulha, o guarda vê o jogador, e o jogador pula. Em que estado o guarda termina? Aponte. [short pause] [pleased, lively voice] Perseguindo: o pulo não tem seta. [thoughtful] Então que seta a mais fazia o pulo mudar o guarda? Por que ela não deveria existir? [short pause] [upbeat, encouraging voice] Guarde essa ideia, porque daqui a pouco é você quem vai programar a catraca da feira.

**Na tela.** No "No jogo que a Debinha está programando", quarto da Debinha: ela no computador, com o jogo de castelo na tela; o Dedé com o controle na mão. No "ou patrulha, ou persegue.", o guarda do jogo anda de um lado para o outro no muro; depois corre, com um traço de velocidade. No "Cada situação é um estado.", duas caixas aparecem ao lado do jogo, com ícones: um par de pegadas lentas para patrulhando e um par rápido para perseguindo. No "se ele vê o jogador, passa a perseguir", uma seta com um ícone de olho vai de patrulhando para perseguindo. No "se perde o jogador de vista, volta a patrulhar.", uma seta com um olho fechado volta de perseguindo para patrulhando. No "se chama máquina de estados, ou autômato.", Helena ao lado do esquema, com a etiqueta "máquina de estados" sobre as caixas. No "quando o jogador pulava, o guarda saía correndo atrás dele.", na versão antiga do jogo, testada pelo Dedé, o personagem pula longe do guarda, e o guarda dispara atrás dele; o Dedé larga o controle. No "Em que estado o guarda termina?", o esquema com as duas caixas e as duas setas; embaixo, a sequência de eventos em dois cartões, olho e pulo. Câmera parada, e a cena espera. No "Perseguindo: o pulo não tem seta.", a caixa perseguindo acende depois do olho; no cartão do pulo, nenhuma seta acende. No "Então que seta a mais fazia o pulo mudar o guarda?", lado a lado: o esquema de agora e o da versão antiga, que tem um espaço vazio pulsando onde estaria uma seta a mais; nada se acende, e a cena espera. No "Guarde essa ideia", Helena volta ao primeiro plano; ao fundo, a catraca da entrada da feira, parada. Plano a plano em [aula-5.storyboard.md](../producao-flat2d/aula-5.storyboard.md).

**Faça você.** Programe a catraca para que cada ingresso válido deixe passar uma pessoa só.

**Pistas.** Execute e conte as passagens. Quantas pessoas entraram com um ingresso só? Depois da primeira passagem, em que estado a catraca ficou? É o estado certo para quem chega sem ingresso?

## A seta que faltava

computacao-arquiteto-a05-p02

[curious] O celular do Dedé tem dois estados: bloqueado e desbloqueado. A digital desbloqueia, e o botão do lado bloqueia. Só que ele tirou o bloqueio por tempo e deixou o celular na mesa do intervalo. [playful] Quem colocou a careta da Debinha no meu papel de parede? [engaging, energetic, conversational voice] Faltava uma transição: o evento tempo sem uso, saindo de desbloqueado. Para achar uma falha assim, primeiro reproduza a sequência; depois mude só a seta que faltou e teste de novo. [interested, animated voice] Depois da digital e de cinco minutos sem uso, o celular do Dedé continua desbloqueado? Responda com o polegar. [short pause] [pleased, lively voice] Continua, e qualquer pessoa mexe. [thoughtful] Por que acrescentar só a seta do tempo, sem mexer na digital? E que teste mostra que a digital ainda funciona? [short pause] [upbeat, encouraging voice] Agora é a sua vez: programe a catraca e, depois, corrija a falha de quem valida o ingresso e desiste.

**Na tela.** No "O celular do Dedé tem dois estados", o celular do Dedé ao lado de duas caixas com ícone: cadeado fechado e cadeado aberto. No "A digital desbloqueia", uma seta com o ícone de digital vai de bloqueado para desbloqueado; outra, com o ícone do botão lateral, volta. No "deixou o celular na mesa do intervalo", pátio da escola: o celular do Dedé desbloqueado na mesa, e ele se afastando para a fila da cantina; a Debinha olha o celular de longe. No "Quem colocou a careta da Debinha no meu papel de parede?", o Dedé volta, pega o celular e fala: na tela, a Debinha mostrando a língua. Ela acena de longe. No "o evento tempo sem uso, saindo de desbloqueado.", no esquema, um espaço vazio pulsa ao lado da caixa desbloqueado, com um relógio pequeno e nenhuma seta. No "primeiro reproduza a sequência", três cartões de evento em fila, digital, relógio de cinco minutos e pessoa chegando, acendem um a um; o estado fica em desbloqueado. No "o celular do Dedé continua desbloqueado?", o esquema e os três cartões, sem nada aceso; câmera parada, e a cena espera. No "Continua, e qualquer pessoa mexe.", a caixa desbloqueado acende e continua acesa depois do relógio. No "Por que acrescentar só a seta do tempo", lado a lado: o esquema com o espaço vazio da seta do tempo e o mesmo esquema com a seta da digital riscada; nenhum dos dois é marcado como certo, e a cena espera. No "Agora é a sua vez", Helena volta ao primeiro plano; ao fundo, a catraca da entrada da feira com um leitor de ingresso apagado. Plano a plano em [aula-5.storyboard.md](../producao-flat2d/aula-5.storyboard.md).

**Faça você.** Corrija a falha sem bloquear o ingresso válido.

**Pistas.** Execute a versão como está, sem mudar nada. Em que evento a catraca deveria ter mudado de estado? Das duas regras, qual foi usada no fim do prazo?

## Para observar

Escolham eventos em ordem diferente. Quem testa tenta encontrar uma sequência que deixe a catraca aberta por engano.
