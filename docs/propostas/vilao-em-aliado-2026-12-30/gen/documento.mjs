/** Escreve o FERRAMENTAS.md do curso com o mesmo texto do canvas. node gen/documento.mjs */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { REPO } from './base.mjs'; import { MEDE, ATIV, CASA, SITUACAO, REUSO, FORA, TREINO } from './ferramentas.mjs'
const PASTA = `${REPO}docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/`
/* lê os roteiros: as falas de cada aula e o texto que hoje descreve a atividade */
const aulas = []; for (const a of readdirSync(PASTA).filter((x) => /^aulas-.*\.txt$/.test(x)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) for (const l of readFileSync(PASTA + a, 'utf8').split(/\r?\n/)) {
  if (l.startsWith('# ')) { const [t, , nome, texto] = l.slice(2).split('|'); aulas.push({ t, nome, texto, falas: [] }) } else if (/^\w@\w /.test(l)) aulas.at(-1).falas.push(l.split('|')[0].slice(4)) }
const falta = []
for (const f of ATIV) if (!aulas[f.n - 1].falas.some((t) => t.includes(f.deixa))) falta.push(`deixa da aula ${f.n}: ${f.deixa}`)
if (falta.length) { console.error('Não bate com o roteiro:\n' + falta.join('\n')); process.exit(1) }
const ficha = (f, titulo) => [`### ${titulo ?? f.nome}`, '', `- **Pra quê:** ${f.pra}`, f.caso && `- **O caso:** ${f.caso}`, `- **Onde:** ${f.onde}`, f.deixa && `- **Deixa no vídeo:** “${f.deixa.replace(/“/g, '‘').replace(/”/g, '’')}”`, `- **Quando:** ${f.quando}`, f.volta && `- **Quando voltar:** ${f.volta}`, f.evite && `- **Quando não usar:** ${f.evite}`, '- **Como:**', ...f.como.map((t, i) => `  ${i + 1}. ${t}`), `- **O que fica guardado:** ${f.fica}`, f.leva && `- **Pra onde vai:** ${f.leva}.`, f.base && `- **Do que é feita:** ${f.base}`, ''].filter((x) => x !== undefined && x !== false).join('\n')
const md = `# Onde, quando e como usar cada atividade e cada ferramenta

Guia de **Transformando o vilão em aliado**. Serve para quem grava, para quem programa e para quem atende a família. As telas estão na [proposta](../../../propostas/vilao-em-aliado-2026-12-30/README.md), que **aguarda aprovação**: nada daqui mudou no aplicativo ainda.

Este arquivo é gerado por \`docs/propostas/vilao-em-aliado-2026-12-30/gen/documento.mjs\`, a partir de \`gen/ferramentas.mjs\`. Para mudar um texto, mude lá e rode de novo. O gerador confere se as deixas continuam iguais às dos roteiros.

## O critério

O curso muda o adulto: ele chega preocupado com a tela e sai sabendo usar o interesse do filho. Uma atividade ou ferramenta só fica se ajudar nisso. Cada uma tem **um propósito só**, traz um **caso que não está no vídeo** e termina com **uma coisa para fazer em casa**.

## O que o curso promete e o que a gente mede

| O que o curso promete | A pergunta | Aulas | No começo | No fim | O que mostra que mudou |
|---|---|---|---|---|---|
${MEDE.map((m) => `| “${m.p}” | ${m.q} | ${m.aula} | ${m.antes} | ${m.depois} | ${m.muda} |`).join('\n')}

As quatro perguntas são sobre o adulto. A equipe vê só os números somados, sem nome, e nunca o texto escrito. O curso não promete nem mede nota na escola, menos tempo de tela ou alguma habilidade do filho.

## Quem é o filho

O cadastro é o primeiro passo do mapa, na aula 1: a idade e um desenho. A partir daí, todas as atividades e ferramentas mostram “Seu filho, 8 anos” com esse desenho, e é nesse botão que a pessoa troca ou acrescenta outro filho. O nome não é pedido. Quem já tem os filhos no Kids escolhe pelo nome. Quem comprou só o curso não precisa de “Minha família”.

## As atividades das aulas

${ATIV.map((f) => ficha(f, `Aula ${f.n}. ${f.nome}`)).join('\n')}
## As quatro ferramentas para usar com o filho

Ficam na página do curso, entre o cabeçalho e as aulas, no mesmo lugar da prática do curso de finanças. Quem comprou só o curso usa todas. “Aconteceu algo estranho” fica ao lado das aulas: é o texto de segurança que o curso já tem, não uma ferramenta.

| O que está acontecendo | Ferramenta |
|---|---|
${CASA.map((f) => `| ${f.quando} | ${f.nome} |`).join('\n')}
| Um desconhecido pediu foto, contato, dinheiro ou segredo | Aconteceu algo estranho |
| Tenho uma dúvida que o curso não respondeu | Travou em algum ponto? |

${CASA.map((f) => ficha(f)).join('\n')}
## O que a gente já tem e reaproveita

| O que já existe | Onde entra | O que falta fazer |
|---|---|---|
${REUSO.map(([a, , b, c]) => `| ${a} | ${b} | ${c} |`).join('\n')}

## O que saiu da proposta, e por quê

${FORA.map(([t, s]) => `- **${t}.** ${s}`).join('\n')}

## O Jogo de Treino: aqui e num curso à parte

Neste curso, a pessoa **usa** um jogo: escolhe por cartões e joga com o filho em cinco minutos. **Ensinar a criar** pede um curso à parte. Uma aula daqui sobre isso iria contra a promessa de ajudar sem dominar tecnologia, tiraria espaço do plano e travaria para quem comprou só este curso, que não tem o Estúdio aberto.

Esboço do curso “Crie jogos pro seu filho”:

${TREINO.map(([t, , c, s], i) => `${i + 1}. **${t}.** ${c}${/[?!.]$/.test(c) ? '' : '.'} ${s}`).join('\n')}

Esse curso precisa de duas liberações: o Estúdio aberto na conta do adulto que comprou e o bloco do Estúdio aceito em curso para adulto.

## Para quem grava

- As falas dos roteiros não mudam. A última fala de cada aula já chama a atividade pelo nome.
- Não explique botões nem antecipe o resultado da atividade.
- O texto que aparece embaixo do nome da atividade muda **quando a atividade nova entrar no ar**, não antes:

| Aula | Texto de hoje | Texto novo |
|---|---|---|
${ATIV.map((f) => `| ${f.n}. ${f.nome} | ${aulas[f.n - 1].texto} | ${f.texto} |`).join('\n')}

- Na aula 10, a atividade que hoje se chama “${aulas[9].nome}” entra dentro do plano.

## Para quem programa

- O mapa e a idade passam a chegar em todas as atividades. Hoje só o plano recebe.
- A aula 1 ganha uma parte antes do primeiro vídeo (“Antes de começar”), e a aula 10, uma parte no fim (“Antes de ir”).
- As atividades rodam dentro da aula, sem internet e sem microfone. “Antes de começar”, “Antes de ir” e o plano ficam em telas da plataforma, por causa da voz, do texto guardado e do lembrete.
- Texto escrito pela pessoa precisa de campo próprio, de botão para apagar e de entrar na exclusão da conta.
- “Criar um jogo” usa o motor do Jogo de Treino, gerado por script com conferência, para não virar uma cópia que envelhece.
- O filho não recebe nota, e a tela não promete resultado na escola.

## Para quem atende

- “Não sei por onde começar”: aula 1, até o mapa. Depois, “Ideia pra agora”.
- “Tenho dois filhos”: toque em “Seu filho, 8 anos” e em “Acrescentar outro filho”. Cada um tem o próprio mapa e o próprio plano.
- “Ele não quis”: “Meu plano”, opção “Não quis agora”. A resposta sugere outra hora ou outro assunto.
- “Mudei de ideia sobre o que marquei”: “Fazer de novo” na atividade da aula. O plano acompanha.
- Relato de perigo com a criança: mande abrir “Aconteceu algo estranho” na hora.
`
writeFileSync(PASTA + 'FERRAMENTAS.md', md.replace(/\n{3,}/g, '\n\n')); console.log('FERRAMENTAS.md:', md.split('\n').length, 'linhas;', ATIV.length, 'atividades;', CASA.length, 'ferramentas')
if (/—|–|\bpais\b|Vivi/i.test(md)) console.log('palavra proibida:', md.match(/.{20}(—|–|\bpais\b|Vivi).{10}/i)[0])
