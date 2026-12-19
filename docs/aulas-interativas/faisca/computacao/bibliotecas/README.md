# Computação · Faísca

Para a faixa de 5 e 6 anos, três ilhas com seis paradas abertas. Cada jogo tem três rodadas em sequência. É possível jogar por toque ou teclado, ouvir as falas e combinar com um adulto como indicar as escolhas. As estrelas contam rodadas concluídas.

## Básico

| Ilha | Parada | O que observar | BNCC |
| --- | --- | --- | --- |
| Passos | Acenda o farol | A criança mostra a ordem, testa e troca a peça que falta. | EI03CO02, EI03CO03, EI03CO04 |
| Passos | Prepare a mesa | Retoma uma sequência a partir de um passo já realizado. | EF01CO02 |
| Descobertas | Onde guardar? | Agrupa pela forma, muda o critério para o uso e inclui objetos novos. | EF01CO01 |
| Descobertas | Está ligado? | Distingue o aparelho do seu estado e percebe sinais do funcionamento. | EI03CO07 |
| Cuidado | Posso mostrar? | Chama um adulto, pede permissão e respeita a recusa. | EI03CO10 |
| Cuidado | A festa do farol | Aplica sequência, controle de aparelhos e respeito à imagem em uma festa. | EF01CO02, EI03CO07, EI03CO10 |

Os sete códigos correspondem ao recorte básico do planejamento. As mensagens e as fotos são ilustrações fictícias. A atividade não pede câmera, microfone nem identificação da criança.

## Intermediário

| Ilha | Parada | O que observar | BNCC |
| --- | --- | --- | --- |
| Ritmo | A batida que volta | Compõe o par, reconhece sua repetição e prevê onde o novo som aparece nas duas voltas. | EI03CO01, EI03CO04 (retomada) |
| Ritmo | Luzes da festa | Continua o par em pegadas e luzes e testa outra sequência. | EI03CO01 |
| Sons | A campainha | Chama a Bia com o botão da porta e com controles na tela. | EI03CO08 |
| Sons | Um som de dois jeitos | Faz o tambor soar com toque e tecla, em qualquer ordem. | EI03CO09 |
| Encontro | Pausa combinada | Ajusta o apoio e a altura da tela. Pode olhar para longe ou se espreguiçar. | EI03CO11 |
| Encontro | O recado viajou | Guarda o convite, recupera a figura e transmite a ideia com dois sons. | EF01CO04, EI03CO01 |

São cinco referências principais e uma retomada. A pausa é livre e sem cronômetro. A estrela registra a escolha no jogo. A observação da pausa real cabe ao adulto. O envio é simulado e não usa câmera, microfone nem contatos.

Cada percurso tem 18 rodadas. O último jogo tem duas variantes de três etapas. A criança escolhe a figura e, ao guardá-la, o Kids inicia a variante correspondente. Em outro aparelho, a tentativa da conta identifica o mesmo convite. Para a bola valem duas palmas, para o lanche valem dois sinos. A ordem das variantes no catálogo não importa.

## Cadastro e conferência

1. No Admin de staging, importar o manifesto do nível como biblioteca. Para o básico, usar [basico.json](./basico.json) com a chave `computacao-faisca-basico`. Para o intermediário, usar [intermediario.json](./intermediario.json) com a chave `computacao-faisca-intermediario`. Conferir as seis atividades e todas as variantes, revisar e publicar as atividades e a biblioteca. Preservar as chaves nas próximas versões.
2. Na matriz de trilhas, incluir a biblioteca inteira em Computação, Faísca. Publicar a trilha e conferir o acesso com um perfil da faixa. Os mapas do [básico](./mapa-basico.json) e do [intermediário](./mapa-intermediario.json) documentam a ordem das paradas e rodadas e ficam fora do importador.
3. No Kids, abrir a biblioteca pela trilha. No básico, testar a inversão dos passos do farol. No intermediário, trocar o som do par, errar a previsão e corrigi-la. Na pausa, sair antes de escolher e retomar. As duas opções devem continuar disponíveis. Repetir depois de escolher e conferir a escolha feita. Na última parada, guardar o bolo, recarregar e conferir a retomada com o lanche. Conferir a volta à trilha e a retomada em outro navegador com a mesma conta.

As respostas passam pelo avaliador de ordenação ou escolha da revisão publicada. O mapa recupera as estrelas das tentativas individuais da conta. A posição de peças ainda não conferidas fica neste navegador, separada por aluno, biblioteca e revisão. Uma falha de gravação oferece nova tentativa.

## Manutenção

O documento isolado combina `ilhas.js` com o `jogos.js` do nível. Desenhos comuns, narração, confirmação do salvamento e estrelas ficam no primeiro arquivo. Cada nível define suas cenas, respostas e mensagens. Teste os dois conjuntos com `bun test ./tests/computacao-faisca.test.ts` em `packages/community-kids`.

Os roteiros do [básico](../../../../../packages/community-kids/public/computacao-faisca/roteiro.json) e do [intermediário](../../../../../packages/community-kids/public/computacao-faisca/intermediario/roteiro.json) alimentam as cenas e a geração dos quatro arquivos. O mapa abre sem baixar áudio. A janela do Kids confere cada frase contra o roteiro e os controles do jogo e chama a [narração do Zappy](../../../../voz-do-zappy.md). Ao alterar as falas, teste **Ouvir**, **Parar**, o destaque das peças, a troca de rodada e a abertura sem serviço de voz. Os identificadores das etapas e alternativas devem permanecer estáveis na mesma revisão.

Na raiz do repositório, executar

```sh
bun docs/aulas-interativas/faisca/computacao/bibliotecas/gerar.ts
bunx biome format --write docs/aulas-interativas/faisca/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-faisca.test.ts)
```
