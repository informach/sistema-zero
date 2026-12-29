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
| Sons | A campainha | Chama a Debinha com o botão da porta e com controles na tela. | EI03CO08 |
| Sons | Um som de dois jeitos | Faz o tambor soar com toque e tecla, em qualquer ordem. | EI03CO09 |
| Encontro | Pausa combinada | Ajusta o apoio e a altura da tela. Pode olhar para longe ou se espreguiçar. | EI03CO11 |
| Encontro | O recado viajou | Guarda o convite, recupera a figura e transmite a ideia com dois sons. | EF01CO04, EI03CO01 |

São cinco referências principais e uma retomada. A pausa é livre e sem cronômetro. A estrela registra a escolha no jogo. A observação da pausa real cabe ao adulto. O envio é simulado e não usa câmera, microfone nem contatos.

Cada percurso tem 18 rodadas. O último jogo tem duas variantes de três etapas. A criança escolhe a figura e, ao guardá-la, o Kids inicia a variante correspondente. Em outro aparelho, a tentativa da conta identifica o mesmo convite. Para a bola valem duas palmas, para o lanche valem dois sinos. A ordem das variantes no catálogo não importa.

## Avançado

| Ilha | Parada | O que observar | BNCC |
| --- | --- | --- | --- |
| Caminhos | A ponte muda | Compara duas travessias. Se a ponte subir, muda só o passo necessário. Pode esperar a descida ou seguir pela areia. | EI03CO05, EI03CO06 |
| Caminhos | Saídas do jardim | Muda a proteção conforme o tempo, evita a poça e testa os dois portões quando o chão seca. | EI03CO06, EI03CO05 |
| Sinais | O sino da porta | Toca, espera e entra. Monta um plano e corrige o passo onde ele parou. A palavra algoritmo aparece depois da experiência. | EF01CO03 |
| Sinais | Sinal de saída | Combina um gesto e uma figura, carimba a placa e interpreta o aviso com a legenda. | EF01CO05 |
| Cuidado | Aviso à turma | Experimenta carimbo e mensagem de voz. Escolhe um aviso visual quando a turma está sem som. | EF01CO06 |
| Cuidado | Meu nome fica comigo | Separa o desenho dos dados pessoais e pede ajuda a um adulto de confiança antes de responder. | EF01CO07 |

São 18 rodadas. O tamanho cresce em relação aos outros níveis: as escolhas têm três figuras, cada engano com o seu recado, e o último plano do sino tem quatro passos, com dois fora do lugar. A criança pode tocar nas figuras grandes ou diretamente em partes da cena. O jogo não exige leitura, gravação ou envio de dados pessoais. Sem narração, o convite tem apoio visual. As mensagens e o mural são simulados.

Na ponte, no jardim e no cofre, as duas primeiras ações podem trocar de lugar. Em Sinal de saída, a primeira posição registra a figura escolhida, a segunda guarda a alternativa e a última confirma o gesto ou o carimbo. O Kids recupera as escolhas das etapas concluídas na conta. A última rodada usa os sinais da própria criança.

## Pessoas das cenas

Debinha, Dedé e Helena (a adulta de confiança) usam o desenho oficial, igual ao dos vídeos. Os arquivos vêm de `scripts/cursos/estudio/ilustra-das-atividades.ts` e entram no documento isolado pela `tela.ts`. `friend` desenha a cabeça e os ombros, `inteira` a pessoa em pé.

## Cadastro e conferência

1. No Admin de staging, importar o manifesto do nível como biblioteca. Para o básico, usar [basico.json](./basico.json) com a chave `computacao-faisca-basico`. Para o intermediário, usar [intermediario.json](./intermediario.json) com a chave `computacao-faisca-intermediario`. Para o avançado, usar [avancado.json](./avancado.json) com a chave `computacao-faisca-avancado`. Conferir as seis atividades e todas as variantes, revisar e publicar as atividades e a biblioteca. Preservar as chaves nas próximas versões.
2. Na matriz de trilhas, incluir a biblioteca inteira em Computação, Faísca. Publicar a trilha e conferir o acesso com um perfil da faixa. Os mapas do [básico](./mapa-basico.json), do [intermediário](./mapa-intermediario.json) e do [avançado](./mapa-avancado.json) documentam a ordem das paradas e rodadas e ficam fora do importador.
3. No Kids, abrir a biblioteca pela trilha. No básico, testar a inversão dos passos do farol. No intermediário, trocar o som do par, errar a previsão e corrigi-la. Na pausa, sair antes de escolher e retomar. As duas opções devem continuar disponíveis. Repetir depois de escolher e conferir a escolha feita. Na última parada, guardar o bolo, recarregar e conferir a retomada com o lanche. No avançado, testar os dois desvios da ponte em partidas separadas. Combinar palmas e folha, abrir em outro navegador e verificar se a mesma legenda aparece. Conferir a volta à trilha e a retomada em outro navegador com a mesma conta.

As respostas passam pelo avaliador de ordenação ou escolha da revisão publicada. O mapa recupera as estrelas das tentativas individuais da conta. A posição de peças ainda não conferidas fica neste navegador, separada por aluno, biblioteca e revisão. Se a abertura ou o envio da resposta devolver 503 com `ACTIVITY_UNAVAILABLE`, o jogo espera um segundo e repete uma vez o mesmo pedido, com o mesmo identificador. A autorização é conferida a cada envio. Se o erro persistir, a criança pode tentar de novo. Uma recusa de acesso ou a saída do jogo impede a nova tentativa automática.

Em 20/12/2026, a [publicação](https://github.com/informach/sistema-zero/actions/runs/50602513754) e o [vínculo com a trilha](https://github.com/informach/sistema-zero/actions/runs/50602660535) foram conferidos em staging. O perfil infantil de QA concluiu as 54 rodadas. Os três mapas recuperaram as 18 estrelas de cada nível após recarregar. Essa execução precisou de retomadas manuais antes da correção do 503.

## Manutenção

O documento isolado combina `ilhas.js` com o `jogos.js` do nível. Desenhos comuns, narração, confirmação do salvamento e estrelas ficam no primeiro arquivo. Cada nível define suas cenas, respostas e mensagens. Teste os três conjuntos com `bun test ./tests/computacao-faisca.test.ts` em `packages/community-kids`.

Os roteiros do [básico](../../../../../packages/community-kids/public/computacao-faisca/roteiro.json), do [intermediário](../../../../../packages/community-kids/public/computacao-faisca/intermediario/roteiro.json) e do [avançado](../../../../../packages/community-kids/public/computacao-faisca/avancado/roteiro.json) alimentam as cenas e a geração dos seis arquivos. O mapa abre sem baixar áudio. A janela do Kids confere cada frase contra o roteiro e os controles do jogo e chama a [narração do Zappy](../../../../voz-do-zappy.md). Ao alterar as falas, teste **Ouvir**, **Parar**, o destaque das peças, a troca de rodada e a abertura sem serviço de voz. Os identificadores das etapas e alternativas devem permanecer estáveis na mesma revisão.

Na raiz do repositório, executar

```sh
bun docs/aulas-interativas/faisca/bibliotecas/computacao/gerar.ts
bunx biome format --write docs/aulas-interativas/faisca/bibliotecas/computacao/*.json
(cd packages/community-kids && bun test tests/computacao-faisca.test.ts)
```
