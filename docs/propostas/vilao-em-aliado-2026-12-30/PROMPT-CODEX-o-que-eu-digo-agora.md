# Pedido: programar a ferramenta "O que eu digo agora?"

Você vai programar uma ferramenta inteira do curso "Transformando o vilão em aliado", na plataforma Família. Leia este arquivo todo antes de começar.
Os prints estão em `C:\Users\tocha\Downloads\O que eu digo agora - prints para o Codex`.

Três avisos antes de tudo:

1. **A maioria das pessoas vai usar pelo celular, com pressa, com o filho do lado.** Comece cada tela pelo celular. Tablet e computador também são requisito.
2. **Outras duas sessões do Codex estão trabalhando agora:** uma no Plano Telas Aliadas, outra nas dez atividades. A parte 6 diz o que é delas.
3. **Mostre as telas antes de integrar.** Na parte 12 há uma parada para aprovação visual.

## 1. Para que serve

O foco do curso é um só: a pessoa passa a enxergar a tela como uma ferramenta e sabe usar essa ferramenta no desenvolvimento do filho. Não é um curso sobre
tempo de tela. Nada aqui pergunta, mede ou aconselha sobre horário, limite ou hora de desligar.

Esta ferramenta serve para a hora em que alguma coisa acontece e a pessoa não sabe o que falar: o filho travou, ficou bravo ou pediu "faz pra mim". Ela toca
no que ele tá fazendo, toca no que aconteceu e lê uma frase pronta. **Dois toques até a frase.** Se levar mais de dez segundos, algo está errado.

É ferramenta, e não atividade. Fica na página do curso e nunca é bloco de aula. É um bônus: abre quando a pessoa conclui a aula escolhida no admin (neste
curso, a aula 3) e não fecha mais.

## 2. O que entra

| Entra agora | Não entra |
|---|---|
| A ferramenta na lista, com a liberação pela aula | Guardar histórico, favoritos ou estatística |
| As 26 situações, com 156 frases prontas | Inteligência artificial, para criar ou adaptar frase |
| Os 26 desenhos, com menino e com menina | Uma situação sobre desligar a tela. Ela ficou de fora de propósito |
| A tela "Aconteceu algo estranho", que ainda não existe no aplicativo | Gravar vídeo, publicar curso ou mexer em aula já publicada |

## 3. Onde ler o desenho

Você não tem acesso ao canvas e não precisa dele. Tudo está no repositório, na `staging`.

| Arquivo | O que tem |
|---|---|
| `docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/situacoes.txt` | **A fonte dos textos**: situações, frases e a explicação de cada habilidade |
| `docs/propostas/vilao-em-aliado-2026-12-30/gen/t12-dizer.mjs` | As telas da ferramenta, com medidas, cores e uma nota explicando cada uma |
| `gen/situacoes.mjs` (mesma pasta) | Como ler o arquivo de textos (`leSituacoes`) e como trocar "ele" por "ela" (`pronome`) |
| `gen/arte-situacoes.mjs` | Os 26 desenhos. `situacao(id, largura, filha)` devolve o SVG |
| `gen/t4-em-casa.mjs` | A página do curso, o cadeado, a comemoração e "Aconteceu algo estranho" (`protege`) |
| `FERRAMENTAS.md`, ao lado de `situacoes.txt` | "Como funciona 'O que eu digo agora?'" e "Para quem programa" |

O código em `gen/` é maquete. Copie textos, medidas e desenhos, e **não importe dele em produção**.

| Print | O que mostra |
|---|---|
| 01 a 04 | Celular: quando abre, o que aconteceu, a frase, a frase com aviso de cuidado (filha de 13 anos) |
| 05 e 06 | Tablet em pé: quando abre e a frase |
| 07 e 08 | Computador: quando abre e a frase |
| 09 a 12 | Celular pequeno, de 320 e 360 px |
| 13 | Tablet deitado, de 1024 px |
| 14, 15 e 16 | "Aconteceu algo estranho" no celular, no tablet e no computador |
| 17 e 18 | A página do curso, com a ferramenta aberta ou com cadeado |
| 19 e 20 | A comemoração de fim de aula com a ferramenta liberada. Os prints mostram outras ferramentas; a tela é a mesma |
| 21 e 22 | "Ainda não abriu". Vale o mesmo |
| 23 | As ferramentas no admin |
| 24 | Os 26 desenhos, com menino e com menina |

**Quando o print e a plataforma discordarem:** o print manda na organização da tela e nos textos. A plataforma manda no comportamento das peças que já existem.

## 4. Regras do projeto

Leia o `CLAUDE.md` da raiz e o de cada pacote antes de editar nele.

**Trabalho e Git**

- Trabalhe num worktree seu, a partir da `origin/staging` atual, na branch `qa/o-que-eu-digo-agora`. A pasta principal e os outros worktrees têm trabalho de
  outras pessoas: não toque, não apague e não commite nada que não seja seu.
- `git add` só com os caminhos que você mudou. Nunca `push --force`.
- **Nada pesado neste computador.** Aqui, só Biome nos arquivos mexidos e teste pequeno. Tipos, suítes, navegadores e builds rodam no GitHub. Se o CI focado
  recusar pela quantidade de pacotes, rode o completo: `gh workflow run ci.yml --ref qa/o-que-eu-digo-agora`.
- Não use `bun x tsc`. Arquivo gerado sai com o Bun 1.3.11 e com fim de linha LF.
- Cada push na `staging` pode ir para produção por outra frente. Só integre a ferramenta inteira e funcionando.

**Texto**

- **Use as frases exatamente como estão em `situacoes.txt`.** Elas foram aprovadas uma a uma. Se achar um problema, avise em vez de mudar.
- A tela conversa com quem tem filho: "tá", "pra", "a gente". Nunca use travessão, nunca escreva "pais" na tela e não diga "aluno". No admin, o texto é neutro e usa "para".
- Os cinco usos da tela têm o mesmo peso e aparecem sempre juntos.
- Palavra nunca quebra no meio.

**Visual e acesso**

- Nunito, cartões claros, botão principal azul, ícones de contorno, sem emoji. Use as peças e as variáveis que a Família já tem.
- Letra de 15 px ou mais. Peso normal no texto corrido; negrito só em título, opção e na frase.
- A opção tocada muda a borda, o fundo e ganha o sinal de feito. **Ela não muda o peso da letra**, para o texto não pular de linha na hora do toque.
- Tudo com teclado, foco visível, nome para leitor de tela e movimento reduzido respeitado. Cor nunca é o único sinal de escolhido.

**Privacidade**

- **A situação escolhida não sai do aparelho.** Ela não vai para endereço, log, métrica nem banco. Saber que alguém abriu "Quer mandar uma foto" é informação delicada.

## 5. Celular, tablet e computador

**Isto é requisito de entrega, e não acabamento.**

| Tamanho | Como fica |
|---|---|
| Celular, de 320 a 599 px | Uma pergunta de cada vez. Prints 01 a 04 e 09 a 12 |
| Tablet em pé, de 600 a 1023 px | Os cinco usos em cima. Embaixo, as situações de um lado e a frase do outro. Prints 05 e 06 |
| Tablet deitado e computador | O mesmo arranjo, com mais espaço. Prints 07, 08 e 13 |

1. Quem decide é o espaço da ferramenta, e não o da janela. Use `@container`.
2. **Em 360 × 640, sem rolar:** na primeira tela aparecem os cinco usos ou, pelo menos, os três primeiros inteiros; na tela da resposta aparece **a frase inteira**.
3. Nada passa da largura da tela, a partir de 320 px, e nada rola de lado.
4. Botão e opção têm 44 px ou mais nos dois sentidos.
5. Em 320 px, os usos ficam em duas colunas, com "Criando" na linha inteira, e o desenho sai do alto da resposta (prints 09 e 10).
6. Com a letra do aparelho em 200%, a tela continua usável. Não fixe altura em caixa com texto.
7. Celular deitado (640 × 360) também funciona.

**Prova:** cada tela e cada estado são abertos em 320, 360, 390, 768, 1024 e 1440 px, no Chromium e no WebKit, no GitHub. A prova falha com rolagem de lado, texto
cortado, palavra partida, alvo menor que 44 px ou frase abaixo da primeira tela em 360 × 640. Siga `packages/familia/tests/criar-jogo-browser.mjs`, use
`packages/familia/tests/fixtures/larguras.mjs` e acrescente a prova ao fluxo `.github/workflows/familia-larguras.yml`. Guarde as fotos.

## 6. As outras sessões

| Sessão | Branch | O que é dela |
|---|---|---|
| Plano Telas Aliadas | `qa/plano-telas-aliadas` | `course-tools/plan/**`, os comandos e o banco do plano |
| Dez atividades | `qa/dez-atividades` | `lesson-activities/**`, `platform-activity.tsx`, `readyActivities` |

- Você pode começar já. As telas, os textos e os desenhos não dependem de ninguém.
- As três mexem em `core/src/course-tools/index.ts`, na comemoração de fim de aula e em `familia-larguras.yml`. Faça mudanças pequenas ali, junte a `origin/staging`
  antes de integrar e preserve o que as outras puseram.
- A sessão do plano já mudou `locked-game.tsx` para receber qualquer ferramenta. Se ela ainda não estiver na `staging` quando você chegar a esse ponto, faça a mesma
  mudança, com a mesma assinatura (`tool = gameTool`), para as duas juntarem sem briga.
- A sessão das atividades tirou `suggestions()` da página de "Criar um jogo" e pôs em `server/course-child-suggestions.ts`. Mesma orientação: use o arquivo dela se já
  existir na `staging`; senão, crie com o mesmo nome e o mesmo conteúdo.
- Se encontrar conflito que mude o comportamento do que é delas, pare e avise.

## 7. Parte A: entrar na lista

Em `packages/core/src/course-tools/index.ts`:

| Campo | Valor |
|---|---|
| `id` | `dizer` |
| `slug` | `o-que-eu-digo-agora` |
| `title` | O que eu digo agora? |
| `description` | Uma frase pra hora em que você não sabe o que falar. |
| `art` | `fala` |
| `duration` | 1 minuto |
| `audience` | Feita para cursos de quem tem filho |
| `requires` | `nome`, `idade`, `assunto` |

- Ela vem **primeiro** em `tools`, antes de "Criar um jogo" e do plano.
- O desenho `fala` não existe em `ToolArt` (`packages/ui/src/course-tools.tsx`). Acrescente os dois balões do print 08.
- Os textos de "Ainda não abriu" usam "Ele abre quando". Para esta ferramenta, use "Ela abre quando você concluir a aula N".
- Com ela na lista, o admin, o verificador, o cadeado e a comemoração devem funcionar sem peça nova. Confira os quatro com uma, duas e três ferramentas ligadas.
- Nenhum curso que já existe ganha a ferramenta sozinho. Ela só aparece quando alguém liga no admin.
- O teste `packages/familia/tests/fixtures/criar-jogo.tsx` ainda usa "Ideia pra agora" e "O que isso exercita?", que não existem mais. Troque pelos nomes atuais.
  São três ferramentas, e não quatro.

## 8. Parte B: os textos e os desenhos

Faça um gerador que lê `situacoes.txt` e grava um arquivo de dados, com `--check` no CI, e outro para os desenhos.

- Use as mesmas conferências de `leSituacoes`: nada faltando, nenhum identificador repetido, nenhuma frase repetida.
- O texto tem marcas: `~ele` e `~ela` não são o filho e não trocam; `{o/a}` escolhe pelo filho; `{assunto}` é o interesse dele. Nenhuma marca pode sobrar na tela.
- No arquivo, o uso se chama "Comunicar". Na tela, "Conversando".
- As idades são três: até 7 anos usa a linha `7`, de 8 a 11 usa a `8`, de 12 em diante usa a `12`.
- Em cada linha de idade, a primeira frase é a de "Dá pra sentar" e a segunda é a de "Só um minutinho". `depois` segue a mesma ordem.
- `{assunto}` é o primeiro assunto do filho, com letra minúscula no meio da frase ("aviões", "futebol"). Nome próprio continua com maiúscula: confira os 85 assuntos. Só "Não sabe por onde começar" usa. Sem assunto,
  entra "uma coisa que você adora": "Vamos começar com uma coisa que você adora? O que a gente põe primeiro?" e "E se tivesse uma coisa que você adora na sua ideia? O que ia acontecer?".
- Os textos só vão para o navegador depois que o servidor confere que a ferramenta está aberta. Não os ponha em `public/`.
- Os desenhos saem como arquivos SVG, com menino e com menina. A tela carrega só os do uso escolhido.

## 9. Parte C: as telas

**O cabeçalho** usa `ToolPath` e `ToolHeader`, de `course-tools/tool-header.tsx`, como as outras ferramentas. "Pra quê: Ajudar seu filho na hora, sem dar a resposta pronta."
O botão do filho é o mesmo de "Criar um jogo", com `useProfiles`. Trocar de filho troca na hora a frase, a idade e "ele" por "ela", sem perder a situação escolhida.

**Sem filho cadastrado**, aparece primeiro o formulário curto que já existe (`ChildForm`): primeiro nome, menino ou menina e idade. Depois, a ferramenta. **Falta de assunto não trava
nada** e não gera pergunta.

**1. O que ele tá fazendo?** "O que o Theo tá fazendo na tela?" Assistindo, Jogando, Conversando, Pesquisando e Criando. Nada vem marcado.

**2. O que aconteceu?** As situações daquele uso, com desenho e nome, na ordem do arquivo. No celular, a pergunta de cima encolhe para uma faixa com "Trocar".

- No tablet e no computador, tocar num uso mostra as situações e, do lado, a frase só aparece depois de escolher uma. Até lá, a lista usa a largura toda, em duas colunas.
- No fim da lista: "Aconteceu outra coisa? **Conte pra nossa equipe**". O link leva para "Travou em algum ponto?", na página do curso, com o campo já em foco.

**3. A frase.** De cima para baixo:

| Parte | O que tem |
|---|---|
| O alto | O desenho, o uso e o nome da situação. No celular, "Trocar" volta para a lista |
| Fale do seu jeito | A frase, grande. Depois, "Depois" e o botão "Ouvir" |
| O tempo | "Só um minutinho" ou "Dá pra sentar". **Abre em "Só um minutinho".** Trocar muda a frase e o "Depois" |
| Se não funcionar | A condição e a outra frase |
| O aviso | Só nas três situações com `cuidado`. Se o texto fala em "Aconteceu algo estranho", vem com o botão |
| A aula | "Rever isso na aula 5" ou "A aula 5 vai mostrar mais sobre isso" |
| O quadro | "A tela permite", "Ele exercita" (o nome da habilidade em negrito e a explicação) e "Onde isso ajuda" |

- No celular, a troca de tempo fica depois de "Ouvir", para a frase subir. No tablet e no computador, fica no alto.
- A escolha de tempo vale enquanto a ferramenta está aberta. Na próxima vez, volta para "Só um minutinho".
- "Ouvir" usa `useSceneVoice`, que "Criar um jogo" já usa. Aqui ele lê **só a frase e o "Depois"**, e não a página inteira com os botões.
  O "Ouvir" do cabeçalho lê a pergunta da vez e as opções, pelo nome delas. No celular, ele só aparece na primeira pergunta. Trocar de situação, de tempo ou de filho para a leitura. Sem voz no aparelho, o botão não aparece.
- "Ver outra situação", no fim da tela do celular, volta para a lista do mesmo uso.
- **O botão de voltar do aparelho** volta um passo, da frase para a lista e da lista para os usos, e só depois sai. Guarde o passo no histórico do navegador, sem pôr a situação no endereço.
- Trocar de passo leva o foco para o título novo e mostra o começo da tela.
- "Começar de novo", no tablet e no computador, volta à primeira pergunta. Não apaga filho nem assunto. No celular, quem faz isso é "Trocar".

**A linha da aula.** A ferramenta serve para qualquer curso, então não escreva número de aula no código. Procure no curso a aula que tem a atividade pronta daquele uso:
"Assiste comigo?" (Assistindo), "Uma rodada do seu lado" (Jogando), "Quem tá do outro lado?" (Conversando), "Dá pra concluir isso?" (Pesquisando) e "Ateliê de ideias" (Criando).

- Aula já concluída: "Rever isso na aula 5", com link.
- Aula ainda não concluída: "A aula 5 vai mostrar mais sobre isso", sem link.
- Curso sem essa atividade: a linha não aparece. Hoje é assim em todos, até a outra sessão terminar. Teste com um curso montado no teste.

**Carregando, erro e sem internet.** O lugar já tem o tamanho aproximado, para a página não pular. Se os filhos não carregarem: "Não deu pra abrir agora." com "Tentar de novo". Depois de
aberta, a ferramenta continua funcionando sem internet, porque os textos já vieram.

**Modo de conferência.** No "Ver como o aluno vê" do admin, tudo funciona na memória e nada é guardado.

## 10. Parte D: "Aconteceu algo estranho" (prints 14, 15 e 16)

É uma página de segurança do curso, e não uma ferramenta. Não entra na lista `tools`, não tem cadeado e não aparece na comemoração.

- Endereço: `/cursos/<curso>/aconteceu-algo-estranho`. Abre para quem tem acesso ao curso, desde o primeiro dia.
- Existe nos cursos em que "O que eu digo agora?" está ligada, mesmo antes de a ferramenta abrir. Nesses cursos, a página do curso mostra um cartão pequeno na coluna do lado, embaixo de
  "Travou em algum ponto?", como no print 17: "Aconteceu algo estranho" e "O que fazer se alguém pediu foto, contato ou segredo". O cartão inteiro é o link. No celular ele vem depois das aulas.
- Os textos estão no print e em `protege`. Use exatamente aqueles.
- "Ligue 190" e "Disque 100" são links de telefone (`tel:`). No computador, mostre o número escrito, sem depender do link. "Procure a Polícia Civil" é texto, e não botão.
- "Voltar", vindo da ferramenta, volta para a mesma frase.
- Ela funciona com "ela" quando o filho escolhido é menina. Sem filho, usa "ele".

## 11. Testes

**Pequenos, neste computador:**

- As 26 situações, nas três idades, nos dois tempos, com "ele" e com "ela", com assunto e sem assunto: nenhum texto vazio e nenhuma marca sobrando.
- As duas situações que levam para "Aconteceu algo estranho", e a terceira que só avisa.
- Trocar de filho no meio. Dois e três filhos. Nenhum filho.
- O servidor não manda os textos quando a ferramenta está fechada, quando o curso não a tem ou quando a pessoa não tem acesso.
- A linha da aula nos três casos.
- A situação escolhida não aparece no endereço nem em nenhuma chamada ao servidor.

**No GitHub:** tipos, suítes e a prova de navegador da parte 5, com o caminho inteiro: usos, situação, frase, trocar o tempo, trocar de filho, aviso de cuidado, "Aconteceu algo estranho", voltar pelo
botão do aparelho e escolher outra.

**Desempenho:** a ferramenta fica pronta para o toque em até 2,5 s num celular comum com 4G, e cada toque responde na hora. Meça na staging e conte o resultado. A página do curso não pode ficar mais
lenta do que antes.

## 12. Ordem do trabalho

1. Ler tudo, criar o worktree e mandar um resumo curto do que entendeu, com qualquer dúvida que impeça de começar.
2. Os geradores de texto e de desenho, com testes.
3. As telas: celular primeiro, depois tablet e computador.
4. "Aconteceu algo estranho".
5. **Parada.** Mande as fotos reais em 360, 768 e 1440 px, do lado dos prints, dentro da página de verdade, com o menu e o cabeçalho. Inclua: a primeira tela sem rolar em 360 × 640; uma frase de raiva;
   uma com aviso de cuidado, com filha; sem filho cadastrado; "Aconteceu algo estranho". Espere a aprovação.
6. Entrar na lista `tools`, com o cadeado, a comemoração e o admin.
7. A prova nos seis tamanhos e um curso de teste na staging.

Se alguma parte mudar mais coisa do que está aqui, avise antes.

## 13. Entrega

- Atualize o `CLAUDE.md` de cada pacote mexido, a seção "Para quem programa" do `FERRAMENTAS.md` (ele sai de `gen/documento.mjs`) e o README da proposta.
- Integre na `staging` pelo fluxo do repositório e espere os testes ficarem verdes. Depois apague a sua branch e o seu worktree.
- **Não ligue a ferramenta no curso de verdade, não publique curso ou aula e não mexa na produção.** Para testar na staging, use um curso de teste.
- No fim, conte em português, sem termo técnico: o que ficou pronto, como ver no celular e no computador, o que foi testado com o resultado real e o que ficou de fora, se ficou.
- Mande as fotos finais de cada tela em 360, 768 e 1440 px.
