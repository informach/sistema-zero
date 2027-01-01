/** Escreve o FERRAMENTAS.md do curso com o mesmo texto do canvas. node gen/documento.mjs */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { REPO } from './base.mjs'; import { FOCO, REGUA, NATUREZA, MEDE, ATIV, CASA, INFO, PRECISA, DESDE, FEITA, REUSO, FORA, TREINO } from './ferramentas.mjs'
import { leSituacoes, pronome } from './situacoes.mjs'
const SIT = leSituacoes()
const PASTA = `${REPO}docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/`
/* lê os roteiros: as falas de cada aula e o texto que hoje descreve a atividade */
const aulas = []; for (const a of readdirSync(PASTA).filter((x) => /^aulas-.*\.txt$/.test(x)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) for (const l of readFileSync(PASTA + a, 'utf8').split(/\r?\n/)) {
  if (l.startsWith('# ')) { const [t, , nome, texto] = l.slice(2).split('|'); aulas.push({ t, nome, texto, falas: [] }) } else if (/^\w@\w /.test(l)) aulas.at(-1).falas.push(l.split('|')[0].slice(4)) }
const falta = []
for (const f of ATIV) if (!aulas[f.n - 1].falas.some((t) => t.includes(f.deixa))) falta.push(`deixa da aula ${f.n}: ${f.deixa}`)
if (falta.length) { console.error('Não bate com o roteiro:\n' + falta.join('\n')); process.exit(1) }
const ficha = (f, titulo) => [`### ${titulo ?? f.nome}`, '', `- **Pra quê:** ${f.pra}`, f.uso && `- **Uso da tela:** ${f.uso}`, `- **A tela permite:** ${f.tela}`, `- **O filho exercita:** ${f.exercita}`, `- **Onde isso ajuda:** ${f.serve}`, f.caso && `- **O caso:** ${f.caso}`, `- **Onde:** ${f.onde}`, f.deixa && `- **Deixa no vídeo:** “${f.deixa.replace(/“/g, '‘').replace(/”/g, '’')}”`, `- **Quando:** ${f.quando}`, f.volta && `- **Quando voltar:** ${f.volta}`, f.evite && `- **Quando não usar:** ${f.evite}`, '- **Como:**', ...f.como.map((t, i) => `  ${i + 1}. ${t}`), `- **O que fica guardado:** ${f.fica}`, f.leva && `- **Pra onde vai:** ${f.leva}.`, f.base && `- **Do que é feita:** ${f.base}`, ''].filter((x) => x !== undefined && x !== false).join('\n')
const md = `# Onde, quando e como usar cada atividade e cada ferramenta

Guia de **Transformando o vilão em aliado**. Serve para quem grava, para quem programa e para quem atende a família. As telas estão na [proposta](../../../propostas/vilao-em-aliado-2026-12-30/README.md).

A primeira ferramenta implementada é **Criar um jogo**, com 18 jogos e 85 assuntos. Ela fica desligada até a equipe escolher um curso no Admin, abrir **Ferramentas**, ligar e escolher **Libera ao concluir**. Faça a conferência em um curso de teste. A aula indicada para este curso é a 5. Essa configuração continua pendente no curso real.

Na Família, o cartão fechado indica a aula que libera o bônus. A conclusão mostra **Abrir agora** na comemoração. A liberação vale para a conta no curso, mesmo ao corrigir fichas ou trocar a aula no Admin. Escolha **Desde o começo do curso** para acesso imediato. Uma aula arquivada ou fora do ar também dá acesso imediato, com aviso à equipe.

O verificador distingue informações ausentes, opcionais e tardias. A participação conta nas atividades de coleta que forem marcadas como critério, inclusive se a pessoa responder “ainda não sei”. O mapa da aula 1 fornece os assuntos apenas para a primeira ficha. O convite da pergunta 2 só aparece se uma aula publicada recolher a habilidade. A aula atual ainda não a recolhe. As demais ferramentas e as telas de atividades prontas abaixo são propostas.

Para ampliar o catálogo, cadastre a ferramenta em tools no core e crie sua tela na Família. Uma informação precisa de nome em infoNames e validação em answersSchema. Uma atividade pronta entra em readyActivities com as chaves que recolhe e ganha uma tela em platform-activity.tsx do member-shell.

Este arquivo é gerado por \`docs/propostas/vilao-em-aliado-2026-12-30/gen/documento.mjs\`, a partir de \`gen/ferramentas.mjs\`. Para mudar um texto, mude lá e rode de novo. O gerador confere se as deixas continuam iguais às dos roteiros.

## O foco

**${FOCO}**

Tudo no curso gira em torno disso: aula, atividade, ferramenta e apostila. **Tempo de tela não é o assunto.** A aula 1 passa por ele de leve, e mais nada pergunta, mede ou aconselha sobre horário, limite ou hora de parar.

Cada item responde a quatro perguntas. Se não responder, sai:

${REGUA.map(([t, s], i) => `${i + 1}. **${t}** ${s}`).join('\n')}

Cada atividade tem **um propósito só**, traz um **caso que não está no vídeo** e fecha com o mesmo quadro: **a tela permitiu, ele exercitou, onde isso ajuda**. Depois vem uma coisa para fazer em casa. O gerador das telas reprova a que fechar sem esse quadro ou falar de tempo de tela.

## Atividade ou ferramenta?

Cada item é **uma coisa só**. Nada é atividade e ferramenta ao mesmo tempo (decisão de 31/12/2026).

| O que é | Pra quê | Onde fica e como funciona |
|---|---|---|
${NATUREZA.map(([a, b, c]) => `| **${a}** | ${b} | ${c} |`).join('\n')}

## Quando cada ferramenta abre

A pessoa compra o curso. **As ferramentas são um bônus de quem faz o curso** (decisão de 31/12/2026). Cada uma abre quando a pessoa conclui uma aula:

| Ferramenta | Abre quando a pessoa conclui a |
|---|---|
${CASA.map((f) => `| ${f.nome} | aula ${f.abre} |`).join('\n')}

- **Uma condição só:** concluir a aula escolhida no admin. As aulas deste curso abrem uma de cada vez, então quem concluiu a aula 5 passou pelas quatro anteriores.
- **Antes de abrir**, a ferramenta já aparece na página do curso, com cadeado e “Abre quando você concluir a aula 5”. A próxima da fila mostra quantas aulas faltam.
- **Na hora em que abre**, a comemoração de fim de aula mostra “Você liberou uma ferramenta”, com o botão “Abrir agora”. “Próxima aula” continua sendo o botão principal.
- **Depois de aberta, não fecha mais**, nem quando o curso acaba, nem se a aula for trocada no admin.
- **O que conta pra concluir a aula:** os vídeos, como hoje. O Mapa de Interesses também conta, na aula 1, e a pergunta “onde ele mais precisa da sua ajuda”, na aula 2, porque o “Criar um jogo” usa as duas respostas. As outras atividades continuam opcionais. Hoje a plataforma recusa uma atividade deste formato como condição da aula: isso muda junto com a liberação das ferramentas.

O **Plano Telas Aliadas é ferramenta**. Ele não faz parte da aula 10, que só apresenta. A atividade da aula 10 é “Antes de ir”.

## O que o curso promete e o que a gente mede

| O que o curso promete | A pergunta | Aulas | No começo | No fim | O que mostra que mudou |
|---|---|---|---|---|---|
${MEDE.map((m) => `| “${m.p}” | ${m.q} | ${m.aula} | ${m.antes} | ${m.depois} | ${m.muda} |`).join('\n')}

As quatro perguntas são sobre o adulto. A equipe vê só os números somados, sem nome, e nunca o texto escrito. O curso não promete nem mede nota na escola ou alguma habilidade do filho. A pergunta 1 não tem resposta certa, e a imagem ao lado não dá exemplo, para não induzir.

## Quem é o filho

O cadastro é o primeiro passo do mapa, na aula 1: **primeiro nome** (ou apelido), **menino ou menina** e **idade**. A partir daí, os textos falam do Theo ou da Lara, com “ele” ou “ela”, e todas as atividades e ferramentas mostram “Theo, 8 anos”. É nesse botão que a pessoa troca ou acrescenta outro filho. Quem já tem os filhos no Kids escolhe pelo nome e só responde se é menino ou menina, porque o Kids não guarda isso. Quem comprou só o curso não precisa de “Minha família”.

## As atividades das aulas

Toda atividade treina o que o vídeo acabou de ensinar, num caso que não está nele. O filho de verdade entra no fim, com uma frase pronta pra casa.

- **Da aula 3 à 8, a pessoa escolhe o que diria.** São sempre três frases, das que a gente fala em casa, e nenhuma avisa qual é. A criança reage, e a barra “Quem pensou aqui?” mostra quanto da ideia ficou com ela. “Ver o que as outras fazem” mostra a reação às outras duas.
- **As aulas 4 e 6 treinam os três jeitos de ajudar**, cada um num momento. A da aula 5 treina a pista e mostra o que olhar num jogo. As das aulas 7 e 8 treinam a pista. Na aula 9, quem cria é a própria pessoa.
- **Ninguém leva bronca nem nota.** O resumo mostra o que a pessoa escolheu de verdade, e o “Fazer de novo” fica no alto o tempo todo.
- **Toda atividade fecha com o mesmo quadro:** o que a tela permitiu, o que ele exercitou e onde isso ajuda.
- **“Leve pra casa”** traz uma frase do banco de 425 ideias, com um assunto do filho e na idade dele. “Outra ideia” troca, e “Vou tentar” guarda.
- **A atividade seguinte começa perguntando como foi:** “Deu certo”, “Ele não quis” ou “Não deu tempo”. É um toque só, e dá pra seguir sem responder. Aparece da aula 2 à 9, e só pra quem tocou em “Vou tentar”.

${ATIV.map((f) => ficha(f, `Aula ${f.n}. ${f.nome}`)).join('\n')}
## As três ferramentas para usar com o filho

Ficam na página do curso, entre o cabeçalho e as aulas, no mesmo lugar da prática do curso de finanças. **Não entram em nenhuma aula.** Depois de liberada, a pessoa abre em qualquer dia, com o filho do lado. Quem comprou só o curso libera todas. “Aconteceu algo estranho” fica ao lado das aulas: é o texto de segurança que o curso já tem, não uma ferramenta.

| Quando | Ferramenta |
|---|---|
${CASA.map((f) => `| ${f.quando} | ${f.nome} |`).join('\n')}
| Um desconhecido pediu foto, contato, dinheiro ou segredo | Aconteceu algo estranho |
| Tenho uma dúvida que o curso não respondeu | Travou em algum ponto? |

${CASA.map((f) => ficha(f)).join('\n')}
### Como funciona “O que eu digo agora?”

- **Três passos:** o que ele tá fazendo, o que aconteceu e a frase. No computador e no tablet, tudo fica na mesma tela. No celular, é uma pergunta de cada vez, e a de cima encolhe quando a pessoa toca.
- **São ${SIT.length} situações,** nos cinco usos da tela. Cada uma tem seis frases: três idades (até 7, de 8 a 11, 12 ou mais) e dois tempos, “Só um minutinho” e “Dá pra sentar”. Ela abre em “Só um minutinho”. Os textos estão em \`situacoes.txt\`.
- **Depois da frase** vêm o que fazer, o que dizer se não funcionar, a aula que ensina aquilo e o quadro “A tela permite, ele exercita, onde isso ajuda”.
- **Quando ele tá com raiva,** a frase só acolhe. A pista fica pra depois.
- **${SIT.filter((s) => s.cuidado?.[0].includes('Aconteceu')).length} situações pedem cuidado** e levam para “Aconteceu algo estranho”: ${SIT.filter((s) => s.cuidado?.[0].includes('Aconteceu')).map((s) => '“' + pronome(s.nome) + '”').join(' e ')}.
- **“Conte pra nossa equipe”** abre a mensagem que o curso já tem. É por ali que a gente descobre qual situação falta.

| Ele tá | O que aconteceu |
|---|---|
${[['Assistir', 'Assistindo'], ['Jogar', 'Jogando'], ['Comunicar', 'Conversando'], ['Pesquisar', 'Pesquisando'], ['Criar', 'Criando']].map(([u, n]) => `| ${n} | ${SIT.filter((s) => s.uso === u).map((s) => pronome(s.nome)).join('; ')} |`).join('\n')}

## Como entram no admin

As ferramentas já vêm prontas na plataforma, com os desenhos, os jogos e as 425 ideias dentro. Servem para qualquer curso. Quem cadastra só liga as que o curso usa. As telas estão na página 9 do canvas.

1. No admin, abra o curso e a aba “Ferramentas”.
2. Ligue as que o curso usa, arraste para mudar a ordem e escreva o título. Embaixo fica a prévia.
3. Em “Libera ao concluir”, escolha a aula que libera cada uma. Para não esperar nenhuma aula, escolha “Desde o começo do curso”.
4. Olhe o verificador de cada uma. Ele mostra quem recolhe cada informação e avisa quando ela só chega depois de a ferramenta abrir.
5. Salve. Vale na página do curso na hora. Quem já concluiu a aula escolhida encontra a ferramenta aberta.

### O que cada ferramenta precisa saber

Cada ferramenta diz do que precisa, e cada atividade diz o que recolhe. O verificador cruza as duas coisas.

| Informação | Quem recolhe neste curso | Quem usa |
|---|---|---|
${Object.entries(INFO).map(([k, [t, n, s]]) => `| **${t}.** ${s} | Aula ${n}, ${ATIV[n - 1].nome} | ${CASA.filter((f) => PRECISA[f.id].includes(k)).map((f) => f.nome).join(', ')} |`).join('\n')}

${CASA.map((f) => `- **${f.nome}** tem tudo a partir da aula ${DESDE(f.id)} e abre na aula ${f.abre}.`).join('\n')}

As três trazem a frase “${FEITA}”. Quem monta outro curso lê essa frase e decide se a ferramenta combina com ele.

### Quando falta uma informação

- **No admin**, a ferramenta aparece com o aviso “Falta uma informação” e o nome dela. Se alguma atividade já pergunta isso, abra a atividade e marque em “O que esta atividade recolhe”. Se nenhuma pergunta, inclua uma ou deixe como está.
- **Quando a informação chega depois**, o aviso é “Uma informação chega depois”. Escolha uma aula mais adiante em “Libera ao concluir”.
- **Quando a atividade é opcional**, o verificador escreve “opcional” ao lado. Quem pular responde na ferramenta.
- **O aviso não impede de salvar nem de publicar.**
- **Para a pessoa**, a ferramenta pergunta só o que falta e continua. Acontece com quem acrescenta outro filho ou pula uma atividade opcional. A resposta fica guardada no mesmo lugar das aulas.

### As atividades

- Continuam dentro da aula, no bloco “Exploração interativa”. O campo novo é “O que esta atividade recolhe”. Neste curso, ele já vem marcado quando a aula é importada.
- A atividade da aula 10 é “Antes de ir”. Ela repete as perguntas do começo e, no fim, lembra que concluir a aula libera o plano.
- “Antes de começar” e “Antes de ir” trabalham em par. Se o curso tiver uma sem a outra, o verificador avisa.
- A atividade da aula 5 lembra que concluir a aula libera o “Criar um jogo”. Quem volta depois de concluir encontra ali o link “Abrir o Criar um jogo”.

## O que a gente já tem e reaproveita

| O que já existe | Onde entra | O que falta fazer |
|---|---|---|
${REUSO.map(([a, , b, c]) => `| ${a} | ${b} | ${c} |`).join('\n')}

## O que saiu da proposta, e por quê

${FORA.map(([t, s]) => `- **${t}.** ${s}`).join('\n')}

## O Jogo de Treino: na ferramenta, no Estúdio e num curso próprio

São dois jeitos de fazer um jogo. **Na ferramenta “Criar um jogo”**, a pessoa responde três perguntas, e o jogo sai pronto pra jogar com o filho em cinco minutos. Ela não precisa aprender a montar nada: é o primeiro passo. **No Estúdio**, ela monta peça por peça e inventa o que quiser. Leva mais tempo e pede um pouco de prática. O quarto vídeo da aula 5 **mostra** que dá pra montar um: o Júlio faz o jogo com o avião do Dedé, com a marca da Família num canto e sem nome, preço ou convite na fala. Quem não assina tem os jogos de “Criar um jogo”, que mudam com o assunto, a habilidade, como ele tá hoje e a idade. **Ensinar a criar do começo** fica para um curso próprio, que vem depois deste.

Desde 31/12/2026, todo adulto da Família começa no Estúdio com o pacote essencial do Jogo de Treino, com 16 blocos. Os três jogos do vídeo cabem nele: a regra secreta das caixas, o caminho do robô e a história da Nina. Quando mudar o pacote, conferir se os três continuam possíveis (o teste do pacote está em packages/studio).

Esboço do curso “Crie jogos pro seu filho”:

${TREINO.map(([t, , c, s], i) => `${i + 1}. **${t}.** ${c}${/[?!.]$/.test(c) ? '' : '.'} ${s}`).join('\n')}

Quem assina a Família já tem o Estúdio. Para vender o curso sozinho, faltam duas liberações: o Estúdio aberto na conta do adulto que comprou e o bloco do Estúdio aceito em curso para adulto.

## Para quem grava

- As falas já estão ajustadas ao foco. As aulas 3 a 10 foram refeitas em 30/12/2026, com uma ideia por vídeo e o fechamento “Então, guarda assim”. A última fala de cada aula chama a atividade pelo nome e não explica como ela funciona, então a atividade pode mudar sem nova gravação. Nenhuma aula cita a apostila, os exemplos por idade, estudos ou instituições.
- Não explique botões nem antecipe o resultado da atividade.
- O texto que aparece embaixo do nome da atividade muda **quando a atividade nova entrar no ar**, não antes:

| Aula | Texto de hoje | Texto novo |
|---|---|---|
${ATIV.map((f) => `| ${f.n}. ${f.nome} | ${aulas[f.n - 1].texto} | ${f.texto} |`).join('\n')}

- Na aula 10, a atividade de hoje, “${aulas[9].nome}”, sai. O que ela pergunta já está no plano.
- As falas que mostram a página do curso, “Criar um jogo” e o plano são gravadas **com a tela real, depois que as ferramentas estiverem no aplicativo**. Estão no quarto vídeo da aula 5 e no terceiro da aula 10. O quarto vídeo da aula 5 e o terceiro da aula 10 avisam que a ferramenta abre ao concluir a aula. Uma das falas da aula 1 cita as ferramentas sem mostrar.

## Para quem programa

### O que eu digo agora?

- A chave é \`dizer\`. Só o curso que a habilitar exibe a ferramenta. O servidor libera as frases depois de conferir a matrícula e a aula escolhida no Admin. A página “Aconteceu algo estranho” fica acessível desde o primeiro dia.
- Rode \`bun packages/familia/scripts/dizer.mjs\` ao editar \`situacoes.txt\`, os assuntos ou a arte. Confira com \`--check\`. Os interesses 7 e 8 usam “uma coisa que você adora”.
- Os cinco grupos de desenhos chegam em segundo plano. A situação e o tempo vivem só na memória da tela. O histórico registra o passo. Não envie a escolha para logs, métricas, voz remota ou servidor.
- A linha da aula usa o identificador da atividade e a ordem do curso. Confira as telas e a navegação sem internet no fluxo \`familia-larguras\`, em Chromium e WebKit.

### Dados das atividades

- O mapa, o nome, menino ou menina e a idade passam a chegar em todas as atividades. Hoje só o plano e o banco de ideias recebem o mapa.
- Todo texto que fala do filho tem a versão com “ele” e a versão com “ela”.
- As 425 ideias já estão revisadas em \`interesses.txt\`: o último campo diz o que a tela permite. \`ideias.ts\` lê o arquivo e faz a versão com “ela”; o sinal ~ marca o “ele” que não é o filho. “Onde isso ajuda” vem do texto por habilidade que já existe em \`mapa-interesses.js\`.
- As 425 frases do dia corrido estão em \`pistas.txt\`, uma para cada ideia. Cada linha traz o uso, “onde olhar”, “me conta depois” e o que reparar. \`lerPistas\` e \`fraseDaPista\`, em \`ideias.ts\`, leem o arquivo e montam a frase. A marca \`{quando}\` é a hora que a pessoa escolhe na ferramenta (no jantar, no carro, antes de dormir, quando eu acabar). A vírgula no fim de “onde olhar” é da frase inteira e não aparece no campo.
- **As ideias têm três idades.** \`interesses.txt\` e \`pistas.txt\` valem dos 8 aos 11 anos. \`idades.txt\` traz as mesmas 425, no dia com tempo e no dia corrido, para até 7 anos e para 12 ou mais. \`lerIdades\` e \`ideiaDoDia\`, em \`ideias.ts\`, escolhem a linha certa pela idade. As três ferramentas que usam ideia seguem a mesma regra.
- \`plano-geral.txt\` guarda o que é só do plano: as outras frases que servem para qualquer vídeo ou jogo, o que deixar pronto no dia sem poder parar, a dica de cada habilidade da aula 2 e a dica de cada idade.

### O Plano Telas Aliadas

- **Abre sempre em “Hoje”** quando já existe uma semana guardada. Sem nada marcado hoje, mostra os próximos dias e pergunta como a pessoa está. Um toque traz a ideia, e a semana não muda. Na primeira vez, abre em “Em quais dias você quer usar o plano?”.
- **A pessoa marca de um a sete dias** e diz como vai estar em cada um: com tempo, corrido ou sem poder parar. Os tipos podem se repetir. Cada dia já vem marcado pelo que ela respondeu na aula 3; quem não respondeu começa em “Corrido”.
- **O dia responde de que jeito ela ajuda.** Com tempo é fazer junto, corrido é dar uma pista e sem poder parar é uma atividade que orienta. O plano não pergunta isso de novo.
- **Como a semana sai pronta:** cada dia recebe um uso, um interesse e uma frase. O primeiro dia usa o que o filho mais faz na tela, marcado no mapa da aula 1. Os outros passam pelos cinco usos sem repetir antes da hora, e os interesses se revezam. Entre as ideias que cabem, vem primeiro a que treina o que a pessoa marcou na aula 2. A lista \`@treina\` liga a habilidade da ideia à habilidade da aula 2.
- **Nada se repete** antes de acabar: o plano guarda as frases usadas e mostra as novas primeiro. Cada interesse tem dez ideias por idade. Quando as de um interesse acabam, ele usa “Outra frase” e convida a acrescentar outro assunto.
- **Tudo se troca com um toque:** o tipo do dia, o uso, o interesse e a frase. Trocar um não apaga os outros dias. “Mudar do meu jeito” abre a frase inteira num campo, com a hora de contar. A frase mudada fica guardada e não é trocada sozinha.
- **Dia sem poder parar:** primeiro o que a pessoa já usou num dia assim ou criou em “Criar um jogo”. Depois, a sugestão da idade. Se ela responde “Ainda não” em “Ele já faz sem ajuda?”, o plano sugere fazer a primeira vez num dia com tempo e escolhe outra para este.
- **“Como foi?” ajusta a semana seguinte.** Deu certo: continua o uso e troca o interesse. Ele não quis: a pessoa escolhe o que muda, a hora, o uso ou o interesse, e o resto fica. Não deu tempo: a frase vai para outro dia. Dia sem resposta não conta como falha e não gera cobrança.
- **Sem mapa**, o plano pergunta idade e interesse na própria tela e usa as frases que servem para qualquer coisa enquanto a pessoa não escolhe.
- A partir dos 12 anos, no dia corrido, o botão principal é “Copiar a mensagem”. No celular, ele vira “Mandar a mensagem” e abre os aplicativos de conversa do aparelho. Antes dos 12, é “Ouvir”.
- “Como fazer” sai do fechamento do vídeo certo: as aulas 4 a 8 são os cinco usos, e os vídeos 1, 2 e 3 de cada uma são os três tipos de dia. “Rever esse pedaço” leva a esse vídeo.
- O lembrete manda a frase do dia por e-mail, na hora que a pessoa escolheu, só nos dias marcados.

### No celular, no tablet e no computador

**Funcionar bem nos três é requisito permanente da Família, de toda ferramenta e de toda atividade (decisão de 01/01/2027).** Vale pra tela nova, pra ajuste e pra pedido feito ao Codex. A maioria das pessoas vai fazer tudo pelo celular, então cada tela começa por ele.

- **O alto da tela é baixo e igual nas três ferramentas:** uma linha para voltar ao curso, o nome, o filho e o “Pra quê”. Sem outra frase de apresentação. A primeira pergunta ou a frase do dia aparece sem rolar num celular de 360 × 640.
- **No plano, a tela de hoje começa pela frase.** Logo embaixo vêm trocar o dia e contar como foi. “Como fazer” fica fechado, já diz a parte da pessoa e abre com um toque.
- **No tablet em pé**, a Família usa a barra de cima e as abas de baixo do celular, com o meio largo: dois dias ou dois cartões por linha. **De 1024 px em diante**, o menu do lado aparece e o meio estreita, então a tela se arruma pelo espaço dela, e não pelo da janela.
- Nada passa da largura da tela, a partir de 320 px. Botão e opção têm 44 px ou mais. Campo de texto tem letra de 16 px ou mais. Nenhuma palavra quebra no meio, e nada depende de passar o mouse.
- **A atividade dentro da aula segue a mesma regra.** Ela fica num espaço mais estreito que a tela, e é esse espaço que conta.
- As telas do desenho são conferidas em 320, 360, 390, 412, 768, 1024, 1280 e 1440 com \`node gen/monta.mjs <telas> --larguras 320,360,768,1024\`. No aplicativo, a prova roda no navegador nas mesmas larguras.

### O resto

- A aula 1 ganha uma parte antes do primeiro vídeo (“Antes de começar”). “Antes de ir” fica na última parte da aula 10, depois do vídeo, como nas outras aulas.
- O Plano Telas Aliadas sai de dentro das aulas. Hoje ele é um bloco que se repete nas dez, e o que a pessoa marcou no mapa passa para a ferramenta.
- **Cada frase da atividade tem a própria reação**, a própria barra e a própria linha no resumo. Não existe frase sem resposta nem “tente outra vez”.
- **“Vou tentar” guarda a frase**, a aula e o filho. A atividade da aula seguinte lê o que ficou guardado e mostra “Da última vez, você ia tentar”. As três respostas são as mesmas do “como foi?” do Plano Telas Aliadas.
- **A frase de casa sai do banco**, pelas mesmas funções do plano, com o assunto, a idade e “ele” ou “ela”. Ela não fica escrita dentro da atividade.
- O texto de apresentação de cada atividade é um só. O da tela e o da tabela “Texto novo” são o mesmo.
- O desenho da aula 4, o jogo da aula 5 e a história da aula 9 são feitos por nós e rodam dentro da atividade.
- As atividades são telas da plataforma que aparecem dentro da aula. Assim elas trocam de filho, buscam a ideia na idade dele, usam a voz e guardam o que a pessoa combinou de tentar.
- Texto escrito pela pessoa precisa de campo próprio, de botão para apagar e de entrar na exclusão da conta.
- “Criar um jogo” usa o motor do Jogo de Treino, gerado por script com conferência, para não virar uma cópia que envelhece.
- As ferramentas do curso ficam num campo do curso (quais, em que ordem e o título), com uma lista fechada das que a plataforma tem. Serve para qualquer curso. Não há bloco de ferramenta dentro da aula.
- **A lista de informações é uma só**, no código da plataforma: ${Object.values(INFO).map(([t]) => t[0].toLowerCase() + t.slice(1)).join('; ')}. A ferramenta declara as que precisa, e a atividade declara as que recolhe. Informação nova entra na lista antes de ser usada.
- Na atividade, a declaração é um campo do bloco “Exploração interativa”. O arquivo da aula leva o campo, e a importação aceita. A atividade guarda a resposta com o nome da lista. Um teste abre cada atividade do curso e confere se ela guarda mesmo o que declara.
- A resposta fica guardada por pessoa e por curso, e por filho quando há mais de um. Ferramenta e aula leem pelo nome da informação. Hoje o plano só reconhece o mapa deste curso, pelo endereço do curso e por uma marca dentro do HTML (\`family-interest-map.ts\`), e isso não serve para outro curso.
- O verificador cruza as duas listas com a ordem das aulas. Ele roda na aba “Ferramentas” e em “Revisar e publicar”, junto dos avisos que a aula já tem. **Avisa e nunca impede de publicar.**
- Antes de começar, a ferramenta confere o que já foi respondido e pergunta só o que falta. A resposta vai para o mesmo lugar da atividade.
- **Quem decide se a ferramenta está aberta é o servidor**, pela conclusão da aula que ele já guarda. A liberação fica registrada por pessoa e por curso, e não volta atrás. O endereço direto e a rota da ferramenta também respondem “ainda não abriu”.
- A resposta dada nas aulas continua sendo guardada antes de a ferramenta abrir.
- Se a aula escolhida sair do ar ou for apagada, ninguém fica preso: a ferramenta fica aberta e o admin avisa.
- As doze telas de atividade (as dez das aulas, “Antes de começar” e a escolha do fim da aula 2) são cadastradas como “Exploração interativa”, com o tipo “Atividade pronta da plataforma”. O pedido completo está em \`PROMPT-CODEX-dez-atividades.md\`.
- O filho não recebe nota, e a tela não promete resultado na escola.

## Para quem atende

- “Não sei por onde começar”: aula 1, até o mapa. Depois da aula 3, “O que eu digo agora?”.
- “Tenho dois filhos”: toque no nome do filho, no alto da atividade, e em “Acrescentar outro filho”. Cada um tem o próprio mapa e o próprio plano.
- “A ferramenta tá com cadeado”: ela abre quando a pessoa conclui a aula escrita no cartão. Confira se ela tocou em “Concluir aula”.
- “Ele não quis”: “Plano Telas Aliadas”, na página do curso, botão “Ele não quis”. A pessoa escolhe o que muda na próxima: a hora, o uso da tela ou o interesse.
- “Minha semana é toda corrida”: no plano, marque os dias como “Corrido”. Cada um recebe uma frase diferente.
- “Mudei de ideia sobre o que marquei”: “Fazer de novo” na atividade da aula. O plano acompanha.
- Relato de perigo com a criança: mande abrir “Aconteceu algo estranho” na hora.
`
writeFileSync(PASTA + 'FERRAMENTAS.md', md.replace(/\n{3,}/g, '\n\n')); console.log('FERRAMENTAS.md:', md.split('\n').length, 'linhas;', ATIV.length, 'atividades;', CASA.length, 'ferramentas')
if (/—|–|\bpais\b|Vivi/i.test(md)) console.log('palavra proibida:', md.match(/.{20}(—|–|\bpais\b|Vivi).{10}/i)[0])
