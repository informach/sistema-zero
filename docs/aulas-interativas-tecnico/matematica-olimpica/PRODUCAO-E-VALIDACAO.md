# Produção e validação da preparação matemática

## Função de cada formato

Todo o ensino necessário está nos roteiros integrais dos vídeos. A apostila é apoio visual para relembrar, consultar e fixar. A prática principal acontece nas atividades interativas do computador. Os cadernos de atividades, resoluções e simulados em PDF/Word são apoios opcionais; podem ser impressos para uma prática adicional. A conclusão da trilha não exige impressão nem escrita em papel.

As bibliotecas contêm atividades nativas, com resposta, pistas, correção e rubricas. Em 27/12/2026 a composição tem 2.829 atividades nos três níveis das sete faixas: 570 do acervo, sendo 292 laboratórios, 2.244 autorais e 15 oficinas de peças (Construtor em diante). As 42 mais novas são os jogos 26 a 39 do Construtor, um por nível. No Faísca e no Explorador são os jogos próprios da faixa, com 13 e 32 por nível. A contagem por biblioteca sai de `producao/indice-de-atividades.py`, que refaz `pesquisa/indice-atividades.json` e `pesquisa/resumo-bibliotecas.json`; rode depois de `producao/preparar-cadastro.py`. Nas oficinas, o motor aceita qualquer organização geometricamente válida, sem impor uma ordem arbitrária entre peças equivalentes.

O painel **Minha representação com peças** oferece círculos, quadrados, triângulos, estrelas, sol e lua, com cores, toque, teclado, giro, arrasto e desfazer. É um apoio autoral: não resolve o problema nem atribui correção pela aparência do desenho. O rascunho permanece no aparelho. Nas justificativas, a pessoa pode incluir a descrição de sua representação no registro enviado. As montagens do motor de peças e as respostas da atividade seguem o mecanismo persistido da plataforma. As representações auxiliares ficam desligadas nas tentativas reservadas.

## Receita visual aplicada

**Faísca e Explorador têm o Caderno da família** (`materiais/caderno-da-familia.pdf`), no lugar dos cadernos antigos de atividades e resoluções. É uma página por jogo, com a foto de cada rodada, a pergunta, a dica, como ajudar, o que observar e as respostas. Ele é material da área da família: não vai anexado nas aulas. Mudou um jogo, uma pergunta ou uma resposta dessas duas bibliotecas? Refaça o caderno, com a bancada no ar (`packages/community-kids/qa/bibliotecas/`):

```bash
cd docs/aulas-interativas-tecnico/matematica-olimpica/producao/caderno-da-familia
BANCADA=http://127.0.0.1:5311 node fotos.mjs faisca/matematica/basico 4.3   # só as rodadas mexidas (ou 1-13)
bun gerar.ts faisca explorador        # textos vêm dos manifestos e do Core
python imprimir.py faisca explorador  # reprova página que passa do rodapé
```

A solução escrita das rodadas em que o Zappy só comemora fica em `complementos.ts`, e ela se confere pela configuração da rodada.

**Do Construtor ao Realizador há o Caderno de desafios e as Resoluções** (`materiais/atividades.*` e `materiais/resolucoes.*`, em PDF e Word). É uma página por jogo, com o mesmo número e nome da biblioteca, as três rodadas, o desenho da tela, espaço para resolver e outro caso. As perguntas e as respostas saem dos mesmos arquivos da biblioteca (`mapa-<nivel>.json` e `importacao/`). Mudou um jogo dessas faixas? Refaça o caderno, com a bancada no ar:

```bash
D=docs/aulas-interativas-tecnico/matematica-olimpica/producao/caderno-de-desafios
BANCADA=http://127.0.0.1:5311 node $D/fotos.mjs construtor/matematica/basico 5.1 7.3   # só as rodadas mexidas
bun $D/gerar.ts construtor          # avisa a rodada que precisa da foto de outro caso (--pedidos)
python $D/imprimir.py construtor    # PDF; reprova página que passa do rodapé
python $D/word.py construtor        # Word; mede no Word instalado e mantém um jogo por página
```

Os jogos 26 a 39 do Construtor não são fotos: as rodadas do papel ficam em `jogos-do-ano.ts`, e o desenho de cada uma é vetorial, em `figuras.ts`. O teste `qa/caderno-de-desafios.test.ts` refaz as contas escritas nas explicações.

`no-papel.json` guarda o que muda ao sair da tela: botões que não vão para a foto, desenhos que mostram só o começo de uma ferramenta (e por isso não vão) e as rodadas de montagem livre reescritas com números fixos.

**As apostilas dos nove cursos** (`materiais/apostila.pdf` e `.docx`) têm gerador próprio. São duas páginas por aula, com os números, os desenhos e os exemplos do vídeo. As dos alunos trazem a explicação, um engano comum, as perguntas do “Sua vez” e as respostas no fim: a criança lê e resolve sozinha. No Faísca, um adulto lê em voz alta e a criança aponta, conta e fala. As dos adultos trazem a história da aula, as três ideias, dois casos para decidir e um quadro para a semana. O texto e os desenhos ficam em `aulas/*.ts`, escritos a partir do `curso-editorial.json`, dos roteiros e dos storyboards. O jeito de escrever, o tamanho dos textos e a conferência estão em [COMO-ESCREVER.md](producao/apostilas/COMO-ESCREVER.md). Mudou uma aula? Corrija a página dela e refaça (o gerador para se o título não for igual ao do curso):

```bash
A=docs/aulas-interativas-tecnico/matematica-olimpica/producao/apostilas
bun $A/gerar.ts explorador          # ou outra faixa, familia, professores
python $A/imprimir.py explorador    # PDF, capa e fotos dos desenhos; não grava se algo passar da página ou encostar
python $A/word.py explorador        # Word; mede no Word instalado e mantém a mesma numeração do PDF

bun $A/gerar.ts explorador --aulas 9-16 && python $A/imprimir.py --olhar explorador-9-16   # só um trecho, com fotos
bun $A/questoes.ts explorador 9-16   # as perguntas sem o gabarito, para outra pessoa resolver
```

Depois de imprimir, olhe todas as páginas. A conferência automática pega texto fora da página, desenho pequeno e linha sobre texto, mas não pega um desenho errado.

O que a leitura das aulas mostrou de errado ou confuso nas falas, faixa por faixa, está em [REVISAR-NOS-ROTEIROS.md](REVISAR-NOS-ROTEIROS.md). Os erros foram corrigidos em 27/12/2026; a lista guarda o que ainda pede revisão.

**Regras das provas citadas nas apostilas** (consulta em 25/12/2026, nos sites oficiais; o regulamento de 2027 não apareceu em nenhum dos dois). Quando sair um regulamento novo, confira estes números e troque o ano no texto das aulas 7 (família) e 6 (quem ensina):

| O que a apostila diz | Fonte |
| --- | --- |
| OBMEP, primeira fase: 20 questões de múltipla escolha, 2 h 30 min, sem celular | [regulamento da 21ª OBMEP, 2026](https://obmep.org.br/docs/2026/21a_OBMEP_REGULAMENTO-2.pdf), itens 4.1.1, 4.2.2 e 4.4.14 |
| OBMEP, segunda fase: discursiva, 6 questões, 3 h, sem calculadora nem celular | o mesmo regulamento, itens 5.1.1, 5.2.7 e 5.4.5 |
| Cada escola classifica um número limitado de alunos por nível, pelas notas | o mesmo regulamento, itens 4.6 e 4.7 |
| OBMEP Mirim: 15 questões de múltipla escolha, 1 h 30 min nas duas fases, sem aparelho eletrônico | [regulamento da 5ª Olimpíada Mirim, 2026](https://olimpiadamirim.obmep.org.br/regulamento), itens 7.1, 9.4, 9.7, 12.5 e 12.7 |

Os simulados do Explorador ao Visionário usam o gerador comum. Ele usa diretamente [visual.ts](../recursos/caderno-visual/visual.ts) e a [receita de capa e seções](../recursos/caderno-visual/README.md): `capaHtml`, `cssDoCaderno`, `cabecalho`, `caixa`, `passo`, `nota`, `entrega`, `icone` e `rodape`. A capa conserva arte superior, painel, pílula, título em duas cores e marca canônica. As marcas adultas usam os arquivos canônicos correspondentes, sem recolorir.

A adaptação por perfil altera densidade, fonte, apoio visual, mediação e forma de resposta. Faísca tem ilustração dominante e comando curto. Nas faixas seguintes, diagramas conectam casos, registros e relações. No Realizador, a apresentação e o tratamento são adultos. [Didática por perfil](PERFIS-E-DIDATICA.md), [continuidade dos personagens](IDENTIDADE-E-PERSONAGENS.md).

O conteúdo de cada livro fica em `*.conteudo.json`; a paginação medida, em `*.paginacao.json`. O HTML permite conferir a receita. O texto do Word permanece editável; sua capa usa a composição ilustrada renderizada. As fontes estão em `assets/fontes/`. O PDF incorpora as fontes; para editar Word com a mesma tipografia, disponibilizar as fontes no computador de edição.

## Função matemática antes do encaixe gráfico

Uma fila é uma fila única, mesmo quando o número de peças aumenta. Para organizar, o enunciado pode apresentar fichas espalhadas; a resolução de uma tarefa de enfileirar mostra todas alinhadas. Uma sequência conserva ordem e bloco; uma medida conserva unidade e origem; uma vista espacial conserva o ponto de observação combinado. O arranjo visual não pode contradizer a ação que se pretende ensinar.

A paginação trata pergunta, figura e resolução comentada como uma unidade semântica. Havendo excesso, reorganiza a unidade, ajusta uma ilustração com limite de legibilidade ou cria continuação. O rodapé tem área reservada e uma margem adicional mínima de 28 px em relação ao conteúdo no PDF. O Word reserva 26 mm no limite inferior da área de texto. Não reduzir todas as fontes para fazer uma página caber. Os relatórios conferem cada página, e a revisão visual complementa as medições.

## Reproduzir a geração

Executar na raiz do repositório, na ordem abaixo. Os geradores escrevem somente os cursos desta frente e a pasta comum.

```powershell
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/experiencias_nativas.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/simulados.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/ilustracoes.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/finalizar.py
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-faisca.ts
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-explorador.ts
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-construtor.ts
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-inventor.ts
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-arquiteto.ts
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/diagramar.py
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar-caderno.ts
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/renderizar.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/word-canonico.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/documentar.py
python docs/aulas-interativas-tecnico/matematica-olimpica/producao/formatar.py
```

O `faca-voce-faisca.ts` põe nas 12 aulas da Faísca a seção "Faça você" (o jogo da Faísca com dois momentos: como no vídeo e outro caso, do catálogo `AULAS_FAISCA` do core) no lugar da pergunta de múltipla escolha. Com `--check`, só confere.

Os vídeos da Faísca (fala, objetivo, títulos das partes e Na tela) vêm de `FAISCA_VIDEO` em `pedagogia.py` (revisão de 22/12/2026, aulas animadas em flat 2D). Para regerar só a Faísca, sem tocar nas outras faixas, na apostila, no README, no `modulos.md` e no `fontes.md`: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --so-faisca`. Ele escreve `curso-editorial.json`, roteiros, `.elevenlabs.txt` e manifestos, conserva a ilustração de cada aula e o `retireBlockKeys`, roda o `faca-voce-faisca.ts`, escreve os roteiros de novo (o Faça você deles cita o jogo atual), atualiza a linha da Faísca no `catalogo-cursos.json` e formata os JSON com o Biome. O storyboard e a conferência ficam em `faisca/matematica-olimpica/producao-flat2d/` (`storyboards.py` e `conferir.py`).

O `faca-voce-explorador.ts` faz o mesmo nas 18 aulas do Explorador (catálogo `AULAS_EXPLORADOR`): a seção entra antes do vídeo 3 (o engano comum) nas aulas 1 a 13 e depois do vídeo 2 nas aulas 14 a 18, no lugar da pergunta de múltipla escolha ("541.0"), e conserva as outras aposentadorias do manifesto. Com `--check`, só confere.

Os vídeos do Explorador (fala, objetivo, títulos das partes, Na tela e a folha do storyboard, frase a frase) vêm de `producao/explorador_video/` (revisão de 22/12/2026, aulas animadas em flat 2D): três clipes nas aulas 1 a 13 e dois nas 14 a 18, 49 ao todo; os vídeos 3 a 6 antigos das aulas 1 a 13 saem pelo `retireBlockKeys`. Para regerar só o Explorador: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa explorador` (com `--check`, só confere; `--so-faisca` é o mesmo que `--faixa faisca`). O storyboard, o `cenas.json`, a conferência e o review ficam em `explorador/matematica-olimpica/producao-flat2d/` (`storyboards.py`, `conferir.py`, `REVIEW.md`).

O `faca-voce-construtor.ts` faz o mesmo nas 45 aulas do Construtor (catálogo `AULAS_CONSTRUTOR_ANO`, plano de 27/12/2026): a seção entra logo antes do último vídeo (`conferir`, o "Olho no engano" que fecha todas as aulas), com dois ou três momentos. O terceiro, quando existe, chama "Agora um desafio" ou "Agora crie o seu". Cada momento tem o plano visível e um registro completado pelo teclado numérico de toque. Com `--check`, só confere. O catálogo antigo, `AULAS_CONSTRUTOR` (25 aulas), continua no core sem mudança: os momentos que o curso novo reaproveita e as aulas do Inventor em diante partem dele.

Os vídeos do Construtor (fala, objetivo, títulos das partes, Na tela e a folha do storyboard, frase a frase, com os figurinos e os cenários descritos) vêm de `producao/construtor_video/` (`m1.py` a `m9.py`, um arquivo por módulo; `__init__.py` guarda os nomes das aulas e dos módulos): 45 aulas e 138 clipes, dois de ideia (três nas aulas 31, 33 e 40) e o "Olho no engano". Antes de gerar, `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/construtor_video/checar.py 1-45` confere a fonte contra o jogo (respostas, plano e Rever). Para regerar só o Construtor: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa construtor` (com `--check`, só confere); ele escreve também o `modulos.md` e a lista de aulas do README do curso. O storyboard, o `cenas.json`, o README do acervo, a conferência e o review ficam em `construtor/matematica-olimpica/producao-flat2d/` (`storyboards.py`, `conferir.py`, `REVIEW.md`). As 25 aulas de antes estão no histórico do Git (até `f5d31d77eb`).

O `faca-voce-inventor.ts` faz o mesmo nas 32 aulas do Inventor (catálogo `AULAS_INVENTOR`): a seção entra antes do vídeo 3 (o engano comum) nas aulas 1 a 18 e depois do vídeo 2 nas aulas 19 a 32, no lugar da pergunta de múltipla escolha ("1.214285714"), e conserva as outras aposentadorias do manifesto. Além do plano e do registro, cada momento pede uma previsão antes de fazer e termina com o "Por quê?": quem joga escolhe a razão certa entre três cartões. Com `--check`, só confere.

Os vídeos do Inventor (fala, objetivo, títulos das partes, Na tela, a folha do storyboard frase a frase, os figurinos e os cenários descritos, e o "No vídeo:" de cada momento do jogo) vêm de `producao/inventor_video/` (revisão de 22/12/2026, aulas animadas em flat 2D, linguagem Laboratório de ideias): três clipes nas aulas 1 a 18 e dois nas 19 a 32, 82 ao todo; os vídeos 3 a 6 antigos das aulas 1 a 18 saem pelo `retireBlockKeys`. Antes de gerar, `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/inventor_video/checar.py` confere a fonte contra o jogo (respostas, comparação de estratégias, plano e Rever, que precisa ser o mesmo no core: `nr1-aulas.ts`, `nr2-aulas.ts` e `n1-aulas.ts` a `n3-aulas.ts`). O Arquiteto e o Realizador, que partem desses momentos, ficam com o Rever de antes (`rever-antes-do-inventor.ts`). Para regerar só o Inventor: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa inventor` (com `--check`, só confere). O storyboard, o `cenas.json`, o README do acervo, a conferência e o review ficam em `inventor/matematica-olimpica/producao-flat2d/` (`storyboards.py`, `conferir.py`, `REVIEW.md`).

O `faca-voce-arquiteto.ts` faz o mesmo nas 38 aulas do Arquiteto (catálogo `AULAS_ARQUITETO`): a seção entra antes do vídeo 3 (a revisão com critério) nas aulas 1 a 22 e depois do vídeo 2 nas aulas 23 a 38, no lugar da pergunta de múltipla escolha ("0.214285714"), e conserva as outras aposentadorias do manifesto; as aulas 3, 8, 21 e 22, que não tinham pergunta, ganham a seção também. Cada momento pede uma previsão antes de fazer e termina com a revisão da solução de um colega: quem joga toca a linha com o erro e escolhe a correção entre três cartões. Com `--check`, só confere.

Os vídeos do Arquiteto (fala, objetivo, títulos das partes, Na tela, a folha do storyboard frase a frase, os figurinos e os cenários descritos, e o "No vídeo:" de cada momento do jogo) vêm de `producao/arquiteto_video/` (revisão de 22/12/2026, aulas animadas em flat 2D, linguagem Laboratório de ideias): três clipes nas aulas 1 a 22 e dois nas 23 a 38, 98 ao todo; os vídeos 3 a 6 antigos das aulas 1 a 22 saem pelo `retireBlockKeys`. O jogo do curso é `AULAS_ARQUITETO`: os protótipos (`AULAS_ARQUITETO_BASE`, de onde o Visionário e o Realizador partem e que não mudam) com o caso próprio do Arquiteto (`qa1-casos.ts` a `qa6-casos.ts`) e o "No vídeo:" de `rever-do-arquiteto.ts`, escrito da fonte pelo `arquiteto_video/rever_no_core.py`. Antes de gerar, `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/arquiteto_video/checar.py` confere a fonte contra o jogo (respostas, comparação de estratégias, solução em linhas, plano e Rever). Para regerar só o Arquiteto: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa arquiteto` (com `--check`, só confere). O storyboard, o `cenas.json`, o README do acervo, a conferência e o review ficam em `arquiteto/matematica-olimpica/producao-flat2d/` (`storyboards.py`, `conferir.py`, `REVIEW.md`).

O `faca-voce-visionario.ts` faz o mesmo nas 42 aulas do Visionário (catálogo `AULAS_VISIONARIO`): a seção entra antes do vídeo 3 ("Prova ou contraexemplo") nas aulas 1 a 23 e depois do vídeo 2 nas aulas 24 a 42, no lugar da pergunta de múltipla escolha ("541.0"), e conserva as outras aposentadorias do manifesto; as aulas 3, 10, 21, 22 e 23, que não tinham pergunta, ganham a seção também. Cada momento pede uma previsão antes de fazer e termina testando a fronteira: o Zappy afirma algo que parece valer sempre, a pessoa toca o caso que testa a afirmação de verdade e escolhe entre três cartões a condição que a deixa verdadeira. Com `--check`, só confere.

Os vídeos do Visionário (fala, objetivo, títulos das partes, Na tela, a folha do storyboard frase a frase, os figurinos e os cenários descritos, a fala do Zappy onde a cena precisa dele, e o "No vídeo:" de cada momento do jogo) vêm de `producao/visionario_video/` (revisão de 22/12/2026, aulas animadas em flat 2D, linguagem Laboratório de ideias): três clipes nas aulas 1 a 23 e dois nas 24 a 42, 107 ao todo; os vídeos 3 a 6 antigos das aulas 1 a 23 saem pelo `retireBlockKeys`. O jogo do curso é `AULAS_VISIONARIO`: os protótipos (`AULAS_VISIONARIO_BASE`, de onde o Realizador parte e que não mudam) com o caso próprio do Visionário (`wv1-casos.ts` a `wv8-casos.ts`) e o "No vídeo:" de `rever-do-visionario.ts`, escrito da fonte pelo `visionario_video/rever_no_core.py`. Antes de gerar, `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/visionario_video/checar.py` confere a fonte contra o jogo (respostas, comparação de métodos, quadro de fronteira, prova em linhas, Zappy, plano e Rever). Para regerar só o Visionário: `python docs/aulas-interativas-tecnico/matematica-olimpica/producao/gerar_conteudo.py --faixa visionario` (com `--check`, só confere). O storyboard, o `cenas.json`, o README do acervo, a conferência, o review e o alinhamento com a BNCC e as olimpíadas ficam em `visionario/matematica-olimpica/producao-flat2d/` (`storyboards.py`, `conferir.py`, `REVIEW.md`, `ALINHAMENTO.md`).

O `faca-voce-realizador.ts` gera o jogo e o roteiro das 68 aulas do Realizador a partir do catálogo `AULAS_REALIZADOR`. O jogo substitui os dois painéis HTML da edição anterior. A seção entra antes do vídeo 7 nas aulas 1 a 47 e depois do vídeo 2 nas aulas 48 a 68. Cada momento começa com uma previsão sem nota e termina com uma situação do cotidiano em que o participante escolhe uma estratégia e justifica sua decisão. O gerador preserva as chaves dos vídeos e registra a retirada dos dois painéis e das perguntas antigas, quando existiam. Para conferir sem editar, execute `bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-realizador.ts --check`.

As capas ilustradas já estão no pacote; a reprodução não gera novas imagens nem substitui personagens automaticamente. O estágio `diagramar.py` organiza o conteúdo, e o estágio `gerar-caderno.ts` aplica as peças visuais oficiais. A renderização mede e pagina no navegador antes de salvar o PDF. O Word usa essa paginação e é conferido novamente no Word.

Para as prévias locais:

```powershell
bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/compilar-previa.ts
python -m http.server 8771 --bind 127.0.0.1
```

Abrir [laboratórios](http://127.0.0.1:8771/docs/aulas-interativas-tecnico/matematica-olimpica/experiencias/index.html) e [representações com peças](http://127.0.0.1:8771/docs/aulas-interativas-tecnico/matematica-olimpica/experiencias/representacao.html). As quatro experiências HTML são recursos locais executáveis; a hospedagem e a integração de seus registros à plataforma ainda precisam ser feitas. O painel de representação já tem integração no código do player para atividades que declaram `representationTools: "math-board"`.

## Importação no Admin e produção de mídia

Aplicar primeiro o código desta frente para reconhecer as ilustrações públicas e o painel de representação. Os manifestos de curso V5 são rascunhos com `plannedVideo`; não contêm vídeos fictícios. As bibliotecas em `bibliotecas/importacao/` são manifestos nativos divididos em partes. Conferir a prévia do Admin, conservando `sourceNamespace` e `key` dos itens existentes. As oficinas avulsas e sua inclusão na biblioteca têm a mesma identidade, e devem ser tratadas como uma única atividade.

Os manifestos reservados ficam em `simulados/importacao/`. A tentativa usa a política `assessment`, com pistas e devolutiva de solução retidas até o encerramento. Os arquivos `*.privado.json`, as resoluções e os catálogos de correção são materiais de produção; não são a projeção pública da atividade. A projeção nativa elimina a solução privada.

Cada uma das 16 bibliotecas reservadas contém **uma atividade para a prova inteira**, com 6 a 30 etapas. A correção de uma questão não é liberada ao terminar somente aquela etapa. As objetivas oferecem cinco alternativas e um controle explícito para deixar a questão em branco. Os 306 enunciados são distintos entre os simulados. Os discursivos têm três subitens relacionados à mesma situação.

O tempo informado é referência de aplicação, sem encerramento automático por cronômetro. A conclusão da tentativa registra a entrega; não significa aprovação nem nota oficial. A correção nativa confere respostas por questão. O cálculo ponderado Canguru, incluindo base inicial, pesos e desconto, está documentado nos cadernos de correção e nas orientações do simulado; o player não soma esses pesos automaticamente. A avaliação de justificativas continua humana.

Além do schema de importação, a validação agora materializa cada atividade e aplica o contrato real de publicação. Questões abertas usam o critério nativo para registrar a resposta; isso não transforma uma explicação registrada em justificativa matematicamente correta. O teste `docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts` confere todos os arquivos, as provas completas e os hashes dos bancos efetivamente recalculados.

Na trilha, usar a ordem curso → básica → intermediária → avançada → avaliação, com retomadas definidas por evidência. `trilha.json` é um plano editorial local, sem IDs remotos inventados. A escola confirma matrícula/equivalência para selecionar a prova. O Realizador é o curso do aluno de 18–24 anos; pais e educadores têm pastas e formações próprias.

O avatar docente continua entre Helena e Júlio. As falas completas dos vídeos estão nos arquivos `.roteiro.md` e `.elevenlabs.txt`. O Zappy orienta a prática; seus textos derivam dos manifestos em `vozes/zappy/catalogo.json`. Gerar com a voz do Zap, ouvir, ajustar pronúncia, associar os MP3s ao dicionário nativo e conferir foco de mídia são etapas pendentes. A prévia usa a síntese disponível no navegador. Não houve gravação dos vídeos, geração ElevenLabs, ensaio com alunos ou implantação em produção.

O cadastro remoto em staging foi executado em 12/12/2026: nove cursos, 253 aulas, 56 bibliotecas publicadas, 2.812 atividades de prática e 35 edições de 16 provas completas, com suas prévias editoriais aprovadas para homologação. Os nove catálogos e as nove trilhas também foram publicados. As sete trilhas de alunos aparecem na área Matemática; responsáveis e educadores têm trilhas próprias. Capas e 32 anexos de apoio foram associados aos cursos; resoluções reservadas não foram colocadas como consulta pública. IDs reais estão no `publicacao-staging.json` de cada curso e no [recibo geral](pesquisa/cadastro-staging.json). O modo de teste do Admin usa os controles do player e a conferência do servidor, sem escrever progresso ou aprovação editorial.

## Evidências de verificação

- [Revisão completa, correções e integração](REVISAO-E-INTEGRACAO.md).
- [Registro da revisão anterior](pesquisa/VERIFICACAO-FINAL.md).
- [Manifestos de curso](pesquisa/validacao-cursos.json).
- [Bibliotecas, avaliações e referências geométricas](pesquisa/validacao-nativa.json).
- [Questões, alternativas e cobertura](pesquisa/verificacao-editorial.json).
- [Limites de cada página do PDF](pesquisa/auditoria-layout.json).
- [Receita canônica, fontes e imagens](pesquisa/layout-canonico.json).
- [Renderização dos arquivos Word](pesquisa/renderizacao-word.json).
- [Medição dos documentos PDF e Word](pesquisa/verificacao-documentos.json).
- [Experiências locais](pesquisa/verificacao-experiencias.json) e [painel de representação](pesquisa/verificacao-representacoes.json).

A referência matemática independente recalcula as famílias registradas no relatório; as demais passaram por revisão editorial da fonte. Os simulados são autorais, sem calibração de dificuldade com alunos. Para observar transferência ao formato real, usar também uma edição oficial ainda não estudada pela pessoa. A preparação busca cobertura e compreensão; um percentual de prática não garante acerto integral numa prova nova.
