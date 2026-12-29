# Aula 7 · Rotas de comunicação

Objetivo observável: Explorar vizinhança, grau de um vértice e caminhos alternativos em um grafo. · BNCC: EF07CO04 · Faça você: Criar uma ligação que leve a base A até D; depois, achar a estação mais conectada quando uma linha cai.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-7.md). Voz da professora: [aulas-inventor.elevenlabs.txt](../vozes/aulas-inventor.elevenlabs.txt). Acervo e poses: [README](README.md).

## Clipe computacao-inventor-a07-p01 · Os rádios da gincana

Duração estimada: 68 s (pela fala) · Elenco: Helena, Dedé Inventor, Debinha Inventor · Cenário: `patio-da-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na gincana,” | conjunto | Pátio da escola em dia de gincana, com bandeirinhas de equipe; o Dedé e a Debinha de rádio de mão. | Helena `apresentar`; Dedé `apresentar`; Debinha `repouso` | pátio | situar |
| 2 | “portaria, quadra, biblioteca, cantina e laboratório.” | superior | No quadro branco, cinco círculos aparecem um a um, cada um com um ícone do lugar. | Helena `contar-dedos` | quadro | os pontos |
| 3 | “uma linha entre dois pontos quando um rádio alcança o outro,” | superior | Quatro linhas se desenham: portaria e quadra, portaria e biblioteca, quadra e biblioteca, biblioteca e laboratório. A cantina fica sem linha. | Debinha `apresentar`, câmera parada no quadro | círculos | as ligações |
| 4 | “se chama grafo,” | médio da professora | Helena ao lado do quadro, com o desenho completo. | Helena `apresentar` | desenho | nomear a ideia |
| 5 | “os pontos ligados diretamente são vizinhos.” | superior | A biblioteca acende, e os três círculos ligados a ela acendem de leve junto. | Helena `apontar-d` | outras linhas | vizinhança |
| 6 | “trace um caminho da quadra até o laboratório.” | superior | O grafo parado, com a quadra e o laboratório marcados; nenhuma linha acesa; câmera parada. **Pausa de 4 s.** | Helena `escuta`, boca em repouso | tudo | achar um caminho |
| 7 | “Pela biblioteca:” | superior | Uma bolinha sai da quadra, para na biblioteca e segue até o laboratório. | Helena `apresentar` | portaria e cantina | confirmar o aquecimento |
| 8 | “Agora repare na cantina, que não tem nenhuma linha. Que ligação nova você criaria para ela entrar na rede, e por quê?” | superior | O círculo da cantina pulsa de leve, isolado; nenhuma linha nova aparece. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | outras linhas | propor a ligação |
| 9 | “Uma linha até a biblioteca já conecta a cantina.” | médio da professora | Helena volta ao primeiro plano; ao fundo, no quadro, quatro estações lunares desenhadas como círculos, uma delas sem linha. | Helena `apresentar` | quadro | passar a vez |

**Termina em:** o grafo da escola com a cantina isolada e as estações lunares ao fundo; Helena em escuta.

**Acervo usado:** `helena`, `dede-inventor`, `debinha-inventor`; cenário `patio-da-escola`; objetos `radio-de-mao`, `quadro-branco`, `grafo-da-escola`, `ponto-portaria`, `ponto-quadra`, `ponto-biblioteca`, `ponto-cantina`, `ponto-laboratorio`, `bolinha-da-mensagem`, `estacoes-lunares`.

## Clipe computacao-inventor-a07-p02 · Quando uma ligação cai

Duração estimada: 78 s (pela fala) · Elenco: Helena, Debinha Inventor, Zappy · Cenário: `patio-da-escola`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “trocou o rádio da cantina por outro,” | superior | No quadro, duas linhas novas saem da cantina: uma até a quadra e outra até o laboratório. | Helena `apresentar`, câmera parada no quadro | outras linhas | situar |
| 2 | “qual ponto é o mais importante da rede.” | próximo | A Debinha diante do quadro, de braços cruzados e olhando o desenho. | Debinha `pensar` | grafo | a pergunta |
| 3 | “as linhas que chegam nele.” | superior | Na biblioteca, as três linhas que chegam nela ganham contorno uma a uma. | Helena `apontar-d` | outros pontos | vizinhos diretos |
| 4 | “Esse número se chama grau.” | médio da professora | Helena ao lado do quadro; ao lado da biblioteca aparece um 3 pequeno. | Helena `apresentar` | grafo | nomear a ideia |
| 5 | “E quem eu alcanço passando por outro, conta também?” | próximo | O Zappy fala, com o dedo num ponto distante; as linhas do quadro continuam paradas. | Zappy `falando` | quadro | o engano comum |
| 6 | “não é vizinho direto.” | superior | Um caminho de dois saltos, da biblioteca até a cantina, aparece tracejado e com um x; ele não vira linha. | Helena `apresentar` | grafo | caminho não é vizinho |
| 7 | “Conte as linhas que chegam na quadra. Mostre com os dedos.” | superior | O grafo parado, com a quadra marcada e nenhuma linha contornada; câmera parada. **Pausa de 3 s.** | Helena `escuta`; Debinha `repouso`, boca em repouso | tudo | calcular o grau |
| 8 | “Três: portaria, biblioteca e cantina.” | superior | As três linhas da quadra acendem uma a uma, e o 3 aparece ao lado dela. | Helena `contar-dedos` | outros pontos | confirmar o aquecimento |
| 9 | “a ligação entre a biblioteca e o laboratório caiu.” | superior | Uma nuvem de chuva passa sobre o quadro, e a linha entre a biblioteca e o laboratório fica tracejada. | Helena `surpresa` | outras linhas | mudar a ligação |
| 10 | “Ainda dá para a portaria avisar o laboratório? Por onde, e por que a rede não se partiu?” | superior | O grafo com a linha tracejada, a portaria e o laboratório marcados; nenhum caminho aceso. **Pausa de 6 s.** | Helena `escuta`, boca em repouso | tudo | rota alternativa |
| 11 | “Dá sim! Da portaria, passe pela quadra e pela cantina. Ainda há um caminho até o laboratório.” | superior | Seguir o aviso da portaria à quadra, à cantina e ao laboratório. Manter a ligação interrompida tracejada. | Helena `apresentar` | enquadramento | conferir a hipótese depois da pausa |
| 12 | “Agora é a sua vez:” | médio da professora | Helena volta ao primeiro plano; ao fundo, as estações lunares no quadro, com uma delas isolada e nenhuma ligação nova. | Helena `apresentar` | quadro | passar a vez |

**Voz do Zappy:** “E quem eu alcanço passando por outro, conta também?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Termina em:** o grafo com a linha tracejada e as estações lunares ao fundo, sem ligação nova; Helena em escuta.

**Acervo usado:** `helena`, `debinha-inventor`, `zappy`; cenário `patio-da-escola`; objetos `quadro-branco`, `grafo-da-escola`, `ponto-cantina`, `ponto-quadra`, `linhas-da-quadra`, `ligacao-caida`, `nuvem-de-chuva`, `estacoes-lunares`.
