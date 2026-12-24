# O WebKit na sala online do Multiplayer (23/12/2026)

## O que mudou

Todos os ensaios da sala online rodam também no WebKit (o motor do Safari e do iPad), no job
`multiplayer-online-browser` do CI, no runner Linux. O runner macOS não serve: ele não tem Docker, e
a sala do ensaio sobe Postgres e Redis em contêiner.

| Ensaio | Config | Navegadores |
| --- | --- | --- |
| Motores JavaScript no editor (Jogo 2D, 2D Avançado, Jogo 3D, 3D Avançado, Mundo 3D) | `studio/playwright.multiplayer-online.config.ts` | Chromium, Firefox, WebKit |
| Turtle com o Python de verdade | `studio/playwright.python-turtle-online.config.ts` | Chromium, Firefox, WebKit |
| Pygame Zero com o Python de verdade | `studio/playwright.python-pgzero-online.config.ts` | Chromium, Firefox, WebKit |
| pygame-ce com o Python de verdade | `studio/playwright.python-pygame-online.config.ts` | Chromium, Firefox, WebKit |
| A criança e o convidado pelo app Kids | `studio/playwright.multiplayer-online-kids.config.ts` | Chromium, WebKit |
| O jogo Python da sala pelo app Kids (Turtle e Pygame Zero) | `studio/playwright.python-online-kids.config.ts` | Chromium, WebKit |
| Telas do responsável e do Admin | `familia/playwright.multiplayer-supervisao.config.ts` | Chromium, WebKit |

- Os três jogos 3D (Jogo 3D, 3D Avançado e Mundo 3D) também deixaram de pular o Firefox no CI: o
  job agora tem o xvfb com o GL do Mesa, e o Firefox abre o WebGL com janela, como no job
  `studio-e2e-firefox-webgl`.
- Cada navegador tem a sua dupla de pessoas no ensaio (uma pessoa só hospeda uma sala por vez). As
  duplas novas do 3D no Firefox têm duas letras (`fa`/`fb`...): o ensaio e o editor do ensaio
  passaram a aceitar uma ou duas letras.
- O ensaio do app Kids e o da supervisão usam contas fixas, e os casos mudam as salas delas. Por isso
  cada navegador roda com o seu ensaio (`--project=chromium` e depois `--project=webkit`), que nasce
  de novo.
- O teclado é provado no WebKit nos mesmos pontos dos outros navegadores: a seta move o personagem
  em todos os motores, inclusive no app Kids.
- Os ensaios online não têm toque nem cem ciclos em nenhum navegador. Os cem ciclos do plano para
  a sala online (MP-18) são de abrir e fechar no servidor
  (`multiplayer/tests/integration/authoritative-room.test.ts`), sem navegador. Os cem recomeços com
  navegador são da sala local e já rodam no WebKit do macOS (`studio-e2e-webkit`).

## O que falhou no WebKit e por quê

Primeira rodada (QA `51369120444`): Turtle, Pygame Zero e supervisão passaram de primeira no WebKit.
No editor, o 3D Avançado falhou: a seta ficava apertada e o personagem não saía do lugar.

### Diagnóstico, por fase

O ensaio passou a guardar uma amostra da tela a cada leitura da posição, antes do prazo: quadros
desenhados em 500 ms, foco, teclas recebidas, mensagens de movimento que saíram pela rede, estado
do motor e se a sessão da criança na tela ainda vale. Depois da falha, a seta é solta e apertada de
novo (só diagnóstico). O ensaio da sala registra as entradas que chegam atrasadas.

| QA | O que mediu |
| --- | --- |
| `51372678668` | Foco e tecla chegam à tela (`keydown` = 1). Sozinho, o 3D Avançado passa 4 de 4; depois dos outros casos, falha. |
| `51376524052` | Apertar de novo não move. Oito janelas abertas no navegador (os casos não fechavam as suas). O Chromium passa. |
| `51381293444` | A sala recebe zero entradas do 3D Avançado no caso que falha. |
| `51386337719` | A página não manda nenhuma mensagem de movimento pela rede. O motor não está pausado. |
| `51391249722` | A ponte com a tela não teve resposta de um estado por 10 s e encerrou a execução da tela (`transport`). A sala seguia em "Jogando online". |
| `51395607913` | A página e as telas dela param juntas por 1 a 4,6 s seguidos enquanto desenham o 3D. |
| `51402033349` | Com o registro também dentro da tela: o estado chega à tela logo depois de cada pausa e é respondido em menos de 10 ms. |
| `51406053782` | Sem janela contra com janela (xvfb com o Mesa), três rodadas de cada. |

### Causa 1: a tela que saía da partida ficava parada como se jogasse

Quando a ponte com a tela do jogo encerra a execução (a tela não respondeu no prazo, o motor caiu),
o laboratório online não percebia. A sala seguia em "Jogando online", o jogo continuava desenhado e
o teclado não chegava mais a lugar nenhum. A sala local já tratava esse caso: uma tela que sai
sozinha para a partida com o motivo.

Correção: o laboratório online observa o fim da execução da tela (`closed`) e sai da sala com o
motivo `screen-closed` ("A tela do jogo parou de responder e saiu da partida. Seu projeto foi
preservado. Entre de novo com o código."). Vale para a sala do editor, para a criança que abriu a sala
e para a página da sala de quem entra. O fim pedido pelo próprio laboratório (outra rodada, sair), o
fim da sessão e a saída pela partida seguem o caminho deles. Testes em `labOnline.test.ts`.

### Causa 2: o WebKit sem janela no Linux desenha o WebGL parando a página por segundos

- O WebGL existe no WebKit sem janela do runner (WebGL 2), mas o desenho dos jogos 3D para a página
  e as telas dela juntas. As pausas medidas, sem janela: mediana 1,5 s, p90 3,1 s, máximo 4,8 s.
- Em sequências de pausas assim, a mensagem de estado leva mais de 10 s para ser respondida e a
  ponte encerra a tela (o prazo `BRIDGE_DEADLINE_MS`, que não mudou).
- O Chromium do mesmo runner passa os mesmos casos (QA `51376524052` e `51386337719`).

Com janela, no xvfb com o GL do Mesa (o mesmo recurso do Firefox do laboratório 3D), as pausas
ficaram em mediana 1,1 s, p90 1,4 s e máximo 1,7 s:

| Modo (QA `51406053782`) | Casos | Passaram | Pausas > 1 s | Mediana | p90 | Máximo | Até o personagem andar (3D Avançado / Mundo 3D) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sem janela | 15 | 13 | 92 | 1,5 s | 3,1 s | 4,8 s | 3,3 a 8,5 s |
| Com janela (xvfb) | 15 | 15 | 61 | 1,1 s | 1,4 s | 1,7 s | 2,8 a 3,1 s |

Correção: os projetos WebKit e Firefox do ensaio do editor desenham com janela quando o CI pede
(`PLAYWRIGHT_WEBGL_WINDOW=1`), e o passo roda sob o `xvfb-run` com o GL do Mesa instalado. O
Chromium segue sem janela. Os ensaios Python, do app Kids e da supervisão não desenham 3D e rodam
sem janela.

### Causa 3 (do ensaio): o app Kids do ensaio rodava em HTTP

O ensaio da criança e do convidado servia o app Kids (o build de produção) em
`http://127.0.0.1:5420`. No WebKit (QA `51412640136` e `51419280067`):

- a CSP de produção do app tem `upgrade-insecure-requests`, e o WebKit sobe para HTTPS até os
  pedidos ao endereço local ("Error performing TLS handshake"): a página não carregava os próprios
  scripts. O Chromium e o Firefox poupam o endereço local;
- o WebKit não guarda cookies `Secure`/`__Host-` numa página HTTP. O cookie do aparelho da
  criança (`__Host-sz_kids_device`) não ficava, e a troca do código de acesso voltava 409.

Correção: a porta única do ensaio serve o app Kids em HTTPS, como em produção, com um certificado
do próprio ensaio (`openssl`, só para 127.0.0.1, sorteado a cada ensaio). Os navegadores do teste o
aceitam com `ignoreHTTPSErrors`, e o build do app no CI usa `APP_PUBLIC_URL=https://127.0.0.1:5420`.
No ensaio Python do app Kids, que já tinha o executor Python em HTTPS com um certificado de teste
(`MP_ONLINE_STACK_PYTHON_TLS_*`), o app Kids usa o mesmo certificado: o Chromium confia só nele, pela
chave pública. O WebKit não tem essa confiança e aceita o certificado de teste nas janelas do app
Kids (`ignoreHTTPSErrors`). Nada mudou no app. Uma primeira tentativa tirava `upgrade-insecure-requests` dos builds em HTTP;
ela foi desfeita, porque com o ensaio em HTTPS a regra não atrapalha.

No mesmo ensaio, o título do convite aparece antes de a página tirar o código do endereço (o efeito
da hidratação). O ensaio agora espera o endereço mudar, em vez de lê-lo uma vez logo depois do
título.

### Causa 4 (do ensaio): as janelas dos casos anteriores ficavam abertas

Cada caso abria duas janelas do editor e não as fechava. No quarto caso, o navegador tinha oito
janelas com os jogos dos casos anteriores. Agora cada caso fecha as suas.

## A prova final no QA, antes do CI completo

QA `51425942866` (todos os ensaios online, com WebKit e Firefox do editor com janela) e QA
`51432294530` (o app Kids depois da última correção):

| Ensaio | WebKit | Firefox | Chromium |
| --- | --- | --- | --- |
| Motores JavaScript no editor | 5 de 5 | 5 de 5 (com os três 3D) | (no CI completo) |
| Turtle, Pygame Zero e pygame-ce | 3 de 3 | (no CI completo) | (no CI completo) |
| App Kids (criança e convidado) | 1 de 1 | (não roda) | 1 de 1 |
| Supervisão do Família | 4 de 4 | (não roda) | (no CI completo) |

O WebKit do editor com janela passou também nas rodadas `51412640136` e `51419280067` (5 de 5 em
cada uma).

## Prazos e watchdog

Nenhum prazo aumentou e nenhum watchdog foi desligado. Nenhum caso do WebKit foi pulado ou marcado.
O pulo antigo do 3D no Firefox agora só vale fora do CI, quando o Firefox roda sem janela (o WebGL
dele não abre assim no runner sem placa de vídeo); no CI ele roda com janela e os três jogos 3D
passam.

## Commits

Ver o relatório da entrega (lista com os hashes copiados do git).

## CI

Ver o relatório da entrega (ref, SHA, run e resultado por job).

## Quadros lentos no Mundo 3D em 24/12

Na [execução 51504454135](https://github.com/informach/sistema-zero/actions/runs/51504454135/job/159186759070)
o WebKit com janela recebeu a tecla e manteve o vínculo do personagem. O servidor descartou
as entradas atrasadas. A amostra final registrou dois quadros em 611 ms, e a última entrada
chegou 70 ciclos atrás do servidor. O personagem permaneceu em X = -1.

A medição automática de FPS usava o intervalo limitado da física. A quatro quadros por segundo,
a janela de quatro segundos do Mundo 3D levava cerca de 30 segundos para terminar. Agora os
três motores Three informam o intervalo antes do limite da física. O medidor compartilhado
conta no máximo 250 ms por quadro para que a volta de uma aba suspensa não decida sozinha
a qualidade. Os modos manuais, os passos de simulação e o limite de atraso da sala continuam iguais.

O teste em `world-3d/__tests__/runtimeRobustness.test.ts` reproduz uma pausa seguida de
quatro quadros por segundo e verifica o ajuste de resolução. A prova da sala continua exigindo
que a seta mova o personagem dentro dos mesmos 20 segundos nos três navegadores.

## Saída de participante durante o clique em 24/12

Na [execução 51512277753](https://github.com/informach/sistema-zero/actions/runs/51512277753/job/159205691930)
o Mundo 3D respondeu à seta nos três navegadores. No WebKit, a primeira confirmação levou
1.408 ms. No Jogo 2D, depois da reconexão, o clique em “Encerrar a sala” coincidiu com a
atualização da lista de participantes. O vídeo e a rede do Playwright mostram que a lista
perdeu uma linha entre o início e o fim do clique. O navegador não chegou a enviar o pedido.

Os controles e o jogo ficam antes das listas que mudam durante a partida. A prova com duas
pessoas mede a posição do botão no painel antes e depois de o convidado sair. Na interface
anterior, a diferença foi de 40 pixels. A prova continua verificando o encerramento da sala
e a abertura de outra com código diferente.
