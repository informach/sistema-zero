# Pedido: ferramentas do curso no admin e a ferramenta “Criar um jogo”

Você vai programar três coisas neste repositório, até ficarem prontas para uso:

- **Parte A.** O cadastro das ferramentas e das atividades no admin, e o lugar delas na página do curso.
- **Parte B.** Tudo o que falta no motor do Jogo de Treino, e os 18 jogos.
- **Parte C.** A ferramenta “Criar um jogo”, que usa as duas primeiras.

O desenho já está aprovado. Os prints anexados mandam no visual e nos textos. Este arquivo explica o que os prints não mostram.
Leia o arquivo inteiro antes de começar e volte a ele no começo de cada fase.

> **Regra nova, de 31/12/2026:** a ferramenta é bônus de quem faz o curso e abre quando a pessoa conclui a aula escolhida no admin. O que muda está em
> [`RECADO-CODEX-liberar-ferramentas.md`](RECADO-CODEX-liberar-ferramentas.md). Onde os dois divergem, vale o recado.

## 1. Para que serve

O curso “Transformando o vilão em aliado” é para quem tem filho. O foco dele é um só: **a pessoa passa a enxergar a tela como uma
ferramenta e sabe usar essa ferramenta no desenvolvimento do filho.** Não é um curso sobre tempo de tela. Nada nesta entrega pergunta,
mede ou aconselha sobre horário, limite ou hora de parar.

“Criar um jogo” é o primeiro passo mais fácil. A pessoa responde três perguntas, e o jogo sai pronto para jogar com o filho em cinco
minutos. Ela não monta nada e não precisa entender de jogo. Quem quiser montar do zero usa o Estúdio, que é outra coisa.

**Atividade e ferramenta são coisas diferentes, e cada item é uma só:**

- **Atividade:** serve para aprender. Fica dentro da aula, tem começo, meio e fim.
- **Ferramenta:** serve para usar com o filho. Fica na página do curso, acima das aulas, e continua depois que o curso acaba. **Nunca é
  bloco de aula.**

## 2. O que entra e o que fica para depois

| Entra agora | Fica para outro pedido |
|---|---|
| Aba “Ferramentas” no curso, no admin, com o verificador | As ferramentas “Ideia pra agora”, “O que isso exercita?” e “Plano Telas Aliadas” |
| Campo “O que esta atividade recolhe”, em toda exploração interativa | As telas de aluno de “Antes de começar” e “Antes de ir” |
| Tipo “Atividade pronta da plataforma”, com a lista fechada | Refazer as dez atividades do curso |
| O lugar das ferramentas na página do curso, na Família | Gravar vídeo, publicar o curso ou mexer em aula já publicada |
| O registro do filho e das respostas da pessoa | Lembrete por e-mail |
| O motor do Jogo de Treino completo, com os 18 jogos | O curso separado “Crie jogos pro seu filho” |
| “Criar um jogo” inteira | |

As três outras ferramentas chegam em pedidos separados. **Deixe a base pronta para elas:** ferramenta nova deve entrar com um registro na
lista, a tela dela e nada mais.

Os prints do admin e da página do curso mostram as quatro ferramentas, porque são o desenho final. Na sua entrega aparece **só a que
existe**: “Criar um jogo”. Não mostre ferramenta “em breve” nem cartão desligado para o aluno. A grade e os textos precisam ficar bons com
uma, duas, três ou quatro.

## 3. Onde ler o desenho

Você não tem acesso ao canvas e não precisa dele. Tudo está no repositório.

Pasta do desenho: `docs/propostas/vilao-em-aliado-2026-12-30/`

| Arquivo em `gen/` | O que tem |
|---|---|
| `t7-admin.mjs` | As telas do admin, com todos os textos |
| `t4-em-casa.mjs` | A página do curso e as telas da ferramenta |
| `criar-jogo.mjs` | As três perguntas, o cartão do jogo pronto, a vez do filho e a tela de depois |
| `jogos.mjs` | Os 18 jogos (`JOGOS`) e as nove habilidades (`HABS`), com nomes, frases, rodadas e desenho de cada tela |
| `t6-criar-jogo.mjs` | Como o jogo muda, a tabela de idades (`IDADE`), as notas de cada jogo (`PRANCHAS`) |
| `arte-jogos.mjs` | Os desenhos novos, os seis cenários e os seis conjuntos de assunto já feitos (`KIT`) |
| `ferramentas.mjs` | A lista de informações (`INFO`), do que cada ferramenta precisa (`PRECISA`) e os textos curtos (`CASA`) |
| `base.mjs`, `mais.css` | Cores, letras e peças da Família usadas no desenho |

Também leia `docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/FERRAMENTAS.md`, principalmente “Como entram no
admin”, “Criar um jogo” e “Para quem programa”.

**Os prints.** Cada tela tem um nome (por exemplo `JogoCasa`). Quem anexou pode ter mandado com outro nome de arquivo. As mesmas imagens
estão em `docs/propostas/vilao-em-aliado-2026-12-30/shots/<nome>.png`, na pasta principal do repositório. Elas não vão para o Git; se não
estiverem no seu worktree, abra pelo caminho da pasta principal ou gere de novo com `node gen/monta.mjs`, dentro da pasta do desenho.

| Parte | Telas |
|---|---|
| Admin | `AdmFerramentas`, `AdmFalta`, `AdmRecolhe`, `AdmAntesDeIr` (esta só mostra onde fica o tipo novo de atividade) |
| Página do curso | `Curso`, `CursoC` |
| Ferramenta | `Jogo`, `JogoC`, `JogoDepois`, `JogoCasa`, `JogoCasaC`, `JogoFalta`, `JogoFaltaC`, `JogoOutro`, `JogoNina`, `JogoNinaDepois` |
| Como o jogo muda | `JogoTroca`, `JogoNivel`, `JogoIdade`, `JogoAssuntos`, `JogoMotor` |
| Os jogos | `JgLista`, `JgLista2`, `JgRota`, `JgMudou`, `JgTodos`, `JgAviao`, `JgAviao2`, `JgContrario`, `JgPousa`, `JgTorre`, `JgCaminho`, `JgTablet`, `JgOrdem`, `JgRegra`, `JgRegra2`, `JgFechou`, `JgPista`, `JgPista2`, `JgIgual`, `JgIgual2`, `JgSecreta`, `JgAgora`, `JgHistoria`, `JgQuanto` |

O código em `gen/` é maquete: serve para copiar textos, medidas, cores e desenhos. Não importe dele em produção.

**Quando o print e a plataforma discordarem:** o print manda na organização da tela e nos textos. A plataforma manda no comportamento das
peças que já existem (botão, campo, interruptor, foco, menu). Se faltar uma peça, crie no pacote certo, no mesmo estilo.

## 4. Regras do projeto

Este repositório usa `CLAUDE.md` como guia, na raiz e em cada pacote. Leia o da raiz e o de cada pacote antes de editar nele: `studio`,
`familia`, `admin`, `members`, `member-shell`, `core`, `api-gateway`, `ui`. O do Estúdio é enorme; vá direto em “Jogo de Treino: extensão
com áreas próprias” e “O Jogo de Treino é o essencial do Realizador e do adulto”.

**Trabalho e Git**

- Trabalhe num worktree seu, a partir da `origin/staging` atual. A pasta principal tem mudanças não commitadas de outras frentes: não
  toque, não apague e não commite nada que não seja seu.
- `git add` só com os caminhos que você mudou. Nunca `push --force`.
- **Nada pesado neste computador.** Aqui, só Biome nos arquivos mexidos e teste pequeno. Tipos, suítes, navegadores e builds rodam no
  GitHub: a branch `qa/criar-um-jogo` dispara o CI focado sozinha.
- Não use `bun x tsc`. Arquivo gerado sai com o Bun 1.3.11, e com fim de linha LF.
- Migration nova sai do Drizzle. Nunca escreva o `when` à mão.
- Cada push na `staging` pode ir para produção por outra frente. Só integre fase inteira e funcionando. A ferramenta só entra na lista do
  admin na última fase, então nada aparece pela metade.
- Siga `docs/ambientes-e-fluxo.md`, com a medida de desempenho antes e depois.

**Não pode quebrar**

- Os cursos já gravados usam o Jogo de Treino. Projeto antigo de criança abre, joga e aparece **igual ao que era**. Toda opção nova do
  motor tem como padrão o comportamento de hoje.
- O pacote essencial do Realizador e do adulto (versão 2, 16 blocos) não muda. Bloco novo não entra nele. Os três jogos do vídeo da aula 5
  continuam cabendo.
- A prática do curso de finanças continua no lugar em que está.
- O mapa e o plano que já existem nas aulas continuam funcionando.

**Texto**

- Na Família, a tela conversa com quem tem filho: “tá”, “pra”, “a gente”, frase curta e completa. Nada de estilo telegrama.
- No admin, o texto é neutro e usa “para”.
- Nunca use travessão. Nunca escreva “pais” na tela. Não diga “aluno” na Família.
- Nunca diga “errado”, “errou” ou “perdeu”. Não mostre nota, acerto por cento, estrelas ganhas nem comparação com outras crianças.
- Não prometa resultado na escola nem diagnóstico. Não cite estudo, instituição, palestra ou pessoa de fora.
- Todo texto que fala do filho tem a versão com “ele” e a versão com “ela”, incluindo “filho/filha”, “pro/pra”, “do/da”, “pronto/pronta”. O
  arquivo `ideias.ts`, na pasta do curso, já resolve isso para as ideias; use o mesmo jeito.
- Palavra nunca quebra no meio.

**Visual e acesso**

- Família: Nunito, cartões claros, botão principal azul, ícones de contorno (nunca preenchidos). Use as peças e as cores que a Família já
  tem (`sz-page`, `sz-card`, `sz-btn`, `sz-btn-outline`, `sz-tag`, e as variáveis do tema). Leia “Mesa da família”, “Tema do Família”,
  “Direção de arte adulta”, “Invariantes” e “Checklist” no `CLAUDE.md` da Família.
- Admin: as cores de `packages/ui/src/styles/console.css` e as peças que o admin já usa (`StatusBadge`, `LoadError`, `ReadOnlyNotice`).
- Letra de 15 px ou mais nas telas da Família. Alvo de toque de 44 px ou mais.
- Funciona no computador, no tablet e no celular, a partir de 320 px, sem rolagem de lado. Muita gente vai abrir no celular.
- Tudo com teclado, foco visível, nome para leitor de tela e movimento reduzido respeitado.
- Sem emoji. Os jogos usam só os desenhos da casa.

**Custo e privacidade**

- Sem inteligência artificial e sem serviço pago. A voz é a do aparelho, como o Jogo de Treino já faz.
- O nome do filho não vai para endereço, log, métrica nem serviço de fora.

## 5. Parte A: admin, página do curso e respostas da pessoa

### A1. Uma lista só de informações

Crie no `core` uma lista fechada, com o mesmo nome em todo lugar (sugestão: `packages/core/src/course-tools/`):

| Chave | Nome no admin | O que guarda |
|---|---|---|
| `nome` | Nome do filho, menino ou menina | primeiro nome e “ele” ou “ela” |
| `idade` | Idade do filho | número de anos |
| `assunto` | Assunto que ele adora | até três assuntos da lista do curso, na ordem marcada |
| `exercitar` | O que vale a pena ele exercitar | uma ou mais das nove habilidades |
| `participar` | Jeito de participar | reservada para o plano; defina a chave e o formato quando ela for usada |

Cada chave tem a sua validação. No mesmo lugar fica o **registro das ferramentas**: id, nome, texto curto, desenho, tempo (“5 minutos”), para
quem foi feita (“Feita para cursos de quem tem filho”) e do que precisa. Hoje entra uma: `jogo`, que precisa de `nome`, `idade`, `assunto` e
`exercitar`.

O verificador é uma função pura, também no `core`: recebe as ferramentas ligadas e as atividades do curso na ordem das aulas, e devolve,
para cada informação, quais aulas e atividades recolhem, e a partir de qual aula a ferramenta tem tudo.

### A2. O que fica guardado da pessoa

Guarde no `members`, por conta, curso e filho:

- **O filho:** primeiro nome, “ele” ou “ela” e idade. A pessoa pode ter mais de um. Se o filho já está em “Minha família”, ofereça o nome e a
  idade de lá (pela data de nascimento) e pergunte só se é menino ou menina. Quem comprou só o curso preenche os três.
- **As respostas**, pela chave da lista, com a data e de onde veio (atividade ou ferramenta).
- **Os jogos criados** (ver C7).

Regras:

- A ferramenta e a atividade leem e escrevem no mesmo lugar, pela chave. Quem responde numa vê na outra.
- Se a informação já existe, escolher outra coisa dentro da ferramenta vale só para aquele jogo e não apaga o que a pessoa disse na aula.
- A pessoa pode trocar de filho, acrescentar, mudar e apagar. Apagar um filho apaga as respostas e os jogos dele.
- Só a dona da conta, com acesso ao curso, lê e escreve. Perfil de criança não alcança essas rotas.
- Entra na exclusão da conta e na exclusão do filho. Veja `adult-removal-peer.repository.ts` e `learner-removal-coverage.ts`: o teste
  reprova tabela com dado de pessoa que não esteja lá.
- Os modelos mais parecidos que já existem são `adultCourseNextSteps` e `adultCourseHomeIdeas`, do `schema.ts` até a rota.
- Rota nova precisa entrar em `packages/api-gateway/gateway.config.ts`, na política de acesso infantil e no BFF.

**O mapa de hoje.** A atividade da aula 1 já guarda os assuntos, no formato antigo (`family-interest-map.ts`, reconhecida pelo endereço do
curso e por uma marca no HTML). Leia esses assuntos como `assunto`, sem pedir de novo e sem migrar nada à força. O evento
`learning:family-interests` continua igual. Além dele, entregue às atividades em HTML, num evento novo e genérico, o filho e as
informações já respondidas, para as próximas atividades usarem.

### A3. No admin: a aba “Ferramentas” do curso

Tela `AdmFerramentas`. A aba entra depois de “Faixa e marcações”, com `?aba=ferramentas` (`packages/admin/src/lib/course-tabs.ts` e
`course-editor-client.tsx`).

- **“Criar ferramenta” não é escrever código no admin.** As ferramentas vêm prontas da plataforma. Aqui a equipe liga as que o curso usa,
  põe em ordem e escreve o título.
- Título na página do curso, com a explicação de que sai com o nome do filho quando ele já está cadastrado (“Use a tela a favor do seu filho”
  vira “Use a tela a favor do Theo”).
- Uma linha por ferramenta: alça para arrastar (com alternativa pelo teclado), desenho, nome, texto curto, “Feita para cursos de quem tem
  filho”, “Ligada” ou “Desligada” e o interruptor.
- Ligada: o verificador. Verde quando tem tudo (“Tem tudo o que precisa a partir da aula 2”), com a aula e a atividade em link. Amarelo quando
  falta (“Falta uma informação”, “Nenhuma atividade deste curso recolhe”). Desligada: “Precisa de: …”.
- Ao lado: “O que este curso recolhe”, “E se a pessoa abrir antes?” e, quando há aviso, “O que fazer com o aviso” com o botão “Ver as
  atividades do curso” (tela `AdmFalta`).
- Embaixo: “Como aparece na página do curso”, com a mesma peça que a Família usa.
- “Salvar ferramentas” vale na página do curso na hora, sem publicar aula. Quem só pode ler vê a tela sem poder mudar.
- Serve para **qualquer curso**. A lista fica num campo do curso. O caminho de um campo novo do curso, do banco à tela, é o de
  `videoBeforeActivity`. Salvar o curso sem mandar o campo preserva o que estava. O campo também viaja na cópia e na transferência do curso
  entre ambientes (`course-transfer*`, `course-publication-*`); outra frente tem mudança não commitada nesses arquivos, então mexa pouco.

### A4. No admin: o que a atividade recolhe

Tela `AdmRecolhe`. Toda “Exploração interativa” ganha o quadro “O que esta atividade recolhe”, com uma caixa por informação da lista e,
embaixo de cada uma, “Quem usa: …” com as ferramentas do registro que precisam dela.

- É um campo do bloco. O caminho é o de `semPerguntaFinal`: contrato no `core`, validação no `members`, editor no admin.
- Vai e volta no arquivo da aula (exportar e importar manifesto). Arquivo antigo, sem o campo, continua valendo.
- “Revisar e publicar” mostra o mesmo aviso do verificador. **Avisa e nunca impede de salvar ou publicar.** Texto: “‘Criar um jogo’ está
  ligada neste curso, e nenhuma atividade recolhe ‘Idade do filho’. A ferramenta vai perguntar.”
- **Só marque o que a atividade guarda de verdade.** Hoje, no curso, a da aula 1 guarda só `assunto`. Ponha esse campo no gerador e no
  manifesto da aula 1. As outras informações entram quando as atividades forem refeitas. Faça um teste que abre cada atividade e confere se
  ela guarda o que declara.

### A5. No admin: “Atividade pronta da plataforma”

É o quarto tipo da “Exploração interativa”, ao lado de “Jogo pronto para jogar”, “Experimentação” e “Experiência em HTML” (telas
`AdmRecolhe` e `AdmAntesDeIr`). Serve para atividades que precisam de voz, de texto guardado e de tela da própria plataforma.

- Faça o tipo inteiro: contrato, validação, importação, editor e o lugar onde o aluno vê, com uma lista fechada de atividades prontas.
- A lista começa vazia. **Com a lista vazia, o tipo não aparece no editor.** “Antes de começar” e “Antes de ir” entram nela em outro pedido.
- Cada atividade pronta diz, no registro, o que recolhe. No editor, as caixas dela já vêm marcadas e não mudam.
- O verificador já sabe avisar quando um curso tem uma atividade que trabalha em par sem a outra.

### A6. Na Família: o lugar das ferramentas

Telas `Curso` e `CursoC`. Fica entre o cabeçalho e “Aulas”, no mesmo lugar da prática (`pratica`, em `curso-view.tsx`).

- Título do admin, frase embaixo, o botão com o filho (“Theo, 8 anos”) para trocar ou acrescentar, e um cartão por ferramenta: desenho,
  nome, texto curto, “Abrir” e o tempo.
- A frase acompanha a quantidade. Uma: “Pra abrir quando quiser. Ela já sabe o que você contou nas aulas.” Duas ou mais: “Duas ferramentas
  pra abrir quando quiser. Elas já sabem o que você contou nas aulas.”
- Sem filho cadastrado, o título sai como foi escrito, e o botão do filho não aparece.
- Curso sem ferramenta ligada fica exatamente como hoje.
- Endereço fixo: `/cursos/<curso>/ferramentas/criar-um-jogo`. A atividade da aula 5 vai apontar para ele depois. Ferramenta desligada ou curso
  sem acesso: a mesma resposta que a Família já dá para página que não existe.
- Quem comprou só o curso usa tudo. Não peça assinatura, Estúdio nem “Minha família”.

## 6. Parte B: o motor do Jogo de Treino e os 18 jogos

O motor fica em `packages/studio/src/official-extensions/training-game/`. **Use este motor. Não escreva outro.** Ele é texto ES5 sem crase,
desenha com DOM, começa sozinho e já tem voz, som, pausa e aviso de rodada.

### B1. Como o jogo roda fora do Estúdio

- Gere o motor para a ferramenta por script, com conferência no CI (`gen:` e `check:`), como `gen-pinta-region-runtime.ts` faz. Nada de
  cópia feita à mão.
- O jogo roda num quadro isolado, só com scripts, sem internet e sem acesso à sessão. O modelo é
  `packages/member-shell/src/components/learning-html.tsx`: mesmo tipo de quadro, mesma política e mensagens conferidas.
- A página manda uma definição (jogo, conjunto do assunto, degrau, idade, nomes, textos), e o jogo devolve avisos: pronto, rodada, acabou,
  saiu, versão que o filho montou. Valide os dois lados.
- O motor e os desenhos só carregam quando a ferramenta abre. A página do curso não fica mais pesada.
- A miniatura do cartão é a primeira tela do mesmo jogo, parada, feita com o mesmo desenho. Não é uma imagem à parte.

### B2. O visual

Os jogos ficam como nos prints: cenário do assunto no fundo, “Rodada 1 de 5” e as bolinhas no alto, botão de ouvir, quem conta e a pergunta num
cartão branco, o jogo no meio e os botões embaixo. Isso entra como um **visual novo do motor, escolhido pela definição**. O visual de hoje
continua sendo o padrão dos projetos das crianças.

Três cuidados: no celular tudo cabe em 390 × 640 sem rolar; no tablet e no computador o tabuleiro cresce e os botões vão para o lado
(`JgTablet`); a fala da pergunta é a mesma do texto.

### B3. As cinco peças novas

| Peça | O que faz | Jogos |
|---|---|---|
| **Mostrar e esconder** | Mostra coisas ou uma sequência por um tempo, esconde, e a criança escolhe ou repete. Aceita a ordem normal e de trás pra frente. No fim, mostra de novo para conferir. | lista, rota |
| **Procurar na cena** | Coisas espalhadas ou dois desenhos lado a lado. Marca cada achado na hora. Os lugares têm área de toque de 44 px ou mais. | mudou, todos |
| **Tocar na hora certa** | Coisas passam num ritmo que varia. Tem “vale” e “não vale”, e a regra pode trocar. Também responde a um aviso de lado. | aviao, contrario |
| **Ajustar e tentar de novo** | Um ou dois controles, uma tentativa, e a marca dela fica na tela. A criança muda e tenta de novo. | pousa, torre |
| **Dois no mesmo aparelho** | Uma pessoa vê e a outra não. Entre as duas, uma tela de passagem cobre tudo. | pista, igual, quanto |

### B4. O que ajustar no que já existe

Seis jogos já têm a mecânica no motor, mas **só a mecânica**. Falta o visual, e alguns comportamentos precisam mudar:

| Jogo | O que existe | O que falta |
|---|---|---|
| `caminho` | `MECH.caminho`: robô e joia em emoji; ao bater, apaga o programa inteiro | Desenhos do assunto. Ao bater, volta e marca o passo que não deu. A criança muda **só aquele passo**. |
| `fechou` | A mesma | O obstáculo aparece no meio da viagem, e ela **continua de onde parou**, com o que já andou marcado. |
| `ordem` | `MECH.ordenar`: põe números em ordem | Ordenar partes com desenho e texto, com partes que não fazem parte. No fim, a história acontece na ordem montada. |
| `regra` | `MECH.caixas`: peças de texto, confere tudo no fim | Uma peça por vez, com desenho, cor e tamanho. A regra muda no meio. |
| `secreta` | A mesma | Peça que não combina volta na hora. A regra fica escondida. |
| `agora` | `MECH.sequencia`: texto e cor | Fila com desenhos e lugar vazio no fim ou no meio. |
| `historia` | `MECH.historia`: texto | Desenho grande, sentimento, saídas, o que acontece depois e escolher outra vez. |
| `quanto` | Não existe | Cada um marca sem ver a do outro. Depois as duas respostas aparecem juntas. |

### B5. Os 18 jogos

Nome, frase, pergunta e número de rodadas estão em `jogos.mjs`. As notas de comportamento estão em `PRANCHAS`, no `t6-criar-jogo.mjs`.
Aqui está o que falta lá: **o que o jogo faz quando não dá certo.** É sempre uma informação útil, nunca uma bronca, e a criança continua na
mesma rodada.

| Habilidade | Jogo | Como funciona em qualquer assunto | Quando não dá certo |
|---|---|---|---|
| Memória | `lista` | As coisas do assunto entram na mala, na mochila ou na caixa | Ela abre de novo e mostra o que ficou de fora |
| Memória | `rota` | As luzes acendem em ordem. A cada duas rodadas certas entra mais uma, no máximo duas a mais | “Vamos ver de novo?”, e a rota acende outra vez |
| Atenção | `mudou` | Duas cenas do assunto. Muda uma coisa de lugar, de cor, ou some | “Esse tá igual nos dois.” |
| Atenção | `todos` | Uma coisa do assunto em versões parecidas: pintinhas, listras, lisa, outra cor | “Esse não tem pintinhas.” (conforme a pedida) |
| Controle do impulso | `aviao` | O personagem do assunto vale. O que confunde não vale | “Esse não vale!”, e continua |
| Controle do impulso | `contrario` | No futebol, goleiro e bola. Nos outros assuntos, o que confunde vai pra um lado, e a criança leva o personagem pro outro | “Olha pra onde ele vai!” |
| Persistência | `pousa` | O personagem voa ou pula até o lugar de chegar | “Faltou” ou “Passou”, com a marca |
| Persistência | `torre` | Empilhar blocos com os desenhos do assunto | A torre mostra onde entortou |
| Planejamento | `caminho` | Do personagem ao lugar de chegar, com o que atrapalha no meio | Volta e marca o passo |
| Planejamento | `ordem` | As partes de uma história do assunto | A história para na parte fora de lugar: “Ué, isso vem antes?” |
| Flexibilidade | `regra` | Separar por cor, tamanho ou tipo | A peça volta pra mão: “Olha a regra de novo.” |
| Flexibilidade | `fechou` | O mesmo caminho, que fecha no meio | Volta e marca o passo |
| Explicar como pensou | `pista` | Uma pessoa vê o desenho e dá pistas; a outra escolhe entre seis | “Pedir outra pista” |
| Explicar como pensou | `igual` | Uma pessoa explica o quadro; a outra monta sem ver | Os dois quadros aparecem lado a lado, e vocês comparam |
| Raciocínio | `secreta` | Duas caixas e uma regra escondida | A peça volta |
| Raciocínio | `agora` | A fila tem um pedaço que se repete | A peça volta: “Fala a fila em voz alta.” |
| Lidar com o que sente | `historia` | Três histórias do assunto: esperar, perder e o medo do que é novo | Não existe “não deu certo”. Mostra o que acontece e deixa escolher de novo |
| Lidar com o que sente | `quanto` | Uma situação, duas respostas | Não existe |

Vale para todos:

- Depois de três tentativas sem sair do lugar, o jogo oferece “Quer uma pista?”. Ninguém fica preso.
- O sorteio nunca cria rodada impossível nem repetida em seguida.
- Até os 6 anos, no máximo quatro rodadas (oito em `aviao`, seis em `contrario`). Uma partida dura de dois a cinco minutos.
- Tempo contado que acaba mostra o que faltava e segue. Não é derrota.
- No fim, comemoração curta, sem pontos. A criança lê “Acabou! Devolve o aparelho pra quem te passou.” e toca em “Devolver”. Só então aparece
  a tela do adulto.
- Nos jogos de dois, a tela de passagem cobre tudo: “Agora é a vez do Theo.” ou “Agora é a vez de Mariana.”, com o botão “Já tá comigo”. O
  nome do adulto é o da conta.

### B6. A dificuldade: idade e “Como ele tá hoje?”

Cada jogo tem oito degraus. A idade dá o ponto de partida, e a terceira pergunta desce um, fica ou sobe um.

| Idade | Primeira resposta | Resposta do meio | Última resposta |
|---|---|---|---|
| Até 4 anos | 1 | 2 | 3 |
| 5 ou 6 | 2 | 3 | 4 |
| 7 a 9 | 3 | 4 | 5 |
| 10 a 12 | 5 | 6 | 7 |
| 13 a 17 | 6 | 7 | 8 |

O texto embaixo de cada opção da pergunta 3 é a frase do degrau que vai sair, no jogo que está na tela. Para 8 anos, os textos ficam iguais
aos do print `JogoNivel`. “Mais uma rodada, um pouco diferente” sobe um degrau, só naquela rodada.

**Memória**

| | A lista | Repete a rota |
|---|---|---|
| 1 | São 2 coisas, e uma continua aparecendo. | São 2 luzes, e a primeira já vem acesa. |
| 2 | São 2 coisas, e a lista some em 15 segundos. | São 2 luzes, bem devagar. |
| 3 | São 3 coisas, e a lista some em 12 segundos. | São 3 luzes, bem devagar. |
| 4 | São 5 coisas, e a lista some em 8 segundos. | São 4 luzes. |
| 5 | São 6 coisas, e a lista some em 5 segundos. | São 6 luzes, mais rápidas. |
| 6 | São 6 coisas, de trás pra frente. (8 segundos) | São 7 luzes, mais rápidas. |
| 7 | São 8 coisas, de trás pra frente. (10 segundos) | São 8 luzes, rápidas. |
| 8 | São 8 coisas, de trás pra frente, e a lista some mais rápido. (7 segundos) | São 8 luzes, de trás pra frente. |

**Atenção**

| | O que mudou? | Acha todos |
|---|---|---|
| 1 | É 1 diferença bem grande, e o jogo mostra perto de onde olhar. | São 4 coisas, e só 1 vale. |
| 2 | É 1 diferença bem grande. | São 6 coisas, bem diferentes. |
| 3 | São 2 diferenças, bem grandes. | São poucas coisas, bem diferentes. (9) |
| 4 | São 3 diferenças. | São 16 coisas, algumas parecidas. |
| 5 | São 5 diferenças, algumas pequenas. | São 24 coisas, quase iguais. |
| 6 | São 5 diferenças, algumas pequenas, com mais coisas na cena. | São 24 coisas, e valem duas ao mesmo tempo. |
| 7 | São 7 diferenças, com o tempo contado. | São 30 coisas, com o tempo contado. |
| 8 | São 7 diferenças pequenas, com menos tempo. | São 30 coisas, e a que vale muda no meio. |

**Controle do impulso**

| | Só quando for avião | Faz o contrário |
|---|---|---|
| 1 | Passa um de cada vez, bem devagar, e no começo tudo vale. | O goleiro fica parado, e na primeira vez o jogo mostra o lado. |
| 2 | Passa um de cada vez, bem devagar. | O goleiro fica parado, mostrando pra onde vai. |
| 3 | Passa devagar, e quase tudo vale. | O goleiro avisa com tempo. |
| 4 | Passa um pouco mais rápido. | O goleiro pula mais rápido. |
| 5 | Passa rápido, e muita coisa confunde. | Às vezes vale ir pro mesmo lado. |
| 6 | Passa rápido, e a regra troca uma vez. | O goleiro pula rápido, e às vezes vale ir pro mesmo lado. |
| 7 | Passa rápido, e a regra troca várias vezes. | O goleiro pula rápido, e a regra troca várias vezes. |
| 8 | Passa bem rápido, e a regra troca sem aviso. | O goleiro finge que vai pra um lado. |

Nos outros assuntos, “goleiro” vira o que confunde do assunto (“O cachorro avisa com tempo.”).

**Persistência**

| | Pousa na pista | A torre mais alta |
|---|---|---|
| 1 | O alvo é bem largo, e a primeira marca já vem pronta. | A torre tem 2 blocos bem largos. |
| 2 | O alvo é bem largo. | A torre tem 2 blocos. |
| 3 | O alvo é largo, e o jogo diz se faltou ou passou. | A torre é baixa, e o jogo mostra o que entortou. |
| 4 | O alvo é menor, e as marcas ficam na tela. | A torre é mais alta. |
| 5 | O alvo é curto, e o vento muda. | A torre é alta, e os blocos são contados. |
| 6 | O alvo é curto, e o vento é mais forte. | A torre é alta, e a base é estreita. |
| 7 | Ele acerta a força e a altura. | A torre é alta, e cada bloco tem um peso. |
| 8 | Ele acerta a força e a altura, com vento. | Cada bloco tem um peso, e eles são contados. |

**Planejamento**

| | Até o hangar | O que vem primeiro? |
|---|---|---|
| 1 | São 2 passos, e o primeiro já vem. | São 2 passos, e o primeiro já vem. |
| 2 | São 2 passos. | São 2 passos. |
| 3 | O caminho é curto, e o primeiro passo já vem. (4 passos) | São 3 passos, e o primeiro já vem. |
| 4 | Tem três coisas atrapalhando o caminho. (7 passos) | São 4 passos. |
| 5 | O caminho é longo, e os comandos são contados. | São 6 passos, e um deles não faz parte. |
| 6 | O caminho é longo, com mais coisas atrapalhando e comandos contados. | São 6 passos, e dois não fazem parte. |
| 7 | Pra caber, ele precisa repetir comandos. | São 7 passos, e dois não fazem parte. |
| 8 | Ele repete comandos e passa num lugar antes de chegar. | São 8 passos, e dois não fazem parte. |

**Flexibilidade**

| | A regra mudou! | O caminho fechou |
|---|---|---|
| 1 | Separa por cor, e a primeira peça já vem no lugar. | O desvio é de um passo só. |
| 2 | Só separa por cor. | O jogo mostra por onde dá pra desviar. |
| 3 | O jogo avisa antes de mudar a regra. | O jogo avisa antes de fechar o caminho. |
| 4 | A regra muda uma vez, sem aviso. | O caminho fecha uma vez, sem aviso. |
| 5 | A regra muda três vezes. | O caminho fecha três vezes. |
| 6 | A regra muda três vezes, e entram mais peças. | O caminho fecha três vezes, e os comandos são contados. |
| 7 | São duas regras que se misturam. | O caminho fecha três vezes, e o lugar de chegar também muda. |
| 8 | São duas regras que se misturam, e elas mudam no meio. | O lugar de chegar muda, e os comandos são contados. |

**Explicar como pensou**

| | Dá a pista | Monta igual ao meu |
|---|---|---|
| 1 | Pode apontar e imitar, e são só 2 desenhos pra escolher. | São 2 desenhos, e pode apontar. |
| 2 | Pode apontar e imitar. | São 2 desenhos num quadro pequeno. |
| 3 | O desenho é simples, e só o nome é proibido. | São 3 desenhos num quadro pequeno. |
| 4 | Três palavras não valem. | São 5 desenhos. |
| 5 | O desenho tem mais detalhes, e só valem três pistas. | São 7 desenhos, e só valem cinco frases. |
| 6 | Cinco palavras não valem. | São 7 desenhos, e alguns ficam virados. |
| 7 | Cinco palavras não valem, e só valem três pistas. | São 9 desenhos, e só valem cinco frases. |
| 8 | Cinco palavras não valem, e só valem duas pistas. | São 9 desenhos, alguns virados, e só valem cinco frases. |

**Raciocínio**

| | A regra secreta | Qual vem agora? |
|---|---|---|
| 1 | A regra é a cor, e a primeira peça já vem no lugar. | Dois desenhos se revezam, numa fila curtinha. |
| 2 | A regra é a cor. | Dois desenhos se revezam, e ele escolhe entre 2. |
| 3 | A regra é fácil de ver, como a cor. | Dois desenhos se revezam. |
| 4 | A regra não aparece de cara. | Um desenho aparece duas vezes seguidas. |
| 5 | São duas regras juntas. | São três desenhos na mesma fila. |
| 6 | São duas regras juntas, com mais peças que confundem. | Falta um desenho no meio da fila. |
| 7 | Ele diz a regra antes de testar. | A fila cresce a cada volta. |
| 8 | Ele diz a regra antes de testar, e são duas juntas. | Duas filas se misturam. |

“Ele diz a regra antes”: a tela mostra “Fala a regra em voz alta. Depois testa.” e o botão “Já falei”. Ninguém grava a voz.

**Lidar com o que sente** não usa degraus. A terceira pergunta e a idade mudam coisas diferentes:

| Terceira pergunta | A história | Eu e você |
|---|---|---|
| Ainda não sabe dizer | A história diz o que o personagem sente e mostra duas saídas. | São 3 carinhas. |
| Diz se alguém pergunta | Ele escolhe entre três saídas e vê no que dá. | São 5 carinhas. |
| Conta sozinho | Ele diz o que o personagem sente e inventa a saída. | São 5 carinhas, e ele conta por quê. |

| Idade | O que muda |
|---|---|
| Até 4 anos | Só 2 carinhas, e as saídas são desenhos |
| 5 ou 6 | As saídas têm desenho e texto curto, e o jogo lê em voz alta |
| 7 a 9 | Texto, e o que vem depois de cada escolha |
| 10 a 12 | Depois de escolher, a tela pergunta “Por que essa?”, para responder em voz alta |
| 13 a 17 | A situação é de gente da idade: grupo de amigos, mensagem sem resposta, prova, jogo online |

**Por idade, em todos os jogos:** até os 6 anos, o jogo fala sozinho quando começa. Até os 4, é jogo para fazer no colo: o botão diz “Jogar com
ele” e a tela lembra a pessoa de jogar junto. A partir dos 13, sai o personagem que conta e fica só a cena do assunto.

### B7. O conjunto de cada assunto

A lista está em `docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/interesses.txt`: 85 linhas que começam com `@`, em 12
grupos. São 84 assuntos com nome e “Outro assunto”, que precisa de um conjunto neutro, de aventura. Use os nomes do arquivo.

**Os 85 precisam estar prontos antes de a ferramenta ir ao ar**, porque a primeira pergunta mostra os assuntos que a pessoa marcou no mapa.

Cada conjunto tem:

- quem conta (nome, desenho e “ele” ou “ela”) e o personagem do jogo;
- oito coisas do assunto;
- o cenário (um por grupo, 12 no total; seis já estão desenhados em `arte-jogos.mjs`);
- aonde chegar, o que atrapalha e o que confunde;
- onde a lista entra (mala, mochila, caixa) e os nomes dos jogos que mudam com o assunto: `lista`, `aviao`, `pousa`, `caminho` e `historia`;
- a coisa que serve para “Acha todos”, com as versões parecidas, e a que serve para separar por cor e tamanho;
- uma história em oito partes para “O que vem primeiro?”, que também funcione só com as primeiras, e duas partes que não fazem parte;
- três histórias para “Lidar com o que sente”: esperar, perder e o medo do que é novo. Cada uma com a situação, o sentimento, três saídas e o que
  acontece depois de cada saída.

Cada desenho tem, uma vez só, nome com artigo, cinco palavras que entregam a resposta (para “Dá a pista”) e as características que servem de
regra em “A regra secreta” (voa, tem rodas, tem quatro patas, é redondo).

**Desenhos.** O curso já tem 139 (`mapa_artes.py`, na pasta do curso, e `gen/desenhos.json`). Os que faltam seguem o mesmo traço: grade 108 × 88,
contorno `#142d53` de 3.4, cantos arredondados e as cores de `COR`, em `arte-jogos.mjs`. Faça em vetor que o Pinta abre. Nada de emoji, foto,
banco de imagens ou personagem de marca conhecida.

**Histórias.** Situação concreta do dia a dia, até 35 palavras por tela, sem lição de moral. Toda saída tem uma consequência possível, e dá para
voltar e escolher outra. Nenhuma é chamada de errada. Nada de morte, violência, castigo ou susto. Entre as saídas, sempre uma que pede ajuda a
alguém.

**Página de revisão.** Antes de ligar a ferramenta, gere uma página local com os 85 conjuntos, as histórias, as situações de “Eu e você” por
idade e os desenhos novos, para a equipe ler e aprovar. O modelo é `gen/ideias.mjs`. Um teste reprova conjunto incompleto.

### B8. As peças novas no Estúdio

As cinco peças também viram blocos do Jogo de Treino, para quem monta jogos no Estúdio.

- Siga o caminho que já existe: `catalog.ts` é a fonte única, e dele saem bloco, código, leitura do código, paleta e explicação para o Zappy.
- Três a cinco blocos por peça, com nome que se entende sem ajuda. Exemplos: “mostrar por [5] segundos e esconder”, “espalhar na cena”, “vale tocar
  em”, “ajustar a força de [1] a [10]”, “passar o aparelho para a outra pessoa”.
- Um exemplo pronto por peça, que abre nos blocos, vira código e volta igual.
- Alvo novo de ciclo de vida entra em `parsers/project.ts`; bloco novo entra no catálogo que o servidor confere.
- Fica fora do pacote essencial. Quem já via a extensão continua vendo o que via; os blocos novos chegam pelo caminho normal dos cursos, e a
  equipe vê tudo.
- Arquivos gerados que mudam junto: `check:pro-engine-copies`, `gen-training-art.ts --check` e, no `studio-runtime`,
  `check:validation-profile`.

## 7. Parte C: a ferramenta “Criar um jogo”

### C1. Abrir

- Cabeçalho do print: desenho, nome, frase, “Ouvir” e “Começar de novo”. Embaixo, “Pra quê” e o botão do filho.
- “Ouvir” lê a tela com a voz do aparelho, pelo recurso de ouvir que a Família já usa. “Começar de novo” limpa as três respostas e mantém o
  filho e os jogos guardados.
- **Falta nome, menino ou menina, ou idade:** aparece primeiro “Pra quem é o jogo?” (`JogoFalta`, `JogoFaltaC`), só com o que falta. Assunto e o que
  exercitar não entram ali, porque já são as perguntas 1 e 2. Se ainda não existirem, a primeira escolha feita aqui fica guardada.

### C2. As três perguntas

1. **Com que assunto?** Mostra os assuntos que a pessoa marcou, com o cenário e o personagem. “Outro assunto” abre a lista toda, por grupo, com
   busca. Sem nada marcado, mostra Animais, Blocos e encaixes e Futebol, e “Outro assunto”.
2. **O que vale a pena ele exercitar?** As nove habilidades de `HABS`. A que a pessoa marcou vem primeiro, com “Você marcou na aula 2”. O número da
   aula vem do curso, não fica fixo no código. Quem não marcou nada não vê essa etiqueta.
3. **Como ele tá hoje?** Três respostas que mudam com a habilidade, com o texto do degrau embaixo.

Mudar a habilidade limpa só a terceira resposta. Antes de responder às três, no lugar do jogo aparece “Responda às três perguntas, e o jogo
aparece aqui.”

### C3. O jogo pronto

Miniatura, “O jogo do Theo”, nome, frase, etiquetas (assunto, habilidade, resposta e idade) e “Repare se …”, com o texto de `REPARE`.

- “Passar pro meu filho”. Nos jogos de dois e até os 4 anos: “Jogar com ele”.
- “Experimentar antes”: a pessoa joga. Na saída, volta para cá, sem a tela de depois.
- “Outro jogo”: troca pelo segundo jogo da mesma habilidade, sem perder as respostas. Tocar de novo volta para o primeiro.

### C4. A vez do filho

O jogo ocupa a tela inteira do aparelho (`JogoC`), com a barra marinho, “Sair” e o nome do jogo. O botão de voltar do celular faz o mesmo que
“Sair”. Quem sai no meio volta ao cartão, que oferece “Continuar de onde parou” enquanto a página estiver aberta. Virar o aparelho não reinicia
a partida.

### C5. Depois da partida

Tela `JogoDepois`. Primeiro a pergunta sobre **como ele fez**, com três respostas e nenhuma marcada. Quando a pessoa escolhe, aparece o quadro “A tela
permitiu”, “Ele exercitou”, “Onde isso ajuda” e os dois próximos passos. A resposta não fica guardada e não vira avaliação.

O título do quadro é “Ele achou um caminho pra resolver” nas duas primeiras respostas e “Agora você já sabe como ajudar” na terceira. Em “Ele
exercitou”, o nome da habilidade vem em negrito.

**Onde isso ajuda**, por habilidade:

| Habilidade | Texto |
|---|---|
| Memória | Quando você pede duas coisas de uma vez e ele precisa lembrar das duas. |
| Atenção | Quando ele procura, no meio de um texto, só a parte que responde a pergunta. |
| Controle do impulso | Quando ele espera a vez de falar ou lê a pergunta até o fim. |
| Persistência | Quando a conta não dá certo e ele precisa achar o que mudar. |
| Planejamento | Num trabalho com várias etapas, pra saber por onde começar. |
| Flexibilidade | Quando o combinado muda de repente, ou a primeira ideia não resolve. |
| Explicar como pensou | Quando a professora pergunta “como você pensou?” ou quando ele precisa contar onde dói. |
| Raciocínio | Num problema de matemática, quando ninguém disse qual conta fazer. |

**Os textos de cada jogo.** Onde aparece Theo, entra o nome do filho.

**`lista`: Como o Theo fez pra lembrar?**
- Falou os nomes em voz alta → **Memória.** Falou os nomes em voz alta. É um jeito ótimo de guardar.
- Juntou as coisas parecidas → **Memória.** Juntou o que combina, e ficou mais fácil de lembrar.
- Foi no chute → **Memória.** Na próxima, convide ele pra falar os nomes em voz alta antes de a lista sumir.
- A tela permitiu: Ver a mala aberta, tentar lembrar e conferir na hora o que ficou de fora.
- Mais uma rodada: Entra mais uma coisa na mala, e ele tenta do mesmo jeito.
- Ele mexe: Ele escolhe o que vai na mala, fecha, e quem tenta lembrar é você.

**`rota`: Como o Theo fez pra repetir a rota?**
- Falou as cores enquanto acendiam → **Memória.** Falou as cores na ordem e guardou uma por uma.
- Seguiu com o dedo → **Memória.** Fez o caminho com o dedo e usou o movimento pra lembrar.
- Foi no chute → **Memória.** Na próxima, sugira que ele fale as cores enquanto elas acendem.
- A tela permitiu: Ver a rota acender, repetir e conferir na hora, quantas vezes quiser.
- Mais uma rodada: Entra mais uma luz na rota.
- Ele mexe: Ele inventa a rota tocando nas luzes, e quem repete é você.

**`mudou`: Como o Theo procurou as diferenças?**
- Olhou um pedaço de cada vez → **Atenção.** Olhou um pedaço de cada vez e não deixou nada pra trás.
- Comparou os dois desenhos → **Atenção.** Foi e voltou de um desenho pro outro até achar.
- Tocou em vários lugares → **Atenção.** Na próxima, sugira que ele comece por um canto e vá até o outro.
- A tela permitiu: Deixar os dois desenhos lado a lado e marcar cada diferença na hora.
- Mais uma rodada: Entra mais uma diferença, menor que as outras.
- Ele mexe: Ele escolhe o que some, o que muda de cor e o que troca de lugar. Quem procura é você.

**`todos`: Como o Theo fez pra achar todos?**
- Seguiu uma fileira de cada vez → **Atenção.** Seguiu uma fileira de cada vez até o fim.
- Falou o que tava procurando → **Atenção.** Repetiu em voz alta o que procurava e não se perdeu.
- Foi tocando no que via primeiro → **Atenção.** Na próxima, pergunte antes de começar: “O que você tá procurando?”
- A tela permitiu: Juntar muita coisa parecida e mostrar na hora o que ele já achou.
- Mais uma rodada: Entram mais coisas parecidas, e a que vale muda.
- Ele mexe: Ele escolhe o que vale procurar, e quem procura é você.

**`aviao`: O que o Theo fez quando passou o que não valia?**
- Esperou com a mão parada → **Controle do impulso.** Segurou a mão e só tocou na hora certa.
- Tocou e percebeu logo depois → **Controle do impulso.** Percebeu sozinho que tinha ido rápido demais. É assim que começa.
- Tocou em quase tudo → **Controle do impulso.** Na próxima, combine de falar “espera” baixinho quando passar o que não vale.
- A tela permitiu: Fazer passar uma coisa de cada vez, num tempo que ninguém adivinha.
- Mais uma rodada: Passa um pouco mais rápido, e entra mais uma coisa que confunde.
- Ele mexe: Ele escolhe o que vale e o que confunde. Quem segura a mão é você.

**`contrario`: O que o Theo fez antes de escolher o lado?**
- Olhou primeiro e foi depois → **Controle do impulso.** Olhou primeiro e só depois escolheu o lado.
- Foi pro mesmo lado e corrigiu → **Controle do impulso.** Foi pro mesmo lado, reparou e mudou na rodada seguinte.
- Foi sem olhar → **Controle do impulso.** Na próxima, sugira que ele fale o lado em voz alta antes de tocar.
- A tela permitiu: Mostrar pra que lado ir e ver na hora se deu certo.
- Mais uma rodada: O aviso vem um pouco mais rápido.
- Ele mexe: Ele escolhe pra que lado vai o goleiro, e quem faz o contrário é você. (Fora do futebol, o que confunde do assunto.)

**`pousa`: O que o Theo fez quando não chegou no alvo?**
- Mudou a força e tentou de novo → **Persistência.** Olhou a marca, mudou a força e tentou outra vez.
- Repetiu igual e depois mudou → **Persistência.** Viu que repetir dava no mesmo e resolveu mudar.
- Quis parar → **Persistência.** Na próxima, mostre a última marca e pergunte só: “Faltou ou passou?”
- A tela permitiu: Deixar a marca de cada tentativa, pra ele ver o que mudou de uma pra outra.
- Mais uma rodada: O alvo fica um pouco mais curto.
- Ele mexe: Ele escolhe o tamanho e o lugar do alvo. Quem tenta acertar é você.

**`torre`: O que o Theo fez quando a torre caiu?**
- Mudou um bloco de lugar → **Persistência.** Viu onde entortou e mudou só aquele bloco.
- Começou por um bloco maior → **Persistência.** Pensou na base e começou de outro jeito.
- Quis parar → **Persistência.** Na próxima, mostre onde entortou e pergunte: “Qual bloco você trocaria?”
- A tela permitiu: Ver onde a torre entortou e montar de novo na mesma hora.
- Mais uma rodada: A torre precisa ficar um bloco mais alta.
- Ele mexe: Ele escolhe os blocos e a altura. Quem monta é você.

**`caminho`: O que o Theo fez antes de sair?**
- Montou o caminho inteiro → **Planejamento.** Pensou no caminho todo antes de sair.
- Foi testando e consertou → **Planejamento.** Testou, viu onde parou e mudou só aquele passo.
- Saiu sem olhar o caminho → **Planejamento.** Na próxima, sugira que ele faça o caminho com o dedo antes de montar.
- A tela permitiu: Montar o plano inteiro, ver ele acontecer e mudar só o passo que não funcionou.
- Mais uma rodada: O caminho fica mais longo, com mais uma coisa no meio.
- Ele mexe: Ele escolhe aonde chegar e o que atrapalha. Quem monta o caminho é você.

**`ordem`: Como o Theo descobriu o que vem primeiro?**
- Contou a história do começo → **Planejamento.** Imaginou a história inteira e pôs cada parte no lugar.
- Começou pelo que tinha certeza → **Planejamento.** Começou pelo que já sabia e encaixou o resto.
- Foi experimentando → **Planejamento.** Na próxima, pergunte: “O que precisa estar pronto antes disso?”
- A tela permitiu: Trocar as partes de lugar e ver a história acontecer na ordem que ele montou.
- Mais uma rodada: Entra mais uma parte na história.
- Ele mexe: Ele escolhe as partes de outra história e embaralha. Quem põe na ordem é você.

**`regra`: O que o Theo fez quando a regra mudou?**
- Parou e olhou de novo → **Flexibilidade.** Parou, olhou de novo e seguiu pela regra nova.
- Usou a regra antiga e corrigiu → **Flexibilidade.** Percebeu que a regra antiga não servia mais e trocou.
- Ficou bravo → **Flexibilidade.** Na próxima, avise um pouco antes: “Daqui a pouco a regra muda, hein?”
- A tela permitiu: Mudar a regra no meio do jogo, com as mesmas peças.
- Mais uma rodada: A regra muda mais uma vez.
- Ele mexe: Ele escolhe a regra e a hora de mudar. Quem separa é você.

**`fechou`: O que o Theo fez quando o caminho fechou?**
- Procurou outro caminho → **Flexibilidade.** Olhou de onde tava e achou outro jeito de chegar.
- Insistiu e depois mudou → **Flexibilidade.** Viu que por ali não dava e mudou o plano.
- Ficou bravo → **Flexibilidade.** Na próxima, espere um pouquinho e pergunte só: “Por onde ainda dá?”
- A tela permitiu: Fechar o caminho no meio da viagem, sem perder o que ele já andou.
- Mais uma rodada: O caminho fecha em outro lugar.
- Ele mexe: Ele escolhe onde o caminho fecha, e quem procura outro é você.

**`pista`: Como o Theo deu as pistas?**
- Contou pra que serve → **Explicar como pensou.** Pensou no que você já conhece e contou pra que serve.
- Contou como é por fora → **Explicar como pensou.** Falou da cor, do tamanho e do formato até você imaginar.
- Apontou ou fez o gesto → **Explicar como pensou.** Já achou um jeito de contar. Na próxima, pergunte: “E pra que serve?”
- A tela permitiu: Mostrar o desenho só pra quem conta e esconder de quem adivinha.
- Mais uma rodada: Entra um desenho com mais detalhes.
- Ele mexe: Ele escolhe o desenho e as palavras que não valem. Quem dá a pista é você.

**`igual`: Como o Theo explicou onde fica cada coisa?**
- Falou o lugar certinho → **Explicar como pensou.** Disse “em cima”, “do lado” e “no meio”, e você conseguiu montar.
- Começou por um canto e seguiu → **Explicar como pensou.** Explicou numa ordem, e ficou fácil de acompanhar.
- Falou “aqui” e “ali” → **Explicar como pensou.** Na próxima, pergunte: “Aqui onde? Perto de quê?”
- A tela permitiu: Esconder um quadro do outro e mostrar os dois lado a lado no fim.
- Mais uma rodada: Entra mais um desenho no quadro.
- Ele mexe: Ele inventa um quadro novo, esconde de você e explica.

**`secreta`: Como o Theo descobriu a regra?**
- Testou uma ideia de cada vez → **Raciocínio.** Testou uma ideia de cada vez e foi eliminando.
- Comparou quem entrou com quem voltou → **Raciocínio.** Olhou quem entrou e quem voltou até achar o que combinava.
- Pediu a resposta → **Raciocínio.** Na próxima, pergunte: “O que esses dois têm de igual?”
- A tela permitiu: Testar um palpite, ver na hora se combina e tentar outro.
- Mais uma rodada: A regra muda, e agora demora um pouco mais pra aparecer.
- Ele mexe: Ele escolhe a regra secreta, e quem descobre é você.

**`agora`: Como o Theo descobriu o que vem agora?**
- Falou a fila em voz alta → **Raciocínio.** Falou a fila em voz alta, ouviu a repetição e descobriu o próximo.
- Achou o pedaço que se repete → **Raciocínio.** Achou o pedaço que se repete e continuou dali.
- Foi no chute → **Raciocínio.** Na próxima, leiam a fila juntos, em voz alta, desde o começo.
- A tela permitiu: Ver a fila inteira e testar um palpite por vez.
- Mais uma rodada: O pedaço que se repete fica maior.
- Ele mexe: Ele monta a fila, e quem descobre o próximo é você.

**`historia`: E o Theo, falou dele enquanto falava da Nina?** (tela `JogoNinaDepois`; Nina é o personagem do assunto)
- Contou uma coisa parecida → título “A história abriu a conversa”. **Lidar com o que sente.** Deu nome pro que sente e pensou antes de agir.
- Ficou só na história → título “Ele treinou com a história”. **Lidar com o que sente.** Viu o que acontece depois de cada escolha. Falar dele
  pode vir outro dia.
- Hoje não quis conversar → título “Tudo bem ficar por aqui”. **Lidar com o que sente.** Ele jogou e escolheu. A conversa pode esperar.
- A tela permitiu: Testar uma escolha, ver o que acontece e escolher de novo, sem ninguém se machucar.
- Onde isso ajuda: em “esperar”, “Quando ele precisar esperar e a paciência acabar.”; em “perder”, “Quando ele perder de verdade e chegar em casa
  com raiva.”; em “medo do novo”, “Quando ele for pra um lugar novo e der um frio na barriga.”
- Se ele quiser continuar: Pergunte só isso: “E o que te ajudou naquele dia?” Outra hora, tem mais uma história da Nina. (Em “Hoje não quis
  conversar”, só a segunda frase.) Botão “Outra história”.
- Ele mexe: Ele inventa o que a Nina faz e o que acontece depois. Quem joga é você.

**`quanto`: E aí, vocês marcaram igual ou diferente?**
- Diferente, e a gente conversou → título “Vocês se ouviram”. **Lidar com o que sente.** Contou o quanto ficaria bravo e ouviu que você sente de
  outro jeito.
- Igual, e a gente conversou → título “Vocês se ouviram”. **Lidar com o que sente.** Deu nome pro que sente e viu que você sente parecido.
- Ele não quis contar por quê → título “Tudo bem ficar por aqui”. **Lidar com o que sente.** Ele marcou o que sente. Isso já é um jeito de contar.
- A tela permitiu: Cada um marcar sem ver a resposta do outro e depois olhar as duas juntas.
- Onde isso ajuda: Quando alguma coisa chatear ele, pra conseguir dizer “tô muito bravo”.
- Se ele quiser continuar: Entra outra situação, do dia a dia de quem tem a idade dele. Botão “Outra situação”.
- Ele mexe: Ele fala uma situação em voz alta, e vocês dois marcam.

### C6. “Agora ele mexe no jogo”

Não tem print. Use o mesmo visual do jogo. Depois de “Passar pra ele mudar”, a criança monta a partida só tocando nos desenhos, sem escrever nada,
com duas ou três escolhas simples (as do texto “Ele mexe”). Só deixe montar partida que dá para resolver. No fim, “Pronto!” leva à tela de passagem
(“Agora é a vez de Mariana.”), e o adulto joga. Em `historia`, quem inventa fala em voz alta e escolhe os desenhos; ninguém grava.

### C7. Os jogos guardados

Telas `JogoCasa` e `JogoCasaC`. O jogo é guardado quando a pessoa toca em “Passar pro meu filho” ou “Jogar com ele”, não a cada resposta.

- Em cima, “Os jogos que vocês já têm”, do filho escolhido, do mais recente para o mais antigo. Mostra quatro e “Ver todos”.
- “Jogar” abre direto. “Mudar” traz as três respostas para as perguntas, e a próxima partida atualiza aquele jogo.
- O que o filho montou entra como um jogo a mais, com “O Theo mexeu neste” no lugar da habilidade.
- “Tirar”, discreto, ao lado de “Mudar”, com “Desfazer” por alguns segundos.
- Jogo guardado precisa abrir igual mesmo se o motor mudar depois. Guarde a versão da definição.
- Não guarde acerto, tempo nem resposta da criança.

### C8. Quando alguma coisa falha

Sem internet para guardar, o jogo continua e a tela diz “Não deu pra guardar agora. O jogo continua aqui.”, com “Tentar de novo”. Se o motor não abrir,
“O jogo não abriu.” e “Tentar de novo”. Aparelho sem voz: o botão de ouvir não aparece, e tudo continua legível.

## 8. Ordem do trabalho

Faça nesta ordem, com um commit por passo que se sustenta sozinho. Cada fase só termina quando o que está escrito nela funciona.

1. **Base.** Lista de informações, registro, verificador, tabelas, rotas, exclusão de dados. *Pronto quando:* os testes provam dono da conta, dois
   filhos, mapa antigo lido como `assunto` e exclusão.
2. **Admin.** A aba, o campo da atividade, o tipo novo, o arquivo da aula, o aviso em “Revisar e publicar”. *Pronto quando:* um curso de teste liga,
   ordena, salva, exporta, importa e mostra os dois verificadores.
3. **Página do curso.** *Pronto quando:* fica igual ao print com uma e com quatro ferramentas (as outras três só no teste), e um curso sem ferramenta
   fica igual ao de hoje.
4. **Motor.** O visual novo, as cinco peças, os ajustes e o quadro isolado. *Pronto quando:* os projetos antigos passam iguais.
5. **Os 18 jogos**, com os oito degraus e as idades, usando os seis conjuntos já desenhados.
6. **Os 85 conjuntos**, os 12 cenários, as histórias e a página de revisão.
7. **A ferramenta**, da primeira tela aos jogos guardados.
8. **Os blocos no Estúdio** e os exemplos.
9. **Conferência final**, documentação e staging. Só aqui a ferramenta entra na lista do admin.

Se achar algo que contradiz este pedido, siga o que está escrito aqui e anote. Só pare para perguntar se a escolha mudar o que a pessoa vê ou puder
apagar dado de alguém.

## 9. Testes

Sem `.env` e com teste novo na parte certa do CI (`scripts/ci/ci-paralelo-passos.json`).

- **Core:** o verificador (tudo, falta uma, faltam duas, ordem das aulas, par incompleto), as validações e a versão “ele” e “ela” de todos os textos.
- **Members:** dono, filho trocado, curso sem acesso, perfil infantil recusado, exclusão da conta e do filho. SQL real em `tests/db`.
- **Admin:** ligar, ordenar, salvar, só leitura, avisos, manifesto que vai e volta, manifesto antigo.
- **Motor:** cada um dos 18 jogos, do começo ao fim, nos oito degraus (nas três respostas e nas cinco idades, em “Lidar com o que sente”). Um jogador
  automático resolve todas, para provar que nenhuma é impossível. Projetos antigos iguais.
- **Conjuntos:** 85 completos, sem desenho repetido onde não pode, textos no limite e sem palavra proibida.
- **Navegador, no GitHub:** Chromium, Firefox e WebKit, em 1440, 1024, 390 e 320 px. A pessoa que já fez a aula 1, a que nunca abriu o curso, dois
  filhos, menina, 4 anos, 15 anos, jogo de dois, “Sair” no meio, “Agora ele mexe”, sem internet, teclado e movimento reduzido.
- **Comparação com os prints:** fotografe as suas telas nas mesmas larguras e compare uma a uma. Corrija espaçamento, letra e cor até bater.
- **Desempenho:** a página do curso antes e depois, e o tempo do toque em “Passar pro meu filho” até o jogo responder.

## 10. Entrega

- Atualize o `CLAUDE.md` de cada pacote mexido, o `FERRAMENTAS.md` do curso (o que já existe de verdade) e o README da proposta. Explique em
  poucas linhas como se acrescenta uma ferramenta, uma informação e uma atividade pronta.
- Integre na `staging` pelo fluxo do repositório e espere os testes ficarem verdes.
- Depois de integrar, apague a sua branch `qa/criar-um-jogo` e o seu worktree.
- **Não ligue a ferramenta no curso de verdade, não publique curso ou aula e não mexa na produção.** Para testar na staging, use um curso de teste.
- No fim, conte em português, sem termo técnico: o que ficou pronto, como ver cada parte no admin e na Família, onde está a página de revisão das
  histórias, o que foi testado com o resultado real e o que ficou de fora, se ficou.

## 11. Complemento do pedido "Criar um jogo"

### 1. JOGO JÁ CRIADO NÃO MUDA

Quando a pessoa muda uma resposta na aula (assunto, habilidade, idade), os jogos que ela
já criou continuam como estavam. A resposta nova só vale para os próximos jogos.
Exemplo: ela criou um jogo de aviões e depois marcou Dinossauros e Futebol no mapa.
O jogo de aviões continua em "Os jogos que vocês já têm". Na pergunta 1 aparecem
Dinossauros e Futebol, e Aviões fica em "Outro assunto".

### 2. CORRIGIR O NOME É DIFERENTE DE ACRESCENTAR OUTRO FILHO

Quando já existe um filho, ele aparece pronto ("Theo, 8 anos"), com duas opções:
- "Mudar": corrige nome, menino ou menina e idade do mesmo filho. As respostas e os jogos
  continuam com ele.
- "Acrescentar outro filho": cria um registro novo, com respostas e jogos separados.

Nunca mostre só o campo do nome aberto para escrever por cima, porque os jogos do Theo
poderiam virar da Lara. Use isso no botão do filho agora, e deixe pronto para as
atividades usarem quando forem refeitas.

### 3. O MAPA DE HOJE E A FERRAMENTA

O mapa atual da aula 1 ainda não abre preenchido com o que a pessoa escolheu na
ferramenta. Enquanto ele não for refeito:
- se o mapa tiver assunto marcado, vale o mapa, mesmo que ela tenha escolhido outro
  assunto na ferramenta antes;
- se o mapa estiver vazio, vale a primeira escolha feita na ferramenta;
- o mapa atual não diz de qual filho é. Use os assuntos dele para o primeiro filho
  cadastrado. Para os outros, vale o que for escolhido na ferramenta.

### 4. CONVITE PARA A AULA NA PERGUNTA 2

Embaixo de "O que vale a pena ele exercitar?", mostre este convite para quem ainda não
respondeu a atividade que recolhe essa informação:
"Na dúvida sobre qual escolher? A aula 2 te ajuda a descobrir."
"A aula 2" é um link para a aula. O número e o link vêm do curso, nunca fixos no código.
O convite não trava nada: a pessoa escolhe e continua normalmente. Quando ela já respondeu
na aula, o convite some e entra "Você marcou na aula 2".
Se nenhuma atividade do curso recolhe essa informação, o convite não aparece. Hoje é o
caso deste curso, então teste com um curso de teste.

Faça um teste para cada uma das quatro regras.
