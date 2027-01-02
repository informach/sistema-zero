# Pedido: programar e desenhar as três ferramentas do curso "Frustrações e crises"

Você vai programar três ferramentas da plataforma Família e fazer os desenhos delas: **Diário das crises**, **Agora e depois** e **Na hora da crise**.
Leia este arquivo todo antes de começar. Os prints estão em `C:\Users\tocha\Downloads\Frustrações e crises - prints para o Codex`.

Três avisos antes de tudo:

1. **A maioria das pessoas vai usar pelo celular, com o filho do lado, e às vezes no meio de uma crise.** Comece cada tela pelo celular. Tablet e computador também são requisito.
2. **O desenho é metade da ferramenta.** A criança olha e precisa entender sem ler. Desenho que deixa dúvida não serve.
3. **São três paradas para aprovação.** A primeira é logo no começo, com 12 desenhos. Não gere os outros antes do "pode seguir". A parte 14 tem a ordem.

## 1. Para que serve

O curso ensina a família a entender o filho autista, perceber o que vem antes da crise, prevenir, saber agir na hora e aprender com o que aconteceu. Ele não promete que as crises acabam.

| Ferramenta | Abre em | O que a família consegue com ela |
|---|---|---|
| **Diário das crises** | aula 2 | Anotar em um minuto, só tocando. Ver o que se repete. Testar um ajuste por duas semanas |
| **Agora e depois** | aula 3 | Mostrar pra criança o que ela tá fazendo, quanto falta e o que vem depois. Treinar uma espera pequena |
| **Na hora da crise** | aula 6 | Montar um combinado na calma. Na hora, seguir um passo por tela |

Ferramenta fica na página do curso e nunca é bloco de aula. É um bônus: abre quando a pessoa conclui a aula escolhida no admin e não fecha mais.

**As três conversam.** O diário manda pro "Agora e depois" e pro "Na hora da crise", e recebe dos dois. A parte 8 diz como.

## 2. O que entra

| Entra agora | Não entra |
|---|---|
| As três ferramentas, com a liberação pela aula | As quatro atividades das aulas 2, 4, 5 e 6. Elas terão outro pedido |
| Todos os desenhos das três | Inteligência artificial dentro da ferramenta, para criar frase ou interpretar o diário |
| Foto de casa, lembrete por e-mail, resumo em PDF e página para quem cuida | Publicar curso, mexer em aula publicada ou ligar as ferramentas no curso de verdade |
| O lugar onde as atividades vão guardar respostas depois (parte 8) | Aplicativo de celular |

**As ferramentas precisam funcionar inteiras sem as atividades.** Os dados delas são uma ajuda a mais, quando existirem.

## 3. Onde ler o desenho

Você não tem acesso ao canvas e não precisa dele. Está tudo no repositório, na `staging`, em `docs/propostas/frustracoes-e-crises-2027-01-02/`.

| Arquivo | O que tem |
|---|---|
| `ferramentas/figuras.txt` | **Os textos das 62 figuras**: nome no dia, frases, pontos de parada e coisas boas |
| `ferramentas/textos.mjs` | **As outras frases** e como cada uma é montada |
| `ferramentas/desenhos.txt` | **As 58 cenas** do Diário e do Na hora da crise, descritas uma a uma |
| `ferramentas/conferir.mjs` | Monta todas as combinações e aponta defeito. `--ver` lista as 9.626 frases |
| `ferramentas/guias.mjs` | Exporta as 62 cenas do Agora e depois, com as 12 pessoas, para você usar de guia |
| `gen/t3-diario.mjs`, `gen/t4-agora.mjs`, `gen/t5-hora.mjs` | As telas, com medidas, cores, todos os textos fixos e uma nota explicando cada uma |
| `gen/figuras.mjs` | Os nove momentos, o nome das 62 figuras e as telas da criança |
| `falas/` | O que a Vivi ensina em cada aula. Leia as aulas 2, 3, 4, 6 e 7 para entender o porquê |

O código em `gen/` é maquete. Copie textos, medidas e cores, e **não importe dele em produção**.

| Pasta de prints | O que tem |
|---|---|
| `1-agora-e-depois`, `2-diario-das-crises`, `3-na-hora-da-crise` | As telas na ordem de uso. O nome do arquivo diz a largura |
| `4-pagina-do-curso` | As três ferramentas na página do curso |
| `5-desenhos-guia` | As 62 cenas com as 12 pessoas, e quatro folhas com todas juntas |

**Quando o print e a plataforma discordarem:** o print manda na organização da tela e nos textos. A plataforma manda no comportamento das peças que já existem.
**Quando o print e `textos.mjs` discordarem na frase automática:** `textos.mjs` manda.

Nos prints, os desenhos do Diário e do Na hora da crise são ícones provisórios. **Eles dão lugar às cenas da parte 7.**

## 4. Regras do projeto

Leia o `CLAUDE.md` da raiz e o de cada pacote antes de editar nele.

**Trabalho e Git**

- Trabalhe num worktree seu, a partir da `origin/staging` atual, na branch `qa/frustracoes-ferramentas`. A pasta principal e os outros worktrees têm trabalho de outras pessoas: não toque, não apague e não commite nada que não seja seu.
- `git add` só com os caminhos que você mudou. Nunca `push --force`.
- **Nada pesado neste computador.** Aqui, só Biome nos arquivos mexidos e teste pequeno. Tipos, suítes, navegadores e builds rodam no GitHub. Se o CI focado recusar pela quantidade de pacotes, rode o completo: `gh workflow run ci.yml --ref qa/frustracoes-ferramentas`.
- Não use `bun x tsc`. Arquivo gerado sai com o Bun 1.3.11 e com fim de linha LF.
- Cada push na `staging` pode ir para produção por outra frente. Só integre o que estiver inteiro e funcionando.

**Texto**

- **Use as frases como estão.** Elas foram aprovadas. Se achar um problema, avise em vez de mudar.
- A tela conversa com quem tem filho: "tá", "pra", "a gente". Nunca use travessão, nunca escreva "pais" na tela e não diga "aluno". Erro nunca culpa a pessoa.
- `{masculino/feminino}` escolhe pelo filho. Os textos fixos das telas também trocam ("ele" e "ela", "do Theo" e "da Nina"). Nenhuma marca pode sobrar.
- Palavra nunca quebra no meio.

**Visual e acesso**

- Nunito, cartões claros, botão principal azul, ícones de contorno, sem emoji. Use as peças e as variáveis que a Família já tem.
- Letra de 15 px ou mais. Nos passos da crise e na tela da criança, siga o tamanho do print.
- A opção tocada muda a borda, o fundo e ganha o sinal de feito. Ela não muda o peso da letra, para o texto não pular de linha.
- Tudo com teclado, foco visível, nome para leitor de tela e movimento reduzido respeitado. Cor nunca é o único sinal.

**Cuidados que não mudam**

- Nenhuma tela diz qual é a causa da crise, promete que ela acaba ou diz que foi o ajuste que funcionou.
- Nenhum texto ou desenho manda segurar, prender ou abraçar à força. Nenhum manda treinar durante uma crise.

## 5. Celular, tablet e computador

**Isto é requisito de entrega, e não acabamento.**

| Tamanho | Como fica |
|---|---|
| Celular, de 320 a 599 px | Uma coisa de cada vez, em uma coluna |
| Tablet em pé, de 600 a 1023 px | O mesmo caminho, com as opções em mais colunas |
| Tablet deitado e computador | Duas colunas onde o print mostra. O combinado aparece com as seis perguntas juntas |

1. Quem decide é o espaço da ferramenta, e não o da janela. Use `@container`.
2. **Em 360 × 640, sem rolar:** no Agora e depois, as duas figuras, o tempo e "Mostrar pro Theo"; na tela da criança, tudo; no Na hora da crise, as três entradas e cada passo inteiro, com o botão.
3. Nada passa da largura da tela a partir de 320 px, e nada rola de lado.
4. Botão e opção têm 44 px ou mais nos dois sentidos. Nos passos da crise, o botão principal tem 56 px.
5. Com a letra do aparelho em 200%, continua usável. Não fixe altura em caixa com texto.
6. Celular deitado (640 × 360) também funciona, inclusive na tela da criança.
7. Na tela da criança, o desenho cresce até o limite da altura e nunca empurra o botão para fora nem fica embaixo dele.

**Prova:** cada tela e cada estado são abertos em 320, 360, 390, 768, 1024 e 1440 px, no Chromium e no WebKit, no GitHub. A prova falha com rolagem de lado, texto cortado, palavra partida, alvo menor que 44 px ou com o item 2 descumprido.
Siga `packages/familia/tests/criar-jogo-browser.mjs`, use `packages/familia/tests/fixtures/larguras.mjs` e acrescente ao fluxo `.github/workflows/familia-larguras.yml`. Guarde as fotos.

## 6. Parte A: entrar na lista

Em `packages/core/src/course-tools/index.ts`, depois das três que já existem:

| Campo | Diário | Agora e depois | Na hora |
|---|---|---|---|
| `id` | `diario` | `agora` | `hora` |
| `slug` | `diario-das-crises` | `agora-e-depois` | `na-hora-da-crise` |
| `art` | `diario` | `agoradepois` | `hora` |
| `requires` | `nome`, `idade` | `nome`, `idade` | `nome`, `idade` |

- Título, descrição, duração e "pra quê" estão no começo de cada arquivo `gen/t3`, `t4`, `t5` e em `gen/comum.mjs`.
- `ToolArt` (`packages/ui/src/course-tools.tsx`) ganha os três desenhos novos.
- "Ainda não abriu": "**Ele** abre quando você concluir a aula N" para o Diário, "**Ela** abre…" para as outras duas. Hoje `locked-game.tsx` decide isso pelo `id`; ponha essa palavra no cadastro da ferramenta.
- O admin, o verificador, o cadeado e a comemoração devem funcionar sem peça nova. Confira com uma, três e seis ferramentas ligadas.
- Nenhum curso ganha ferramenta sozinho, e número de aula nunca vai no código.
- **Cada ferramenta funciona mesmo se as outras não estiverem ligadas ou abertas.** O botão que leva para uma ferramenta que a pessoa não tem não aparece.
- O cabeçalho usa `ToolPath` e `ToolHeader`, e o botão do filho usa `useProfiles`. Sem filho, aparece primeiro o formulário que já existe: primeiro nome, menino ou menina e idade.

## 7. Parte B: os desenhos

### Quem aparece

São 12 pessoas: três meninos (`m1` a `m3`), três meninas (`f1` a `f3`), três rapazes (`t1` a `t3`) e três moças (`u1` a `u3`), com três tons de pele e cabelos diferentes. Dos 12 anos em diante, entram os adolescentes, com corpo de adolescente e cores mais calmas.

A ficha do filho decide as três que aparecem primeiro. "Ver outras opções" mostra as 12. A escolha é uma só por filho e vale nas três ferramentas.

### O que gerar

| Grupo | Cenas | De onde sai a cena |
|---|---|---|
| Agora e depois | 62 × 12 pessoas = 744 | Os guias da pasta `5-desenhos-guia` |
| Diário das crises | 41 | `ferramentas/desenhos.txt` |
| Na hora da crise | 17 | `ferramentas/desenhos.txt` |
| O rosto das 12 pessoas | 12 | Os guias |
| Objetos pequenos das coisas boas | 20 | O nome antes dos dois-pontos no último campo de `figuras.txt` |
| As três ferramentas | 3 | Os ícones do print da página do curso |

O Diário e o Na hora da crise também mostram a pessoa que a família escolheu. Com as 12, são mais 696 desenhos. Na primeira parada, traga o tempo por desenho e diga se dá para fazer todos. A resposta vem na aprovação.

`escolher` é uma mão pequena apontando entre duas opções. `companhia` é a mão da criança na mão de um adulto. `quieto` é a cabana de lençol. Os outros são o próprio objeto.

### Como cada desenho tem que ser

1. **Uma criança fazendo a ação.** Nunca o objeto sozinho, menos nos 20 objetos pequenos.
2. **Uma ideia por desenho.** O que não ajuda a entender sai.
3. **Entende sem ler.** Cubra o nome, reduza para 72 px e pergunte o que é. Se couber dúvida, refaça.
4. **Nada cortado.** Cabeça, mãos e o objeto da ação aparecem inteiros, com folga nas bordas.
5. **A mesma cena para todo mundo.** Muda a pessoa, e continuam iguais o lugar, os objetos, o enquadramento e a cor do fundo. Trocar de pessoa não pode mudar o sentido.
6. **A pessoa é sempre a mesma.** Cabelo, pele, rosto e roupa de `m2` iguais nas 62 cenas. Nas cenas de banho, pijama e escola, muda só a roupa.
7. **Desenho plano em 2D**, contorno escuro, cores limpas e rosto expressivo, no estilo dos guias. Os guias foram aprovados: o seu tem que ficar igual ou melhor, mais bem acabado, e nunca mais confuso. Sem aparência de foto, sem 3D e sem sombra pesada.
8. **Cada figura diferente das parecidas.** Confira lado a lado: lanche, comer, jantar e café; escola, van e mochila; médico, dentista, vacina e sangue; vídeo, videogame, celular e computador; dormir, acordar e pijama.
9. **Nada escrito no desenho.** Sem letra, número, marca ou logotipo. Símbolo de multimídia, seta ou nota musical pode.
10. **Cinco dedos ou a mão simplificada dos guias**, sempre do mesmo jeito. Dois braços, duas pernas, objetos possíveis.

**Com respeito.** No banho, no banheiro, na piscina e na troca de roupa, a criança aparece coberta, pelo enquadramento, pela espuma, pela porta ou pela roupa. Nas cenas de crise, ela não aparece feia, ridícula ou assustadora.
Ninguém segura, empurra ou prende a criança. Machucado não tem sangue. Os adultos variam entre mãe, pai e avó, com o tom de pele da criança. Nas cenas de saúde, a criança não aparece em pânico.

### Os arquivos

- Cena em WebP de 800 × 640, com até 30 KB, e miniatura de 240 × 192, com até 8 KB. Os objetos pequenos têm fundo transparente. Se você fizer em SVG limpo, também serve, com o mesmo limite de peso.
- Total de até 60 MB no repositório, com nomes como `agora/m2/banho.webp`. Os originais grandes, os prompts e as versões recusadas ficam fora: o repositório é público.
- Uma folha de conferência por pessoa, com as cenas lado a lado, e outra por cena, com as 12 pessoas lado a lado.
- Um verificador no CI: todos os arquivos existem, têm o tamanho certo, não repetem e estão dentro do peso.
- A tela carrega só o que mostra, com a miniatura na lista e a cena na tela da criança. A figura seguinte já vem carregada.
- Até os finais ficarem prontos, programe com os guias. **Na entrega não pode sobrar guia, nem estilo misturado.**

**Foto de pessoa de verdade não entra** como referência nem como desenho. Não use imagem de terceiros nem personagem conhecido.

## 8. O que fica guardado

Guarde por conta, curso e filho, em tabelas próprias, como o plano (`adult_course_plans`). Não ponha no `state` de `adult_course_tools`.

| Dado | Regra |
|---|---|
| Quem aparece | Uma escolha por filho, usada pelas três |
| Registros do diário | Data, hora, lugar, as marcas e o texto livre. Dá para editar e apagar |
| Ajuste em teste | A pista, o texto, a data de começo e as respostas de cada dia. Um por vez |
| Montagens do Agora e depois | As três últimas diferentes, e o tamanho atual da espera |
| Fotos de casa | Arquivo privado, com o nome que a pessoa deu |
| Combinado | As seis respostas, contatos e telefones |
| Página para quem cuida | O resumo do código do link, a data e se foi desligada |
| Lembretes | O dia, a hora e o tipo |

- Apagar o filho, a ferramenta ou a conta apaga tudo isso, inclusive fotos, links e lembretes. Siga `plan.repository.ts`, `adult-removal-peer.repository.ts` e `learner-removal-coverage.ts`, e prove com teste.
- Duas abas abertas não apagam o trabalho uma da outra. Use a mesma proteção por revisão do plano.
- As rotas passam pelo gateway, só para conta adulta com acesso ao curso e com a ferramenta aberta. Mantenha o teste que impede o perfil infantil de entrar.
- **Diário, combinado, telefone e foto são informação delicada.** Nada disso vai para endereço, log, métrica, mensagem de erro ou serviço de fora.
- O modo de conferência do admin funciona na memória e não guarda nada.

**Lugar para as atividades.** Deixe pronto, com teste, um jeito de gravar por fora estas respostas. Ninguém grava nelas por enquanto:

| Vem de | Informação | Quem usa |
|---|---|---|
| Aula 2 | A primeira anotação: quando foi, o que veio antes, o que a criança fez e o que veio depois, com os mesmos itens das listas do Diário | Diário das crises |
| Aula 4 | O tamanho da primeira espera: "Quase nada", "Uns segundos" ou "Um minutinho" | Agora e depois |
| Aula 5 | O que a criança pede (ajuda, pausa, "tô nervoso" ou "posso esperar") e como pede (falar uma palavra, entregar uma figura, fazer um gesto ou usar o aparelho) | Na hora da crise |
| Aula 6 | Os sinais de que tá subindo e o que ajuda | Na hora da crise |

A anotação da aula 2 entra no Diário como qualquer outra: dá para abrir, completar e apagar. Ela vem só com essas quatro partes, e o resto fica em branco. Se a pessoa mudar a resposta na atividade, atualize a mesma anotação, sem criar outra, a menos que ela já tenha sido mexida ou apagada no Diário. "Parecia dor" vira "Com dor" na parte do corpo. "Não sei" e "Não sei ainda" deixam o lugar vazio.

A resposta da atividade só preenche o que está vazio, e nunca apaga o que a pessoa já escreveu na ferramenta. A linha "Na atividade da aula 4, você marcou…" só aparece quando a resposta veio de lá, com o número da aula lido do curso. Sem ela, a tela diz "Comece com o que ele já consegue." e abre em 3 segundos.

**Entre as ferramentas:**

- Diário → Na hora: "Marcar lá" põe no combinado uma coisa que ajudou três vezes ou mais. "Lugar quieto" vira "Ir pro quarto", "Dar tempo" e "Falar pouco" não geram convite, e colo nunca muda sozinho a resposta do abraço.
- Diário → Agora e depois: o ajuste de hora de parar, espera e mudança abre a tela certa já montada.
- Agora e depois → Diário: "Anotar que deu certo" grava "Parou na hora combinada", "Esperou" ou "Aceitou a mudança". "Virou uma crise" abre o Na hora da crise.
- Na hora → Diário: "Anotar agora" abre o registro com a hora em que os passos começaram e o lugar escolhido.

## 9. Parte C: Diário das crises

**Anotar uma crise** são quatro passos, só tocando:

| Passo | O que pergunta | Escolha |
|---|---|---|
| 1 | Como ele tava hoje? A hora e o lugar já vêm preenchidos, com "Trocar" | Várias. "Tava bem" desmarca as outras |
| 2 | O que aconteceu logo antes? | Várias |
| 3 | O que ele fez? E quanto durou | Várias, e um tempo |
| 4 | O que veio logo depois? O que ajudou? | Várias nas duas. "Nada mudou" desmarca as outras da primeira |

- Dá para seguir sem marcar. Só guarda se houver pelo menos uma marca. "Escrever mais alguma coisa" abre um campo de até 500 letras.
- Fechar no meio não perde o que foi marcado no aparelho. A pessoa volta e continua.
- Um dia pode ter várias crises. Anotar outra não muda a primeira.

**Anotar o que deu certo** tem um toque e mostra a frase de `CERTO`. Em "Pediu do jeito dele", a frase segue o jeito de pedir do combinado (`PEDIU`); sem combinado, usa a de "nao".

**O que se repete:**

- A conta usa as crises dos últimos 14 dias. Com menos de quatro, usa 28 dias. Com menos de quatro em 28 dias, aparece "ainda é cedo" (print `poucos registros`), sem conta nenhuma.
- "O que mais apareceu antes" junta os passos 1 e 2, sem "Tava bem". Aparece o que se repetiu duas vezes ou mais, até três itens, do maior para o menor. Empate: o mais recente primeiro.
- "O que mais veio depois" e "O que mais ajudou" seguem a mesma regra. A frase do rodapé diz o número de crises e o período de verdade.
- "Já dá pra escolher um ajuste" aparece quando o primeiro item tem três ou mais e não há ajuste em teste.

**O ajuste:** até três opções, cada uma com a conta e o texto de `CORPO` ou `ANTES`, e "Escrever outro". "Com dor" não é ajuste: leva ao aviso de consulta. Um ajuste por vez, por 14 dias.

- Cada dia pergunta "Hoje deu pra fazer?": Deu, Não deu ou Nem precisou. Dia sem resposta não recebe cobrança. Dá para parar o teste quando quiser.
- No fim, compara os 14 dias de antes com os 14 do teste, pelo número de crises em que a pista apareceu. A tela mostra também o total de crises:

| Situação | Tela |
|---|---|
| "Deu" em menos de cinco dias | `poucos`: oferece mais duas semanas ou um ajuste mais fácil |
| Apareceu menos | `menos`: mostra os dois números. Nunca diz que foi por causa do ajuste |
| Igual | `igual`: oferece a próxima pista |
| Apareceu mais | `mais`: para o ajuste e oferece o resumo para a equipe |

"Nem precisou" não conta como dia feito, mas com cinco ou mais dele o resultado aparece mesmo assim.

**O aviso de saúde** aparece ao guardar, quando dor foi marcada duas vezes ou mais em 28 dias. "Se machucou" mostra sempre a linha "Se ele se machucou feio, vá agora pro pronto-socorro ou ligue pro 192". Repetido em 28 dias, mostra também o convite para marcar uma consulta. O diário nunca diz o que a criança tem.

**O resumo** traz as contas, o que ajudou, o que deu certo e o ajuste testado. Os registros de cada dia e os textos livres só entram se a pessoa marcar. Ela confere antes de mandar. Compartilhar e PDF usam o que o plano já usa (`plan/send.tsx`).

## 10. Parte D: Agora e depois

**Na primeira vez,** a ficha, se faltar, e "Quem mais parece com o Theo?". Depois, abre direto em "O que você quer mostrar?", com três caminhos e as três últimas montagens em "Usar de novo".

**As figuras** ficam nos nove momentos de `MOMENTOS`, em `gen/figuras.mjs`. "Usar uma foto de casa" abre a câmera ou a galeria. A foto sai sem os dados de local, vira WebP de até 1.280 px e fica privada, com endereço assinado que vence. A pessoa escreve o nome e pode apagar. Limite de 40 fotos por filho. As frases de foto usam `daFoto`.

### A hora de parar

- Abre com a última montagem. Na primeira vez, blocos e banho, 5 minutos.
- Trocar "Agora" troca o ponto de parada para o primeiro da figura. Sem nenhum, usa `PARADA_LIVRE`. Trocar "Depois" troca a coisa boa. Coisa com `*` só aparece até os 11 anos.
- "Outro" vai de 1 a 60 minutos. A frase muda junto.
- Se "Agora" é vídeo, videogame, celular ou computador, pergunta antes se a criança usa **este** aparelho (print `mesmo aparelho`). Se usa, oferece as duas saídas do print.

**A tela da criança** ocupa tudo e pede ao aparelho para não apagar.

- A barra diminui sem número, sem som e sem piscar. No último minuto, a tela muda de cor devagar e mostra o ponto de parada. Com 2 minutos ou menos, isso vem nos últimos 30 segundos.
- O tempo sai da hora de término, e não de uma contagem. Recarregar, trocar de aplicativo ou bloquear o celular não atrasa nem recomeça.
- Quando acaba, ou com "Terminei", o que era depois vira agora, sozinho no meio da tela. Não aparece outro "depois".
- Para sair, a pessoa segura o botão por um segundo. No teclado e no leitor de tela, um toque pergunta "Sair daqui?". O botão de voltar do aparelho faz a mesma pergunta.

**Como foi a troca?** "Ele conseguiu" mostra a frase de `conseguiu` e "Anotar que deu certo". "Foi difícil" mostra `DIFICIL` e deixa a próxima montagem pronta com a mudança escolhida.

### O dia

- Duas ou três figuras, em ordem. "Pronto" marca a da vez e passa para a próxima. O dia continua igual se a pessoa fechar e abrir de novo na mesma data.
- "Trocar uma figura" abre "O plano mudou": a que sai, a que entra e por quê. A criança vê a antiga riscada, a nova e a que continua igual. Se não sobra nenhuma depois, essa parte não aparece.

### Uma espera

- Só oferece o que dá para entregar na hora: as figuras de `ESPERA`, ou uma foto de casa, com "É seu!".
- Os tamanhos são os de `TAMANHOS`. Até 10 segundos, uma bola enche por segundo, com o número. Acima disso, dez bolas enchem aos poucos, sem número.
- "Parar e entregar" vale a qualquer momento e mostra a frase de `parou`, com "Ficou difícil" já marcado. Entregar sempre faz parte.
- No fim: "Ficou fácil" sobe um tamanho, "Ele conseguiu" mantém e "Ficou difícil" desce um. Nunca sobe sozinho. As três últimas esperas aparecem embaixo.

## 11. Parte E: Na hora da crise

**Na calma,** seis perguntas, uma por tela no celular. Todas podem ficar em branco ou ser puladas. No computador, as seis juntas.

- A pergunta 2 mostra a conta do diário quando existir. Senão: "Pode marcar mais de um."
- A pergunta 4 pede o complemento de `CAMPO_DO_PEDIDO`, sem obrigar.
- Os contatos têm nome e telefone, até quatro, e um é o principal. Não peça acesso à agenda do aparelho.
- **Quem não preparou nada também usa.** Sem combinado, a ferramenta abre direto nas três entradas, e os passos funcionam com os textos gerais, sem os quadros verdes. Em "Na calma", o primeiro cartão vira "Montar o combinado do Theo", com "Seis perguntas, num dia tranquilo".

**Quando abre,** "Em casa" e "Na rua", e três entradas:

| Entrada | Passos |
|---|---|
| Tá começando | Diminua; atenda o pedido; fique do lado |
| Tá em crise, em casa | Deixe o lugar seguro; baixe o som e a luz; a frase; espere com ele |
| Tá em crise, na rua | Abra espaço; vá pra um canto quieto; a frase; espere com ele |
| Travou | Peça menos; "Tô aqui fora"; dê tempo |

- Um passo por tela, com letra grande, o contato e o Socorro sempre no alto. Sem contato, só o Socorro.
- Os quadros verdes saem de `ajuda`, `ABRACO` e `PEDIDO`. Na rua, `ajuda` tira o quarto e a almofada. Resposta vazia tira o quadro, menos no abraço, que usa `vazio`.
- "Ele tá me batendo" abre a tela "Dê um ou dois passos pra trás", e "Voltar pro passo" volta ao mesmo lugar. "Subiu mesmo assim" leva de "Tá começando" para o primeiro passo da crise. "Voltar ao começo" recomeça os passos. "Acalmou" e "Passou" levam para o depois.
- O círculo da respiração cresce por 4 segundos e diminui por 6. Com movimento reduzido, ficam só as duas frases.
- "Mostrar uma frase pras pessoas" abre a frase enorme, para a pessoa virar o celular.
- Nenhuma tela tem contagem de tempo, som automático ou pergunta que trave.

**Sem internet.** Ao abrir a ferramenta, todos os passos e os desenhos deles já vêm. Se a internet cair, tudo continua até o fim, e nada tenta gravar nessa hora. Como a Família não abre sem internet, "Guardar como imagem" gera um PNG com os passos, para ficar no celular.

**Depois,** "Passou. Respire você também." Dali saem o diário, "Me lembre à noite" e "Ver o que falar".

- A conversa usa `ACOLHER`, pela dificuldade, e `OUTRO_JEITO`, pelo pedido do combinado. Dos 12 anos em diante, sem pedido combinado, usa `naoTeen`.
- As opções vêm do registro de hoje, se houver. Senão, as quatro do print e "Ver outras". "Não sei" está sempre lá.

**Socorro:** SAMU 192, o contato, CVV 188, CAPS e quando marcar médico. Os textos são os do print. Os telefones são links `tel:`, com o número escrito. "Achar um CAPS perto" abre a busca do mapa com a palavra "CAPS", sem mandar nome, endereço ou nada da conta.

**Mandar pra quem cuida:**

- A página pública mostra só o combinado do print: primeiro nome, sinais, o que ajuda, o pedido, a frase, o que evitar e os telefones. **O diário nunca vai junto.**
- O link tem um código impossível de adivinhar, guardado só como resumo. A página não aparece em busca, não manda o endereço para outros sites e não carrega nada de fora.
- Mudar o combinado muda a página. "Parar de compartilhar" desliga na hora. Link desligado ou errado mostra a mesma frase: "Este combinado não tá mais aberto. Peça um link novo pra família."
- Antes do primeiro link, a tela mostra o que vai aparecer, com os telefones, e a pessoa confirma.

## 12. Voz e lembretes

**Ouvir** usa `useSceneVoice`, com a voz do próprio aparelho, sem mandar texto para fora. No quadro de frase, lê só a frase. Trocar de tela para a leitura. Sem voz no aparelho, o botão não aparece. Nos passos da crise, nada fala sozinho.

**Lembretes** usam o envio do plano (`plan-reminder.ts`), com a mesma trava da staging, o mesmo horário de Brasília e o mesmo link para cancelar.

| Lembrete | Quando chega | Leva para |
|---|---|---|
| Ajuste em duas semanas | No 15º dia, às 9h | O resultado do ajuste |
| Me lembre amanhã, da consulta | Amanhã, às 9h | O diário |
| Me lembre à noite | Hoje, às 20h. Pedido depois das 19h, vai para amanhã, às 20h | Anotar a crise |

O texto é o de `EMAIL`, igual nos três. **O assunto e o corpo não falam em crise, no filho nem no curso**, porque outra pessoa pode ver a tela do celular. Só manda se a pessoa pediu. Se ela já fez a coisa antes da hora, não manda.

## 13. Testes

**Pequenos, neste computador:**

- As mesmas conferências de `conferir.mjs`, rodando sobre os dados de produção: menino e menina, antes e depois dos 12 anos.
- As contas do diário nos limites: 3 e 4 crises, 14 e 28 dias, empate, virada do dia em Brasília, e cada resultado do ajuste.
- O relógio: recarregar no meio, voltar depois do fim e mudar a hora do aparelho.
- Os tamanhos da espera subindo, descendo e nas pontas.
- O combinado vazio, pela metade e completo, em casa e na rua, com os cinco jeitos de pedir.
- Dois filhos, troca de filho no meio, duas abas abertas e ferramenta fechada.
- Link de quem cuida: aberto, desligado, errado e sem nenhum dado do diário.

**No GitHub:** tipos, suítes, o banco de verdade, com a exclusão de filho e de conta, e a prova de navegador da parte 5 com os caminhos inteiros, inclusive **sem internet no meio dos passos da crise**.

**Desempenho:** cada ferramenta fica pronta para o toque em até 2,5 s num celular comum com 4G. "Tá em crise" abre o primeiro passo na hora. Meça na staging e conte o resultado. A página do curso não pode ficar mais lenta.

## 14. Ordem do trabalho

1. Ler tudo, criar o worktree e mandar um resumo curto do que entendeu, com qualquer dúvida que impeça de começar.
2. **Os 12 desenhos de amostra**, todos com `m2`: banho, dentes, jantar, escola, mercado, vacina, sangue, esperar, desligar, dormir, "Não conseguiu dizer" e "Deixe o lugar seguro". Mais o banho com as 12 pessoas.
3. **Primeira parada.** Mande as amostras ao lado dos guias, em tamanho grande e em 72 px sem o nome, com o tempo por desenho e a conta do total. Espere a aprovação. Enquanto espera, pode programar com os guias.
4. As regras, os textos e o banco, com testes.
5. As telas, na ordem: Agora e depois, Diário, Na hora da crise. Celular primeiro.
6. **Segunda parada.** Mande as fotos reais em 360, 768 e 1440 px, ao lado dos prints, dentro da página de verdade. Inclua a tela da criança, um passo da crise em 360 × 640, uma adolescente, o diário com poucos registros e com muitos, e o combinado vazio.
7. Os desenhos todos, no estilo aprovado, conferidos um por um.
8. **Terceira parada.** Mande as folhas de conferência. Espere a aprovação.
9. A prova nos seis tamanhos, o cadeado, a comemoração, o admin e um curso de teste na staging.

Se alguma parte mudar mais coisa do que está aqui, avise antes.

## 15. Entrega

- Atualize o `CLAUDE.md` de cada pacote mexido e acrescente um `README.md` curto nesta proposta, contando o que foi feito.
- Integre na `staging` pelo fluxo do repositório e espere os testes ficarem verdes. Depois apague a sua branch e o seu worktree.
- **Não ligue as ferramentas no curso de verdade, não publique curso ou aula e não mexa na produção.** O curso que já está à venda continua como está. Para testar na staging, use um curso de teste.
- No fim, conte em português, sem termo técnico: o que ficou pronto, como ver no celular e no computador, o que foi testado com o resultado real e o que ficou de fora, se ficou.
- Mande as fotos finais de cada tela em 360, 768 e 1440 px e as folhas dos desenhos.
