# Orientação para escrever um módulo do Arquiteto (revisão de 22/12/2026)

A revisão da Matemática do Arquiteto (13 e 14 anos, 8º e 9º anos; OBMEP nível 2, Canguru B no 8º e C no 9º ano) foi feita por módulos. Cada módulo é um bloco de aulas com **um arquivo de vídeos** (`arquiteto_video/mN.py`), **um arquivo de casos do jogo** (`packages/core/src/activity-games/explorador/qaN-casos.ts`) e **testes próprios**. Esta página é a orientação comum que cada módulo seguiu; vale também para quem for mexer depois.

| Módulo | Aulas | Vídeos | Casos do jogo | Testes |
| --- | --- | --- | --- | --- |
| 1 | 1 a 4 | `m1.py` | `qa1-casos.ts` | `aulas-arquiteto-casos-1` |
| 2 | 5 a 9 | `m2.py` | `qa2-casos.ts` | `aulas-arquiteto-casos-2` |
| 3 | 10 a 16 | `m3.py` | `qa3-casos.ts` | `aulas-arquiteto-casos-3` |
| 4 | 17 a 22 | `m4.py` | `qa4-casos.ts` | `aulas-arquiteto-casos-4` |
| 5 | 23 a 30 | `m5.py` | `qa5-casos.ts` | `aulas-arquiteto-casos-5` |
| 6 | 31 a 38 | `m6.py` | `qa6-casos.ts` | `aulas-arquiteto-casos-6` |

Os testes de cada módulo: `packages/core/tests/aulas-arquiteto-casos-N.test.ts` e, no member-shell, `packages/member-shell/tests/aulas-arquiteto-casos-N.test.ts` com o `tests/fixtures/aulas-arquiteto-casos-N-dom.fixture.tsx`.

## Regras da usuária

- Tudo em português do Brasil. Tudo o que se produz fica dentro do repositório, com caminhos relativos.
- **A professora é sempre a Helena.** Dedé e Debinha, na versão Arquiteto do acervo (`dede-arquiteto`, `debinha-arquiteto`), atuam sem voz própria. O Zappy não aparece nem fala no vídeo.
- **O tempo do vídeo é o necessário para o conteúdo**: corta-se repetição e o que está fora da faixa, não minutos por si.
- **Os jogos não ficam com pendência**: caso que repete o de outra faixa com os mesmos números, dica, retorno ou Rever que entrega a resposta, erro de conteúdo: corrige-se, com a resposta recalculada pela mecânica e conferida nos testes de core e de DOM. Só fica pendente o que depende de decisão de negócio ou de algo fora do repositório.
- Outras sessões editam o repositório ao mesmo tempo: não reverter o que não é seu, nunca criar cópia de backup, não mexer no estado do git.

## O que ler antes

1. A referência pronta, o Inventor: `docs/aulas-interativas/inventor/matematica-olimpica/producao-flat2d/REVIEW.md` e um storyboard; `docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/__init__.py`, `m1.py` (o formato exato de cada segmento) e `checar.py`; para os jogos, `packages/core/src/activity-games/explorador/nr2-aulas.ts` (o `CasoProprio`), `antes-do-inventor.ts` e os `inventor_video/registros/*.py` (como cada mecânica ganhou caso próprio).
2. `docs/propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md`; `docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md`, `DESCOBERTA-GUIADA.md`, `DIRETRIZES-VOZ-ELEVENLABS.md`, `ESPEC-ROTEIRO.md`, `AVATARES-NOS-VIDEOS.md`; `docs/aulas-interativas-tecnico/matematica-olimpica/IDENTIDADE-E-PERSONAGENS.md` e `PERFIS-E-DIDATICA.md` (seção Arquiteto); a proposta `docs/propostas/aulas-animadas-2026-12-21/texto.py` (seções `adolescentes`, `rig`, `camera`, `movimento`).
3. O Guia de Perfis Pedagógicos, faixa Arquiteto (Matemática, competências cognitivas e socioemocionais). Resumo do que importa aqui: comparar estratégias pelo que cada uma torna visível e pelas condições de validade; registrar hipótese, procurar contraexemplo e revisar uma solução com critério; notação algébrica com o significado de cada símbolo (“Substituir valores em uma expressão e explicar o significado de cada quantidade”; “Representar uma situação por equação e conferir a solução no problema original”; produtos notáveis e fatoração por exemplos e representações antes da manipulação de símbolos); semelhança, Pitágoras, função como entrada e saída única, percentuais sucessivos, probabilidade de eventos dependentes. Limites: “Não tratar o uso de uma fórmula memorizada como prova de compreensão”, “Não cobrar cálculo avançado, prova formal extensa ou operação rápida”, “Domínio automático de raciocínio formal em temas desconhecidos”, crítica pública ou exposição pessoal como condição de participação. Tom adolescente, sem infantilizar.
4. A aula de antes de cada aula do módulo: `git show 441778b74c:docs/aulas-interativas/arquiteto/matematica-olimpica/aulas/NN-<id>.roteiro.md` (o roteiro antigo, 7 clipes nas aulas 1 a 22 e 2 nas 23 a 38), a evidência do review.

## O que já existe (não mexer sem combinar)

- `arquiteto_video/__init__.py`: `F`, `X`, `C`, `montar`, `na_tela`, as tags de voz, `H, D, B` (`helena`, `dede-arquiteto`, `debinha-arquiteto`), os figurinos e cenários comuns, `chaves` (aulas 1 a 22: `ideia`, `ideia-1`, `conferir`; 23 a 38: `ideia`, `aplicar`) e `aposentados` (os vídeos `ideia-2` a `ideia-5` das aulas 1 a 22, que saem pelo `retireBlockKeys`).
- `arquiteto_video/checar.py <aulas> --sem-core`: confere a fonte contra o jogo (convites, pausas, vocabulário, fala sem algarismos, nenhuma resposta do jogo dita, comparação, plano, palco, solução em linhas e o Rever). Só passa com zero problemas.
- `arquiteto_video/registros/jogo.ts <aulas>`: imprime o jogo de cada aula (como o curso usa) e a fala do começo de cada momento das outras faixas com a mesma mecânica. `registros/ditos.py`, `registros/falas.py` e `registros/repetidos.ts` são consultas.
- No core, `aulas-arquiteto.ts` monta `AULAS_ARQUITETO_BASE` (os protótipos de 18/12, de onde o Visionário e o Realizador partem; nunca mudam) e `AULAS_ARQUITETO = comCasosDoArquiteto(BASE, CASOS_QA1…6, REVER_DO_ARQUITETO)`. `explorador/arquiteto-casos.ts` define `CasoDoArquiteto` (`prompt`, `hints`, `config` e `solution` mesclados campo a campo por cima do protótipo, `prever`, `revisar`) e a aplicação. O `rever` vem da fonte dos vídeos pelo `rever_no_core.py` (o coordenador roda).
- `arquiteto_video/catalogos.ts --comparar arquiteto_video/registros/catalogos-antes.json`: só momentos `arquiteto/` podem mudar.

O coordenador regera tudo no fim (`gerar_conteudo.py --faixa arquiteto`, `rever_no_core.py`, `storyboards.py`, `conferir.py`). Os módulos não rodam esses três geradores nem mexem em `__init__.py`, `checar.py`, `aulas-arquiteto.ts`, `arquiteto-casos.ts` ou no módulo de outra pessoa.

## Parte 1 · O jogo do Faça você

Cada momento do Arquiteto é o brinquedo do Inventor ou do Construtor (ou uma mecânica nova `aula_arq_*`) com a previsão antes e, depois do acerto, a revisão da solução de um colega. Os protótipos repetiam os números do Construtor ou do Inventor (o `registros/repetidos.ts` lista: 61 dos 76 momentos, e o momento 2 da aula 21 repete a ideia e o caso do Construtor 12 com outra forma de config).

Para cada momento do módulo que repete o caso de outra faixa:
1. Entender a mecânica: o protótipo (`qr1-aulas.ts`, `qr2-aulas.ts`, `qr3-aulas.ts`, `q1-aulas.ts`, `q2-aulas.ts`), a mecânica no core (`explorador/k*.ts`, `n*.ts`, `q*.ts`: o que a config aceita, como a solução é conferida, `faiscaGameSolutionIssue` em `schemas`), o componente no member-shell (`src/components/activity-library/games/explorador/k*-*.tsx`, `n*-*.tsx`, `q*-*.tsx`: o que cabe na tela) e como o Inventor trocou os números da mesma mecânica (`nr1-aulas.ts`, `nr2-aulas.ts`, `inventor_video/registros/`).
2. Escolher um caso próprio: a mesma ideia e o mesmo brinquedo, com números que não são os de nenhuma outra faixa (o `jogo.ts` lista), nem os do protótipo, dentro do que a mecânica aceita e do que a tela mostra, adequados a 13 e 14 anos (um pouco mais exigentes quando a mecânica deixa, sem tornar o jogo de toques cansativo). O momento 2 é um caso novo, diferente do momento 1; previsões do momento 2 que comparam com o momento 1 comparam com o caso novo.
3. Recalcular tudo o que depende dos números: a fala do começo (`prompt`), as dicas, os campos da config e da solução (registro, erros com as falas, realces, falas fixas da solução), a previsão (com a opção certa recalculada) e a revisão (a solução do colega, com o erro no mesmo passo conceitual do protótipo, a fala de cada linha, a pergunta e os três cartões). A fala do cartão certo é a `explanation`.
4. Escrever o caso em `qaN-casos.ts` (`[momento 1, momento 2]`, `null` para não mudar), com um comentário por aula: o caso de antes, o de agora e as respostas.

Em **todos** os momentos do módulo (também os que já eram próprios): a dica, os retornos de resposta errada (`erros[].fala`, `outro` e as falas fixas da solução) e a previsão não podem dizer a resposta de nenhuma lacuna ainda não preenchida nem o resultado final; apontam o que conferir (“Os 25% são do valor novo, não do valor do começo.”). A `explanation` (a festa, depois do acerto) e o cartão certo da revisão podem dizer a resposta. Se o texto que entrega a resposta vem de um molde no código da mecânica, compartilhado com outras faixas, não mudar o código: anotar no relatório.

Testes do módulo (novos, só seus):
- core, `packages/core/tests/aulas-arquiteto-casos-N.test.ts`, no molde de `aulas-arquiteto-qr1.test.ts` e `aulas-inventor-nr2.test.ts`, contra `AULAS_ARQUITETO`: cada momento do módulo passa no `FaiscaGameConfigSchema`/`FaiscaGameSolutionSchema` e no `faiscaGameSolutionIssue`; a jogada certa passa no `evaluateFaiscaGame`; os erros típicos dão a fala exata; a previsão e a revisão têm a forma certa (opção certa válida, a linha errada com a fala vazia, a fala do cartão certo igual à `explanation`); a projeção do aluno não leva a solução; nenhuma dica, retorno ou Rever diz uma resposta; o caso é diferente do de todos os momentos das outras faixas com a mesma mecânica (a config sem `tema`, `plano`, `previsao`, `revisao`, `porque`, `momento`); e o protótipo (`AULAS_ARQUITETO_BASE`) continua o mesmo.
- member-shell, `packages/member-shell/tests/aulas-arquiteto-casos-N.test.ts` + `tests/fixtures/aulas-arquiteto-casos-N-dom.fixture.tsx`, no molde de `aulas-arquiteto-qr1.test.ts` e da fixture dele: cada momento do módulo jogado só com toques, num DOM isolado, até passar, com a previsão e a revisão.
- Rodar um arquivo por vez: `cd packages/core && bun test tests/aulas-arquiteto-casos-N.test.ts --timeout 120000` (o mesmo no member-shell). Se travar sob o sandbox, rodar sem ele. Não rodar suítes inteiras nem typecheck.

## Parte 2 · Os vídeos (`mN.py`)

O formato é o do `inventor_video/m1.py`, segmento a segmento, com `from . import B, C, D, F, H, X`. Cada aula: `objetivo` (observável, o do jogo), `rever=(momento 1, momento 2)` e `clipes`.

- **Clipe 1** (`ideia`): a ideia do momento 1 noutra situação, com números diferentes dos do jogo. Uma situação de quem tem 13 ou 14 anos com o Dedé ou a Debinha (grêmio, interclasse, treino da olimpíada, o jogo que o Dedé desenvolve no Estúdio, o canal, a banda, a feira de ciências, a robótica, a viagem de formatura do 9º ano, a horta comunitária, o trabalho voluntário, o plano do celular), sem infantilizar. Uma hipótese posta à prova no quadro de investigação (Problema, Hipótese, Teste), a notação com o significado de cada símbolo dito em voz e escrito embaixo do objeto (a álgebra do 8º e 9º anos entra assim: 100a + 10b + c, n = 3q + r), o limite da ideia ou um contraexemplo quando cabe. Termina em `X('u', 'Agora clique em Próxima parte.')`.
- **Clipe 2** (`ideia-1` nas aulas 1 a 22, `aplicar` nas 23 a 38): a ideia do momento 2, com duas estratégias que partem do mesmo estado inicial (plano `comparacao`), comparadas pelo que cada uma torna visível e pelas condições em que vale; quem tem a estratégia que generaliza alterna entre o Dedé e a Debinha no módulo. No fim: o plano do jogo dito em voz e mostrado no cartão do plano com as mesmas palavras do jogo entre aspas curvas (“Maior na centena”) na `imagem`; a fusão para o palco do jogo (uma linha com `alvo='palco-do-jogo'` e `transicao='fusao'`); o caso do momento 1 no visual do jogo; a previsão do jogo (a pergunta da `previsao` do momento 1) com pausa. Termina em `X('u', 'Para descobrir, clique em Próxima parte.')`.
- **Solução em linhas**: antes do jogo (no clipe 1 ou 2), algum segmento mostra uma solução escrita em linhas numeradas e confere uma delas por um critério (`alvo='solucao-em-linhas'`): é o gesto que a revisão do jogo pede.
- **Clipe 3** (`conferir`, só nas aulas 1 a 22, depois do Faça você), título “Revisão com critério: …”: a solução do Dedé ou da Debinha, escrita em linhas numeradas (`alvo='solucao-em-linhas'`), numa situação nova, com a falha que a linha errada da revisão do jogo mostra; quem assiste acha a linha (pausa); a Helena explica sem julgar, diz o critério que pega a falha e a correção; quem errou termina corrigindo; o clipe termina num pedido para refazer ou justificar em voz alta (pausa). Quem erra alterna entre os dois no módulo. Termina em `X('u', 'Quando terminar, clique em Concluir aula.')`.
- Cada clipe: no mínimo duas pausas (`pausa=3`), a última linha é uma pausa, até 110 s estimados (2,4 palavras por segundo mais as pausas), uma ideia por clipe. Helena é a primeira do `elenco`; todo clipe tem e cita o Dedé ou a Debinha; cada um no elenco tem figurino.
- Fala: números por extenso, sem algarismos; sem travessão; sem “criança”, “aperte”, “pause o vídeo”, “vamos investigar” nem o Zappy. Nenhum clipe diz uma resposta do jogo de 11 para cima (os dois momentos), a não ser um número da fala do começo do momento 1; nenhum clipe resolve o momento 1 ou o 2.
- Vocabulário (o `checar.py` recusa o resto): poses `repouso, apontar-e, apontar-d, apresentar, palma, maos-ao-alto, escuta, pensar, contar-dedos, surpresa, comemorar, sentado, agachado, olhos-fechados`; expressões `neutra, curiosa, duvida, descoberta, atencao, satisfeita`; planos `conjunto, medio, proximo, detalhe, comparacao, superior`; mecanismos `aparecer, contorno, contar, mover, copiar, separar-juntar, comparar, barra, trajeto, troca-estado, lugar-vazio, analogia, nenhum`; transições `corte, fusao, deslocamento, iris`. Tags de voz por intenção: `w` abertura, `e` narração, `c` pergunta e previsão, `n` contas e notação, `t` hipótese e limite, `p` resultado, `r` explicação do engano, `u` convite, `i` interesse. Para adolescentes, nada de comemorar cada passo; poses contidas.
- Figurinos e cenários: reusar os comuns de `__init__.py`; os novos vão em `FIGURINOS`/`CENARIOS` do próprio módulo, com id `dede-arquiteto-<cena>`/`debinha-arquiteto-<cena>` e a situação `'**falta**'`. Antes de criar um id, procurar nos outros módulos (`grep`): se já existe, usar sem redefinir.
- `rever`: “No vídeo: ” e uma ou duas frases ditas literalmente nos clipes 1 e 2 (a régua ignora maiúsculas e o ponto final), sem algarismos e sem resposta; os dois momentos com textos diferentes, cada um ajudando no passo dele.
- Títulos de clipe próprios (nunca “A ideia que organiza a solução”), objetivo observável próprio, `terminaEm` dizendo o último quadro, `objetos` em kebab-case (`quadro-de-investigacao`, `cartao-do-plano`, `solucao-em-linhas`, os do palco).

Rodar `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/checar.py <primeira>-<última> --sem-core` até zero problemas.

## Parte 3 · O review do módulo

Escrever `docs/aulas-interativas/arquiteto/matematica-olimpica/producao-flat2d/REVIEW-mN.parcial.md` (o coordenador junta no `REVIEW.md` e apaga o parcial) com:
1. Um parágrafo por aula, no molde do “Aula a aula” do REVIEW do Inventor: `**Aula N · Título.** Problema: … (evidência literal do roteiro antigo e do jogo de antes). Correção: … (os clipes novos e o jogo).`
2. As linhas das tabelas de caso próprio: `| Aula | Momento 1 antes | Momento 1 agora | Respostas |` e o mesmo para o momento 2.
3. As dicas, os retornos e as previsões corrigidos (antes → agora), e o que ficou num molde de código compartilhado.
4. O que o jogo pede acima ou abaixo do 8º e 9º anos e como o vídeo prepara.
5. Quem tem a estratégia que generaliza e quem erra no clipe 3, por aula.
