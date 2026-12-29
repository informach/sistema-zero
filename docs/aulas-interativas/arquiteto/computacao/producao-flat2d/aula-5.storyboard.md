# Aula 5 · A catraca por eventos

Objetivo observável: Construir um autômato e depurar transições com uma sequência de eventos. · BNCC: EF09CO03 · EF09CO02 · Faça você: Programar a catraca para que um ingresso válido libere uma passagem só; depois, corrigir a transição que falta quando o prazo acaba.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-5.md). Voz da professora: [aulas-arquiteto.elevenlabs.txt](../vozes/aulas-arquiteto.elevenlabs.txt). Acervo e poses: [README](README.md).

## Clipe computacao-arquiteto-a05-p01 · Estados e eventos

Duração estimada: 72 s (pela fala) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `quarto-da-debinha`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No jogo que a Debinha está programando,” | conjunto | Quarto da Debinha: ela no computador, com o jogo de castelo na tela; o Dedé com o controle na mão. | Helena `apresentar`; Debinha `apresentar`; Dedé `repouso` | quarto | situar |
| 2 | “ou patrulha, ou persegue.” | detalhe | O guarda do jogo anda de um lado para o outro no muro; depois corre, com um traço de velocidade. | Helena `apontar-d` | jogo | os comportamentos |
| 3 | “Cada situação é um estado.” | detalhe | Duas caixas aparecem ao lado do jogo, com ícones: um par de pegadas lentas para patrulhando e um par rápido para perseguindo. | Helena `apresentar` | jogo | estado |
| 4 | “se ele vê o jogador, passa a perseguir;” | detalhe | Uma seta com um ícone de olho vai de patrulhando para perseguindo. | Helena `apontar-d`, câmera parada no esquema | caixas | evento |
| 5 | “se perde o jogador de vista, volta a patrulhar.” | detalhe | Uma seta com um olho fechado volta de perseguindo para patrulhando. | Helena `apontar-d` | caixas | evento |
| 6 | “se chama máquina de estados, ou autômato.” | médio da professora | Helena ao lado do esquema, com a etiqueta "máquina de estados" sobre as caixas. | Helena `apresentar` | esquema | nomear a ideia |
| 7 | “quando o jogador pulava, o guarda saía correndo atrás dele.” | detalhe | Na versão antiga do jogo, testada pelo Dedé, o personagem pula longe do guarda, e o guarda dispara atrás dele; o Dedé larga o controle. | Dedé `surpresa` | esquema | o defeito |
| 8 | “Em que estado o guarda termina?” | detalhe | O esquema com as duas caixas e as duas setas; embaixo, a sequência de eventos em dois cartões, olho e pulo. Câmera parada. **Pausa de 3 s.** | Helena `escuta`; Debinha `pensar`, boca em repouso | tudo | seguir eventos |
| 9 | “Perseguindo: o pulo não tem seta.” | detalhe | A caixa perseguindo acende depois do olho; no cartão do pulo, nenhuma seta acende. | Helena `apontar-d`; Debinha `comemorar` | setas | confirmar o aquecimento |
| 10 | “Então que seta a mais fazia o pulo mudar o guarda?” | comparação | Lado a lado: o esquema de agora e o da versão antiga, que tem um espaço vazio pulsando onde estaria uma seta a mais; nada se acende. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | justificar a transição |
| 11 | “A seta do pulo levava da patrulha à perseguição.” | detalhe | Retomar a comparação e destacar a evidência da conclusão de Helena: A seta do pulo levava da patrulha à perseguição. Quem deve disparar a perseguição é o guarda ver o jogador. | Helena `apresentar` | tela | conferir a hipótese |
| 12 | “Com essa ideia, você vai” | médio da professora | Helena volta ao primeiro plano; ao fundo, a catraca da entrada da feira, parada. | Helena `apresentar` | catraca | passar a vez |

**Termina em:** os dois esquemas do guarda lado a lado e a catraca da feira parada ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`; cenário `quarto-da-debinha`; objetos `tela-do-jogo`, `guarda-do-castelo`, `caixa-patrulhando`, `caixa-perseguindo`, `seta-ve-o-jogador`, `seta-perde-de-vista`, `seta-a-mais`, `catraca-da-feira`.

## Clipe computacao-arquiteto-a05-p02 · A seta que faltava

Duração estimada: 75 s (pela fala) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `patio-da-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O celular do Dedé tem dois estados:” | detalhe | O celular do Dedé ao lado de duas caixas com ícone: cadeado fechado e cadeado aberto. | Helena `apresentar` | pátio | estados |
| 2 | “A digital desbloqueia,” | detalhe | Uma seta com o ícone de digital vai de bloqueado para desbloqueado; outra, com o ícone do botão lateral, volta. | Helena `apontar-d`, câmera parada no esquema | caixas | transições |
| 3 | “deixou o celular na mesa do intervalo” | conjunto | Pátio da escola: o celular do Dedé desbloqueado na mesa, e ele se afastando para a fila da cantina; a Debinha olha o celular de longe. | Dedé `repouso`; Debinha `pensar` | mesa | o caso |
| 4 | “Quem colocou a careta da Debinha no meu papel de parede?” | detalhe | O Dedé volta, pega o celular e fala: na tela, a Debinha mostrando a língua. Ela acena de longe. | Dedé `falando`; Debinha `comemorar` | pátio | humor e consequência |
| 5 | “o evento tempo sem uso, saindo de desbloqueado.” | detalhe | No esquema, um espaço vazio pulsa ao lado da caixa desbloqueado, com um relógio pequeno e nenhuma seta. | Helena `apontar-d` | caixas | a transição que falta |
| 6 | “primeiro reproduza a sequência” | detalhe | Três cartões de evento em fila, digital, relógio de cinco minutos e pessoa chegando, acendem um a um; o estado fica em desbloqueado. | Helena `contar-dedos` | esquema | reproduzir |
| 7 | “o celular do Dedé continua desbloqueado?” | detalhe | O esquema e os três cartões, sem nada aceso; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Dedé `pensar`, boca em repouso | tudo | prever o defeito |
| 8 | “Continua, e qualquer pessoa mexe.” | detalhe | A caixa desbloqueado acende e continua acesa depois do relógio. | Helena `apresentar` e `joinha-cima` | setas | confirmar o aquecimento |
| 9 | “Por que acrescentar só a seta do tempo,” | comparação | Lado a lado: o esquema com o espaço vazio da seta do tempo e o mesmo esquema com a seta da digital riscada; nenhum dos dois é marcado como certo. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | mudar uma parte só |
| 10 | “A digital já funcionava.” | detalhe | Retomar a comparação e destacar a evidência da conclusão de Helena: A digital já funcionava. Teste o desbloqueio, espere o tempo previsto e tente desbloquear de novo. | Helena `apresentar` | tela | conferir a hipótese |
| 11 | “Agora é a sua vez:” | médio da professora | Helena volta ao primeiro plano; ao fundo, a catraca da entrada da feira com um leitor de ingresso apagado. | Helena `apresentar` | catraca | passar a vez |

**Voz do Dedé:** “Quem colocou a careta da Debinha no meu papel de parede?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** os dois esquemas do celular lado a lado, sem veredito, e a catraca da feira ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`; cenário `patio-da-escola`; objetos `celular-do-dede`, `caixa-bloqueado`, `caixa-desbloqueado`, `seta-da-digital`, `seta-do-botao`, `papel-de-parede-careta`, `seta-do-tempo`, `relogio-sem-uso`, `catraca-da-feira`.
