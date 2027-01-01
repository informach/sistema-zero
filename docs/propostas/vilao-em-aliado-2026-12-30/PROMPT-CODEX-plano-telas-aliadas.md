# Pedido: programar a ferramenta "Plano Telas Aliadas"

Você vai programar uma ferramenta inteira do curso "Transformando o vilão em aliado", na plataforma Família. Leia este arquivo todo antes
de começar. Os prints estão na pasta `C:\Users\tocha\Downloads\Plano Telas Aliadas - prints para o Codex`.

Três avisos antes de tudo:

1. **A maioria das pessoas vai usar pelo celular.** Celular, tablet e computador são requisito, e a parte 5 é sobre isso. Comece cada tela
   pelo celular.
2. **Outra sessão do Codex está trabalhando agora** no Jogo de Treino e em "Criar um jogo". A parte 6 diz em que arquivos você não mexe.
3. **Mostre as telas antes de seguir.** Na parte 15 há uma parada para aprovação visual.

## 1. Para que serve

O curso é para quem tem filho. O foco dele é um só: **a pessoa passa a enxergar a tela como uma ferramenta e sabe usar essa ferramenta no
desenvolvimento do filho.** Não é um curso sobre tempo de tela. Nada nesta entrega pergunta, mede ou aconselha sobre horário, limite ou
hora de parar.

O plano leva isso para a semana da pessoa. Ela marca os dias que consegue e diz como vai estar em cada um: com tempo, corrido ou sem poder
parar. O plano monta a semana com uma frase para cada dia, usando o que o filho adora, a idade dele e o que vale a pena exercitar. No dia,
ela abre, lê a frase e usa. Depois, toca em como foi, e a semana seguinte vem ajustada.

A ferramenta precisa ser prática e útil toda semana. Se abrir a tela e ler a frase do dia levar mais de dez segundos, algo está errado.

**O plano é ferramenta, e não atividade.** Ele fica na página do curso, acima das aulas. Nunca é bloco de aula.

**Ele é um bônus de quem faz o curso.** Abre quando a pessoa conclui a aula escolhida no admin (neste curso, a aula 10) e não fecha mais.

## 2. O que entra e o que fica para depois

| Entra agora | Fica para outro pedido |
|---|---|
| O plano na lista de ferramentas, com a liberação pela aula | "Ideia pra agora" e "O que isso exercita?" |
| A primeira vez, a semana e a tela de hoje | As atividades "Antes de começar" e "Antes de ir" |
| "Como foi?" e o ajuste da semana seguinte | Refazer as dez atividades do curso |
| "O que já fizeram" | Tirar das aulas o plano antigo |
| As 425 ideias, em três idades, tiradas dos arquivos de texto do curso | A pergunta "Nos últimos sete dias, quantas vezes…", que aparece nos prints 12 e 32 |
| O lembrete por e-mail, com "Parar de receber" | Gravar vídeo, publicar o curso ou mexer em aula já publicada |
| Ouvir, falar, copiar, mandar a mensagem e PDF | |

**Sobre o que ainda não existe:**

- A atividade da aula 2 ainda não guarda o que vale a pena exercitar. Quem não respondeu escolhe na própria tela do plano, em "O plano já
  conhece o Theo".
- A atividade da aula 3 ainda não guarda como costuma ser um dia comum. Sem essa resposta, todo dia marcado começa em "Corrido".
- "O que isso exercita?" ainda não existe. No dia sem poder parar, use os jogos guardados em "Criar um jogo" e a sugestão da idade. Não
  mostre a linha "Você olhou em 'O que isso exercita?'", que está nos prints 03 e 29. Deixe o lugar pronto para ela entrar depois.

## 3. Onde ler o desenho

Você não tem acesso ao canvas e não precisa dele.

Pasta do desenho: `docs/propostas/vilao-em-aliado-2026-12-30/`

| Arquivo em `gen/` | O que tem |
|---|---|
| `t11-plano.mjs` | Todas as telas do plano, com os textos e uma nota embaixo de cada uma explicando o porquê |
| `t4-em-casa.mjs` | A página do curso, o cartão, o cadeado, a comemoração e o cabeçalho das ferramentas |
| `banco.mjs` | Como escolher a ideia, a frase, a idade e o "Como fazer" |
| `t7-admin.mjs`, `ferramentas.mjs` | O plano no admin, os textos curtos e do que ele precisa |
| `base.mjs`, `mais.css` | Cores, letras e peças usadas no desenho |

Leia também `docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/FERRAMENTAS.md`: "O foco", "Quando cada ferramenta
abre", "Plano Telas Aliadas", "O que cada ferramenta precisa saber" e "Para quem programa".

O código em `gen/` é maquete: serve para copiar textos, medidas, cores e desenhos. **Não importe dele em produção.**

**Os prints:**

| Número | O que mostra |
|---|---|
| 01, 02, 03 | Hoje no celular: dia corrido, com tempo e sem poder parar |
| 04 | Dia sem nada marcado |
| 05 | A primeira vez: os dias |
| 06, 07, 08 | A semana, a hora do lembrete e "Mudar do meu jeito" |
| 09, 10, 11 | Como foi: deu certo, ele não quis, não deu tempo |
| 12, 13 | Uma semana depois e o que já fizeram |
| 14, 15, 16 | O mesmo dia com 5, 8 e 13 anos |
| 17 | O e-mail do lembrete |
| 18, 19, 20 | A ferramenta liberada, a página do curso e "ainda não abriu" |
| 21, 22, 23 | Tablet em pé |
| 24 a 33 | Computador |
| 34, 35 | Página do curso e admin, no computador |
| 36, 37 | Celular pequeno, de 320 px |
| 38, 39 | Tablet deitado, de 1024 px |

Os prints da página do curso e do admin mostram as quatro ferramentas, porque são o desenho final. Na sua entrega aparecem só as que
existem: "Criar um jogo" e o plano. O print 20 mostra "Criar um jogo"; a tela é a mesma, com o nome do plano.

**Quando o print e a plataforma discordarem:** o print manda na organização da tela e nos textos. A plataforma manda no comportamento das
peças que já existem (botão, campo, interruptor, foco, menu). Se faltar uma peça, crie no pacote certo, no mesmo estilo.

## 4. Regras do projeto

Leia o `CLAUDE.md` da raiz e o de cada pacote antes de editar nele: `familia`, `members`, `member-shell`, `core`, `api-gateway`, `ui`,
`messaging`, `admin`.

**Trabalho e Git**

- Trabalhe num worktree seu, a partir da `origin/staging` atual, na branch `qa/plano-telas-aliadas`. A pasta principal e os outros
  worktrees têm trabalho de outras pessoas: não toque, não apague e não commite nada que não seja seu.
- `git add` só com os caminhos que você mudou. Nunca `push --force`.
- **Nada pesado neste computador.** Aqui, só Biome nos arquivos mexidos e teste pequeno. Tipos, suítes, navegadores e builds rodam no
  GitHub. Push numa branch `qa/**` dispara o CI focado sozinho.
- Não use `bun x tsc`. Arquivo gerado sai com o Bun 1.3.11 e com fim de linha LF.
- Migration nova sai do Drizzle. Nunca escreva o `when` à mão.
- Cada push na `staging` pode ir para produção por outra frente. Só integre fase inteira e funcionando. O plano só entra na lista `tools`
  na última fase, para nada aparecer pela metade.
- Siga `docs/ambientes-e-fluxo.md`, com a medida de desempenho antes e depois.

**Não pode quebrar**

- "Criar um jogo", as respostas e os jogos guardados de cada filho.
- O mapa da aula 1 e o plano antigo, que continuam funcionando dentro das aulas. Não apague resposta nem mude a leitura deles
  (`packages/members/src/domain/learning/family-interest-map.ts`).

**Texto**

- A tela conversa com quem tem filho: "tá", "pra", "a gente", frase curta e completa. Nada de estilo telegrama. No admin, o texto é neutro
  e usa "para".
- Nunca use travessão. Nunca escreva "pais" na tela. Não diga "aluno" na Família.
- Nunca diga "errado", "errou", "falhou" ou "perdeu". Não mostre nota, pontos, sequência de dias, porcentagem nem comparação com outras
  crianças. **Dia sem resposta não é falha e não gera cobrança.**
- Não prometa resultado na escola nem diagnóstico. Não cite estudo, instituição ou pessoa de fora.
- Os cinco usos da tela têm o mesmo peso. Nenhum texto diz que um é melhor que o outro.
- Todo texto que fala do filho tem a versão com "ele" e a versão com "ela", incluindo "filho/filha", "pro/pra", "do/da" e "pronto/pronta".
  `comPronome`, em `ideias.ts`, já resolve isso para as ideias.
- Palavra nunca quebra no meio.

**Visual e acesso**

- Nunito, cartões claros, botão principal azul, ícones de contorno (nunca preenchidos), sem emoji. Use as peças e as cores que a Família já
  tem (`sz-page`, `sz-card`, `sz-btn`, `sz-btn-outline`, `sz-tag` e as variáveis do tema).
- Letra de 15 px ou mais. Campo de texto com 16 px ou mais, para o iPhone não aproximar a tela sozinho.
- Tudo com teclado, foco visível, nome para leitor de tela e movimento reduzido respeitado. Cor nunca é o único sinal de escolhido.

**Custo e privacidade**

- Sem inteligência artificial e sem serviço pago. A voz é a do aparelho, como "Criar um jogo" já faz.
- O nome do filho e o texto que a pessoa escreve não vão para endereço, log nem métrica. No e-mail do lembrete entra só o primeiro nome.

## 5. Celular, tablet e computador

**Isto é requisito de entrega, e não acabamento.** Tem que funcionar bem nos três.

| Tamanho | Como fica |
|---|---|
| Celular, de 320 a 599 px | Uma coluna. É a tela principal. Prints 01 a 20, 36 e 37 |
| Tablet em pé, de 600 a 1023 px | A barra de cima e as abas de baixo do celular, com o meio usando a largura. Dois dias por linha, todos abertos. A frase e o "Como fazer" lado a lado. Prints 21, 22 e 23 |
| Tablet deitado e notebook, de 1024 a 1359 px | O menu do lado aparece e o meio fica mais estreito. Os cinco usos continuam em duas linhas dentro do dia. Prints 38 e 39 |
| Computador, de 1360 px em diante | Prints 24 a 33 |

**Regras**

1. Quem decide é o espaço da ferramenta, e não o da janela. Use `@container`, como `game.css` já faz. O menu lateral muda o espaço sem mudar
   a janela.
2. **No celular, a frase do dia aparece sem rolar** em 360 × 640. É a tela que a pessoa mais abre, muitas vezes em pé, com uma mão.
3. **O cabeçalho no celular é baixo e igual nas ferramentas:** uma linha "← nome do curso", o desenho, o nome da ferramenta e o botão do
   filho. Sem segunda frase de apresentação. Essa peça já está na `staging`, e "Criar um jogo" usa: `ToolPath` e `ToolHeader`, em
   `packages/familia/src/components/familia/course-tools/tool-header.tsx`. **Use as duas.** Elas já cuidam do celular, do tablet e do
   computador.
4. Nada passa da largura da tela, a partir de 320 px, e nada rola de lado.
5. Botão, opção e interruptor têm 44 px ou mais nos dois sentidos, com espaço entre eles para o dedo.
6. No celular, "Guardar a semana" fica preso embaixo, acima das abas do aplicativo, respeitando a área segura do aparelho
   (`env(safe-area-inset-bottom)`). Ele nunca cobre o último item da página.
7. Com o teclado aberto, o campo em que a pessoa escreve e o botão de guardar continuam alcançáveis.
8. Nada depende de passar o mouse por cima.
9. Com a letra do aparelho em 200%, os textos crescem e a tela continua usável. Não fixe altura em caixa com texto.
10. Celular deitado (640 × 360) também funciona.

**Prova:** cada tela e cada estado são abertos em 320, 360, 390, 768, 1024 e 1440 px, no Chromium e no WebKit, no GitHub. A prova falha
quando há rolagem de lado, texto cortado, palavra partida, alvo menor que 44 px ou frase do dia abaixo da primeira tela em 360 × 640. Siga o
jeito de `packages/familia/tests/criar-jogo-browser.mjs` e guarde as fotos.
A medida já existe em `packages/familia/tests/fixtures/larguras.mjs`, e o fluxo `.github/workflows/familia-larguras.yml` abre as páginas da
Família nessas larguras. Acrescente a prova do plano a ele.

## 6. Duas sessões ao mesmo tempo

A outra sessão do Codex trabalha no PR 847, branch `qa/visual-dos-jogos`. Os ajustes de celular de "Criar um jogo" e da página do curso já
estão na `staging`. Para ninguém desfazer o trabalho do outro:

**Não mexa em:**

- `packages/studio/**` e `packages/familia/public/treino/**`
- em `packages/familia/src/components/familia/course-tools/`: `create-game.tsx`, `cards.tsx`, `definition.ts`, `material.ts`, `game.css`,
  `tool-header.tsx` e todos os `.json`
- `packages/familia/scripts/revisao-jogos.ts`, `packages/familia/tests/criar-jogo*` e `packages/familia/tests/jogo-treino*`

**O que é só seu:** crie a pasta `packages/familia/src/components/familia/course-tools/plan/` para as telas, com o seu próprio `plan.css`, e a
página `packages/familia/src/app/(app)/cursos/[slug]/ferramentas/plano-telas-aliadas/`.

**Arquivos em que as duas frentes podem passar**, com mudança pequena e commit separado: `core/src/course-tools/index.ts`, `profiles.tsx`,
`locked-game.tsx`, `ui/src/course-tools.tsx` e o `CLAUDE.md` da Família (acrescente uma seção nova, sem reescrever as outras).

Antes de cada push, traga a `origin/staging` para a sua branch. Se um arquivo da lista de cima precisar mudar, pare e avise.

## 7. Parte A: entrar na lista de ferramentas

**O registro** (`packages/core/src/course-tools/index.ts`), do lado de `gameTool`:

- `id: 'plano'`, `slug: 'plano-telas-aliadas'`, `title: 'Plano Telas Aliadas'`, `art: 'plano'` (o desenho já existe em `ToolArt`)
- `description: 'A semana pronta, com a frase de cada dia e os cinco usos da tela.'`
- `duration: '3 minutos'`, `audience: 'Feita para cursos de quem tem filho'`
- `requires: ['nome', 'idade', 'assunto', 'exercitar', 'participar']`

**A informação `participar`** hoje está reservada (`z.never()`). Ela passa a ser `tempo`, `corrido` ou `parar`, e o nome na tela passa de
"Jeito de participar" para "Como costuma ser um dia comum". Projeto e resposta já guardados continuam válidos.

**A liberação é por ferramenta.** Hoje três lugares conferem só o jogo: `requireGameGrant` e a conferência de `enabled.includes('jogo')` em
`packages/members/src/application/learning/course-tools.ts`, e a chamada com `'jogo'` fixo em
`packages/members/src/infrastructure/persistence/drizzle/course-tools.repository.ts`. Passe o identificador da ferramenta. Todo comando do
plano confere, no servidor, se o plano está ligado no curso e se já abriu para aquela pessoa. A equipe passa, como hoje.

**As telas em volta**, que já existem e só precisam aceitar o plano:

- O cartão na página do curso, aberto e com cadeado (`CourseTools`, `ToolCards`). Com duas ferramentas, a grade precisa ficar boa no
  celular, no tablet e no computador.
- "Ainda não abriu" (`locked-game.tsx`) tem nome e desenho fixos do jogo. Receba a ferramenta por parâmetro.
- A comemoração de fim de aula mostra "Você liberou uma ferramenta". **Na última aula do curso não existe "Próxima aula": o botão principal é
  "Abrir o meu plano"** (print 18).
- No admin, o plano aparece sozinho quando entra na lista. Confira o verificador com as cinco informações: neste curso faltam duas, e o
  aviso não impede de salvar nem de publicar.

## 8. Parte B: os textos

Os textos já estão escritos e revisados. **Não reescreva, não resuma e não digite nenhum deles à mão.**

Pasta: `docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/`

| Arquivo | O que tem |
|---|---|
| `interesses.txt` | 85 assuntos × 5 usos: o convite do dia com tempo, de 8 a 11 anos |
| `pistas.txt` | As 425 frases do dia corrido, de 8 a 11 anos |
| `idades.txt` | As mesmas 425, nos dois tipos de dia, até 7 anos e com 12 ou mais |
| `plano-geral.txt` | As outras frases, o que deixar pronto no dia sem poder parar, a dica de cada habilidade e de cada idade, e a ligação entre a habilidade da ideia e a da aula 2 |
| `mapa-interesses.js` (`noDiaADia`) | "Onde isso ajuda", por habilidade |
| `aulas-4-5.txt`, `aulas-6-7.txt`, `aulas-8.txt` | O fechamento de cada vídeo, de onde sai o "Como fazer" |
| `ideias.ts` | Quem lê tudo isso: `lerIdeias`, `lerPistas`, `lerIdades`, `ideiaDoDia`, `faixaDaIdade`, `fraseDaPista`, `comPronome`, `lerPlanoGeral` |

**Faça um gerador com `--check`** que lê esses arquivos e grava os dados da ferramenta, separados por assunto, mais um arquivo geral. O
`--check` entra no CI e reprova quando o texto do curso mudou e ninguém gerou de novo. Os assuntos usam os mesmos números de `topics.ts`.

**O celular carrega só o que vai usar.** Os quatro arquivos somam mais de 500 KB. A tela recebe os assuntos do filho e a faixa de idade
dele, e nada mais. O servidor usa os mesmos dados para o e-mail.

**Detalhes que já causaram confusão:**

- No banco, o uso se chama "Comunicar". Na tela, é **"Conversar"**.
- A ordem na tela é sempre Assistir, Jogar, Conversar, Pesquisar, Criar.
- `{quando}` é a hora que a pessoa escolhe: "no jantar", "no carro", "antes de dormir", "quando eu acabar". `{assunto}` é o nome do interesse
  em minúsculas. O sinal `~` marca um "ele" que não é o filho. Nenhuma dessas marcas pode aparecer na tela.
- As faixas são: até 7 anos, de 8 a 11, e 12 ou mais.
- No mapa da aula 1, `uses` é uma soma de marcas, na ordem de `rotina` em `seletor-interesses.js`, que **não** é a ordem da tela. A ligação é:
  0 (vídeos, desenhos e filmes) e 5 (vídeos curtos) → Assistir; 1 → Jogar; 2 → Criar; 3 → Conversar; 4 → Pesquisar. As marcas 6 e 7 não têm
  uso direto. Escreva essa ligação num lugar só, com teste.

**O "Como fazer"** sai do fechamento do vídeo certo. As aulas 4 a 8 são os cinco usos. Dentro de cada uma, o vídeo 1 é o dia com tempo, o 2 é
o dia corrido e o 3 é o dia sem poder parar. São 15 combinações. `comoFazer`, em `gen/banco.mjs`, mostra como ler.

## 9. Parte C: o que fica guardado

O plano é **de cada filho**. Trocar o filho no botão troca o plano inteiro. O cadastro do filho e as respostas são os mesmos de "Criar um
jogo": não crie outro.

Guarde, por pessoa, curso e filho:

- os dias marcados e o tipo de cada um;
- os interesses e as habilidades que entram no plano;
- o que foi combinado para cada data: tipo do dia, uso, interesse, frase e hora de contar;
- a frase que a pessoa escreveu;
- o "Como foi?" de cada data: o resultado, o que ele fez, o que a pessoa contou e o que muda na próxima;
- as frases já usadas;
- o lembrete: ligado ou não, a hora e quando saiu o último.

**Recomendo uma tabela própria**, e não o campo `state` de `adult_course_tools`: o histórico cresce, e o envio do lembrete precisa achar quem
está na hora sem abrir o registro de todo mundo. Se encontrar um motivo melhor, decida e explique na entrega.

**Regras**

- O servidor monta a semana e escolhe as frases. O navegador manda o que a pessoa tocou, e nunca um estado inteiro. A única frase que vem do
  navegador é a de "Mudar do meu jeito".
- Frase combinada para uma data não muda sozinha. Recarregar a página, trocar de aparelho ou receber textos novos mantém a mesma frase.
- Datas no fuso de São Paulo.
- **Interesses e habilidades do plano começam com as respostas das aulas.** Tirar ou acrescentar aqui vale só para o plano e não apaga a
  resposta da aula. Se a pessoa ainda não respondeu, a primeira escolha também vai para a resposta comum, como "Criar um jogo" já faz. O plano
  pode ter mais de três interesses.
- Se a pessoa não tem nenhum filho cadastrado, a ferramenta pergunta nome, menino ou menina e idade, com a peça que já existe (`ChildForm`).
- O plano antigo das aulas não é convertido. O que passa para a ferramenta é o que está no mapa: os assuntos e os usos.
- Apagar: a pessoa apaga uma frase escrita, um registro do histórico e o plano inteiro de um filho. Tirar o filho apaga o plano dele.
- **A exclusão da conta apaga tudo.** Inclua a tabela na cobertura que já existe (`learner-removal-coverage.ts` e
  `adult-removal-peer.repository.ts`), com teste.

## 10. Parte D: como a semana é montada

1. **De um a sete dias**, com tipos que podem se repetir. Cada dia marcado começa com a resposta de `participar`. Sem resposta, "Corrido".
2. **O primeiro dia usa o que o filho mais faz na tela**, tirado do mapa. Se houver mais de um uso marcado, siga a ordem da tela. Sem mapa,
   comece em Assistir.
3. **Os outros dias passam pelos cinco usos** sem repetir enquanto houver uso novo.
4. **Os interesses se revezam.**
5. **Entre as opções que cabem, vem primeiro a que treina uma habilidade marcada.** A lista `@treina` faz a ligação.
6. **Nada se repete antes de acabar.** Quando as ideias de um interesse acabam, o plano usa as frases de `@frases` e mostra "Do que mais ele tá
   gostando agora?", em "O que já fizeram".
7. **Dia sem poder parar:** primeiro os jogos que a pessoa guardou em "Criar um jogo", até dois, com "Você fez em 'Criar um jogo'". Depois, a
   sugestão de `@prontas` para a idade, com a pergunta do fim do dia.

A mesma entrada dá sempre a mesma semana. Faça a montagem numa função pura, no `core`, com testes.

## 11. Parte E: as telas

**Onde a ferramenta abre.** Na primeira vez, em "Em quais dias você quer usar o plano?". Depois que existe uma semana guardada, **sempre em
"Hoje"**. As abas são "Hoje", "A semana" e "O que já fizeram" (no celular, "Já fizeram").

### Os dias (prints 05, 21 e 24)

- "O plano já conhece o Theo" mostra os interesses e as habilidades ligados. Um toque tira ou põe. "Outro" abre a busca de assuntos que já
  existe.
- Sete dias. Marcar um dia mostra os três tipos. Um dia já vale.
- "Montar a semana" fica desligado até existir um dia marcado, com a explicação escrita ao lado.

### A semana (prints 06, 22, 25, 26, 37 e 39)

- Cada dia mostra o tipo, os cinco usos, os interesses, a frase e o que treina. Trocar um não muda os outros dias.
- No celular, um dia aberto por vez. Os outros mostram só a frase, e "Trocar" abre.
- "Outra frase" passa para a próxima que cabe. "Mudar do meu jeito" abre a frase num campo.
- **Guardar:** na primeira vez, o botão é "Guardar a semana". Depois disso, cada toque já fica guardado, e a tela diz "Guardado".
- Se a internet falhar, a escolha continua na tela com "Não deu pra guardar. Tentar de novo". Nunca volte a escolha da pessoa sem avisar.

### Hoje (prints 01 a 04, 23, 27 a 30, 36 e 38)

- A frase primeiro. Depois "Seu dia mudou?", "Já tentou? Conte como foi", "Como fazer", "Ele tá fazendo outra coisa na tela?", o quadro "A tela
  permite, Ele exercita, Onde isso ajuda" e "Os próximos dias". No tablet e no computador, a ordem é a dos prints.
- Mudar o tipo do dia mantém o uso e o interesse e troca a frase na hora.
- "Como fazer" vem fechado no celular, já com a parte da pessoa escrita. Aberto, traz "A sua parte", "A parte do Theo", "Treino de hoje", "Aos 8
  anos" e "Se ele não quiser".
- **"Rever esse pedaço"** abre a aula na parte do vídeo certo. Use `cursoHref(slug, lessonId)` com `#section=` e o id da parte, como
  `recado-thread-client.tsx` já faz. Ache a aula e a parte pelos dados do curso, nunca por endereço fixo. Se não achar, não mostre o botão.
- **Dia sem nada marcado** (print 04): "Quer aproveitar a tela hoje também?". Um toque cria só o dia de hoje. A semana não muda.
- **Sem poder parar:** se a pessoa responde "Ainda não" em "Ele já faz sem ajuda?", o plano leva aquela atividade para o próximo dia com tempo e
  sugere outra para hoje. Se não houver dia com tempo, ele só sugere outra e diz "Faça a primeira vez junto, num dia com tempo".
- **A idade muda o botão principal.** Até 11 anos, é "Ouvir". **Com 12 ou mais, no dia corrido, é "Mandar a mensagem" no celular e no tablet, e
  "Copiar a mensagem" no computador.**

### Mudar do meu jeito (print 08)

- A frase inteira num campo, com até 240 letras, "Falar em vez de escrever", a hora de contar e duas frases prontas.
- A frase escrita não é trocada sozinha. "Voltar pra frase do plano" desfaz.

### Como foi? (prints 09, 10, 11 e 31)

- **Deu certo:** "O que ele fez?", com quatro opções de um toque e o campo para contar com as próprias palavras, com até 300 letras. Nada disso é
  obrigatório. A próxima já vem sugerida: mesmo uso, outro interesse. "Tá bom assim" confirma.
- **Ele não quis:** "O convite continua de pé" e "O que você quer mudar na próxima?": a hora, o uso da tela, o interesse ou nada. Só muda o que
  ela escolher. O quadro "A tela permitiu" não aparece.
- **Não deu tempo:** a frase vai para amanhã, se amanhã estiver livre, ou para a próxima vez daquele dia da semana. Se amanhã já tiver plano,
  mostre o próximo dia livre no lugar.
- A pessoa pode trocar a resposta depois. Responder um dia que já passou também vale.
- As quatro opções de "O que ele fez?" precisam combinar com o uso da tela do dia. Os prints trazem as de Assistir. Escreva as dos outros quatro
  usos no mesmo tom e **mostre a lista na parada de aprovação.**

### A semana seguinte (prints 12 e 32)

- "A semana que passou" aparece no alto de "A semana" na primeira vez que a pessoa abre depois do domingo, se houve dia marcado.
- Mostra cada dia, como foi e o que muda. Dia sem resposta aparece como "Sem resposta. Se quiser, conte agora", sem cobrança.
- "Ver a semana nova" fecha esse resumo.

### O que já fizeram (prints 13 e 33)

- Os cinco usos aparecem sempre, com o que o filho fez em cada um, nas palavras da pessoa. Uso que ainda não aconteceu diz "Ainda não entrou no
  plano", sem tom de falta.
- "Ver as 4 vezes" abre a lista, com a data e o botão de apagar.
- "Do que mais ele tá gostando agora?" acrescenta um interesse ao plano.

### Estados de toda tela

Carregando, vazio, sem internet, erro ao guardar, ferramenta fechada, sem acesso ao curso, filho trocado no meio e dois aparelhos abertos ao mesmo
tempo.

## 12. Parte F: ouvir, falar, mandar e baixar

Use o que já existe:

| Ação | De onde vem |
|---|---|
| Ouvir | O mesmo jeito de `create-game.tsx`. Sem voz no aparelho, o botão não aparece |
| Falar em vez de escrever | `VoiceInputButton`, do `member-shell`, como em `community/conversa.tsx` |
| Copiar | `copiar`, em `packages/member-shell/src/lib/copiar.ts`, com "Copiado" na tela |
| Mandar a mensagem | `navigator.share`, com a cópia no lugar quando o aparelho não tem. Cancelar não mostra erro. Exemplo: `mural/copiar-link.tsx`, no Kids |
| Baixar em PDF | `@cantoo/pdf-lib`, que a Família já usa. Carregue só quando a pessoa tocar |

O PDF existe em dois lugares: a semana e "O que já fizeram". Uma folha A4, letra legível no celular, com o primeiro nome do filho e sem o nome
completo de ninguém. No iPhone, confira que ele abre e pode ser guardado.

## 13. Parte G: o lembrete por e-mail (prints 07 e 17)

- **Começa desligado.** A pessoa liga, e o e-mail diz "Você pediu este lembrete no seu plano".
- Horas: 7h, 12h, 17h, 19h ou "Outra hora".
- Sai só nos dias marcados, na hora escolhida, com até dez minutos de diferença. Um por filho e por dia. Nunca dois.
- **Não sai** se ela já respondeu como foi naquele dia, se o lembrete foi desligado ou se ela não tem mais acesso ao curso. Atraso maior que duas
  horas, por queda do serviço, também não sai.
- O conteúdo é a frase do dia, o "Repare se" e o botão "Abrir o plano de hoje", que abre direto em "Hoje", passando pelo login se precisar. No dia
  sem poder parar, traz o que deixar pronto.
- **"Parar de receber" funciona sem login**, com endereço assinado. Ele abre uma página com um botão para confirmar, porque alguns programas de
  e-mail abrem os links sozinhos. Desliga só este lembrete. Hoje não existe rota desse tipo: crie, com teste de assinatura inválida e vencida.
- Siga `packages/members/src/application/renewal-reminder/send-course-reminders.service.ts` (marca depois de mandar, chave para não repetir) e a
  trava usada em `composition-root.ts`. Os ciclos que existem rodam devagar demais para uma hora exata: este precisa do próprio ciclo.
- O texto entra em `packages/messaging/scripts/seed-templates.ts`, com as peças que já estão lá. Confira no celular e no computador.
- Em teste e na staging, só mande para conta de teste.

## 14. Testes

**Pequenos, neste computador:**

- A montagem da semana: um dia, sete dias, todos do mesmo tipo, um interesse só, sem mapa, sem habilidade, as três idades, "ele" e "ela".
- As marcas `{quando}`, `{assunto}` e `~` não sobram em nenhuma das frases, nas três idades e nas duas versões.
- A ligação dos usos do mapa. O ajuste de cada resposta de "Como foi?". A virada da semana e do ano, no fuso de São Paulo.
- O servidor recusa o plano fechado, o curso sem a ferramenta, o filho de outra conta e a frase grande demais.
- O lembrete: uma vez só, na hora certa, e cada motivo para não sair.

**No GitHub:** tipos, suítes, banco de verdade, exclusão da conta e a prova de navegador da parte 5, que faz o caminho inteiro: primeira vez,
semana, hoje, mudar a frase, como foi, semana seguinte e o que já fizeram.

**Desempenho:** a tela de hoje abre com a frase visível em até 2,5 s num celular comum com 4G. Meça na staging, antes e depois, e conte o
resultado.

## 15. Ordem do trabalho

1. Ler tudo, criar o worktree e mandar um resumo curto do que entendeu, com qualquer dúvida que impeça de começar.
2. Gerador dos textos, com `--check`, e a montagem da semana, com testes.
3. Banco, comandos e liberação por ferramenta.
4. As telas do celular: a primeira vez, a semana e hoje.
5. **Parada.** Mande as fotos reais de "Os dias", "A semana" e "Hoje" (nos três tipos de dia) em 360, 768 e 1440 px, do lado dos prints, e a lista
   de opções de "O que ele fez?". Espere a aprovação.
6. "Como foi?", a semana seguinte, o que já fizeram e mudar do meu jeito.
7. Ouvir, falar, mandar, copiar e PDF.
8. O lembrete.
9. A prova nos seis tamanhos, e só então o plano entra na lista `tools`.

Se o passo 3 ou o passo 8 mudar mais coisa do que está aqui, avise antes.

## 16. Entrega

- Atualize o `CLAUDE.md` de cada pacote mexido, o `FERRAMENTAS.md` do curso (o que já existe de verdade) e o README da proposta.
- Integre na `staging` pelo fluxo do repositório e espere os testes ficarem verdes. Depois apague a sua branch e o seu worktree.
- **Não ligue o plano no curso de verdade, não publique curso ou aula e não mexa na produção.** Para testar na staging, use um curso de teste.
- No fim, conte em português, sem termo técnico: o que ficou pronto, como ver no celular e no computador, o que foi testado com o resultado real
  e o que ficou de fora, se ficou.
- Mande as fotos finais de cada tela em 360, 768 e 1440 px.
