/** Escreve o FERRAMENTAS.md do curso com o mesmo texto do canvas. node gen/documento.mjs */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { REPO } from './base.mjs'; import { FOCO, REGUA, MEDE, ATIV, CASA, REUSO, FORA, TREINO } from './ferramentas.mjs'
const PASTA = `${REPO}docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/`
/* lê os roteiros: as falas de cada aula e o texto que hoje descreve a atividade */
const aulas = []; for (const a of readdirSync(PASTA).filter((x) => /^aulas-.*\.txt$/.test(x)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) for (const l of readFileSync(PASTA + a, 'utf8').split(/\r?\n/)) {
  if (l.startsWith('# ')) { const [t, , nome, texto] = l.slice(2).split('|'); aulas.push({ t, nome, texto, falas: [] }) } else if (/^\w@\w /.test(l)) aulas.at(-1).falas.push(l.split('|')[0].slice(4)) }
const falta = []
for (const f of ATIV) if (!aulas[f.n - 1].falas.some((t) => t.includes(f.deixa))) falta.push(`deixa da aula ${f.n}: ${f.deixa}`)
if (falta.length) { console.error('Não bate com o roteiro:\n' + falta.join('\n')); process.exit(1) }
const ficha = (f, titulo) => [`### ${titulo ?? f.nome}`, '', `- **Pra quê:** ${f.pra}`, f.uso && `- **Uso da tela:** ${f.uso}`, `- **A tela permite:** ${f.tela}`, `- **O filho exercita:** ${f.exercita}`, `- **Onde isso ajuda:** ${f.serve}`, f.caso && `- **O caso:** ${f.caso}`, `- **Onde:** ${f.onde}`, f.deixa && `- **Deixa no vídeo:** “${f.deixa.replace(/“/g, '‘').replace(/”/g, '’')}”`, `- **Quando:** ${f.quando}`, f.volta && `- **Quando voltar:** ${f.volta}`, f.evite && `- **Quando não usar:** ${f.evite}`, '- **Como:**', ...f.como.map((t, i) => `  ${i + 1}. ${t}`), `- **O que fica guardado:** ${f.fica}`, f.leva && `- **Pra onde vai:** ${f.leva}.`, f.base && `- **Do que é feita:** ${f.base}`, ''].filter((x) => x !== undefined && x !== false).join('\n')
const md = `# Onde, quando e como usar cada atividade e cada ferramenta

Guia de **Transformando o vilão em aliado**. Serve para quem grava, para quem programa e para quem atende a família. As telas estão na [proposta](../../../propostas/vilao-em-aliado-2026-12-30/README.md), que **aguarda aprovação**: nada daqui mudou no aplicativo ainda.

Este arquivo é gerado por \`docs/propostas/vilao-em-aliado-2026-12-30/gen/documento.mjs\`, a partir de \`gen/ferramentas.mjs\`. Para mudar um texto, mude lá e rode de novo. O gerador confere se as deixas continuam iguais às dos roteiros.

## O foco

**${FOCO}**

Tudo no curso gira em torno disso: aula, atividade, ferramenta e apostila. **Tempo de tela não é o assunto.** A aula 1 passa por ele de leve, e mais nada pergunta, mede ou aconselha sobre horário, limite ou hora de parar.

Cada item responde a quatro perguntas. Se não responder, sai:

${REGUA.map(([t, s], i) => `${i + 1}. **${t}** ${s}`).join('\n')}

Cada atividade tem **um propósito só**, traz um **caso que não está no vídeo** e fecha com o mesmo quadro: **a tela permitiu, ele exercitou, onde isso ajuda**. Depois vem uma coisa para fazer em casa. O gerador das telas reprova a que fechar sem esse quadro ou falar de tempo de tela.

## O que o curso promete e o que a gente mede

| O que o curso promete | A pergunta | Aulas | No começo | No fim | O que mostra que mudou |
|---|---|---|---|---|---|
${MEDE.map((m) => `| “${m.p}” | ${m.q} | ${m.aula} | ${m.antes} | ${m.depois} | ${m.muda} |`).join('\n')}

As quatro perguntas são sobre o adulto. A equipe vê só os números somados, sem nome, e nunca o texto escrito. O curso não promete nem mede nota na escola ou alguma habilidade do filho. A pergunta 1 não tem resposta certa, e a imagem ao lado não dá exemplo, para não induzir.

## Quem é o filho

O cadastro é o primeiro passo do mapa, na aula 1: **primeiro nome** (ou apelido), **menino ou menina** e **idade**. A partir daí, os textos falam do Theo ou da Lara, com “ele” ou “ela”, e todas as atividades e ferramentas mostram “Theo, 8 anos”. É nesse botão que a pessoa troca ou acrescenta outro filho. Quem já tem os filhos no Kids escolhe pelo nome e só responde se é menino ou menina, porque o Kids não guarda isso. Quem comprou só o curso não precisa de “Minha família”.

## As atividades das aulas

${ATIV.map((f) => ficha(f, `Aula ${f.n}. ${f.nome}`)).join('\n')}
## As quatro ferramentas para usar com o filho

Ficam na página do curso, entre o cabeçalho e as aulas, no mesmo lugar da prática do curso de finanças. Quem comprou só o curso usa todas. “Aconteceu algo estranho” fica ao lado das aulas: é o texto de segurança que o curso já tem, não uma ferramenta.

| Quando | Ferramenta |
|---|---|
${CASA.map((f) => `| ${f.quando} | ${f.nome} |`).join('\n')}
| Um desconhecido pediu foto, contato, dinheiro ou segredo | Aconteceu algo estranho |
| Tenho uma dúvida que o curso não respondeu | Travou em algum ponto? |

${CASA.map((f) => ficha(f)).join('\n')}
## Como entram no admin

As ferramentas já vêm prontas na plataforma, com os desenhos, os jogos e as 425 ideias dentro. Quem cadastra o curso só diz onde cada uma aparece. As telas estão na página 9 do canvas.

- **Na página do curso:** no admin, abra o curso e a aba “Ferramentas”. Ligue as que o curso usa, arraste para mudar a ordem e escreva o título. Embaixo fica a prévia. Vale assim que salvar.
- **Dentro de uma aula:** abra a aula, escolha a parte, toque em “Adicionar conteúdo” e em “Ferramenta do curso”. Depois escolha qual. Neste curso são duas: “Criar um jogo” na aula 5, parte 4, depois da atividade, e “Plano Telas Aliadas” na aula 10, na parte “O dia em que você não pode parar”.
- **É a mesma ferramenta nos dois lugares.** O jogo criado na aula 5 e o plano montado na aula 10 aparecem depois na página do curso.
- **Usar é escolha da pessoa.** A ferramenta não entra em “Para avançar”.
- **As atividades das aulas não mudam de cadastro:** continuam como “Exploração interativa”, dentro da aula.

## O que a gente já tem e reaproveita

| O que já existe | Onde entra | O que falta fazer |
|---|---|---|
${REUSO.map(([a, , b, c]) => `| ${a} | ${b} | ${c} |`).join('\n')}

## O que saiu da proposta, e por quê

${FORA.map(([t, s]) => `- **${t}.** ${s}`).join('\n')}

## O Jogo de Treino: no vídeo, na atividade e num curso próprio

Neste curso, a pessoa **usa** um jogo: responde três perguntas, e o jogo sai pronto pra jogar com o filho em cinco minutos. O quarto vídeo da aula 5 **mostra** que dá pra montar um: o Júlio faz o jogo com o avião do Dedé, com a marca da Família num canto e sem nome, preço ou convite na fala. Quem não assina tem os jogos de “Criar um jogo”, que mudam com o assunto, a habilidade, como ele tá hoje e a idade. **Ensinar a criar do começo** fica para um curso próprio, que vem depois deste.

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

- Na aula 10, a atividade que hoje se chama “${aulas[9].nome}” entra dentro do plano.

## Para quem programa

- O mapa, o nome, menino ou menina e a idade passam a chegar em todas as atividades. Hoje só o plano e o banco de ideias recebem o mapa.
- Todo texto que fala do filho tem a versão com “ele” e a versão com “ela”.
- As 425 ideias já estão revisadas em \`interesses.txt\`: o último campo diz o que a tela permite. \`ideias.ts\` lê o arquivo e faz a versão com “ela”; o sinal ~ marca o “ele” que não é o filho. “Onde isso ajuda” vem do texto por habilidade que já existe em \`mapa-interesses.js\`.
- A aula 1 ganha uma parte antes do primeiro vídeo (“Antes de começar”), e a aula 10, uma parte no fim (“Antes de ir”).
- As atividades rodam dentro da aula, sem internet e sem microfone. “Antes de começar”, “Antes de ir” e o plano ficam em telas da plataforma, por causa da voz, do texto guardado e do lembrete.
- Texto escrito pela pessoa precisa de campo próprio, de botão para apagar e de entrar na exclusão da conta.
- “Criar um jogo” usa o motor do Jogo de Treino, gerado por script com conferência, para não virar uma cópia que envelhece.
- As ferramentas do curso ficam num campo do curso (quais, em que ordem e o título), com uma lista fechada das que a plataforma tem. Serve para qualquer curso. Na aula, é um tipo de bloco novo, que guarda só qual ferramenta é. O arquivo da aula leva o bloco, e a importação aceita.
- O filho não recebe nota, e a tela não promete resultado na escola.

## Para quem atende

- “Não sei por onde começar”: aula 1, até o mapa. Depois, “Ideia pra agora”.
- “Tenho dois filhos”: toque no nome do filho, no alto da atividade, e em “Acrescentar outro filho”. Cada um tem o próprio mapa e o próprio plano.
- “Ele não quis”: “Plano Telas Aliadas”, na página do curso, opção “Não quis agora”. A resposta sugere outra hora ou outro assunto.
- “Mudei de ideia sobre o que marquei”: “Fazer de novo” na atividade da aula. O plano acompanha.
- Relato de perigo com a criança: mande abrir “Aconteceu algo estranho” na hora.
`
writeFileSync(PASTA + 'FERRAMENTAS.md', md.replace(/\n{3,}/g, '\n\n')); console.log('FERRAMENTAS.md:', md.split('\n').length, 'linhas;', ATIV.length, 'atividades;', CASA.length, 'ferramentas')
if (/—|–|\bpais\b|Vivi/i.test(md)) console.log('palavra proibida:', md.match(/.{20}(—|–|\bpais\b|Vivi).{10}/i)[0])
