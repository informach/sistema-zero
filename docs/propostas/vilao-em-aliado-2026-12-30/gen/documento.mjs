/** Escreve o FERRAMENTAS.md do curso com o mesmo texto do canvas. node gen/documento.mjs */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { REPO } from './base.mjs'; import { ATIV, AULA, CASA, RESULT, SITUACAO, PAUSAS } from './ferramentas.mjs'
const PASTA = `${REPO}docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/`
/* lê os roteiros: aulas, partes, perguntas e a última fala de cada aula */
const aulas = []; for (const a of readdirSync(PASTA).filter((x) => /^aulas-.*\.txt$/.test(x)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) for (const l of readFileSync(PASTA + a, 'utf8').split(/\r?\n/)) {
  if (l.startsWith('# ')) aulas.push({ t: l.slice(2).split('|')[0], partes: [], perg: [], falas: [] }); else if (l.startsWith('## ')) aulas.at(-1).partes.push(l.slice(3).split('|')[0]); else if (/^\?\d@/.test(l)) aulas.at(-1).perg.push({ p: aulas.at(-1).partes.length, t: l.split('|')[0].replace(/^\?\d@\w /, '') }); if (/^\w@\w /.test(l)) aulas.at(-1).falas.push(l.split('|')[0].slice(4)) }
const falta = []
for (const x of PAUSAS) if (!aulas[x.a - 1].perg.some((q) => q.p === x.p && q.t.includes(x.fala))) falta.push(`pausa: aula ${x.a} parte ${x.p}: ${x.fala}`)
for (const f of ATIV) if (!aulas[f.n - 1].falas.some((t) => t.includes(f.deixa))) falta.push(`deixa da aula ${f.n}: ${f.deixa}`)
if (falta.length) { console.error('Não bate com o roteiro:\n' + falta.join('\n')); process.exit(1) }
const ficha = (f, titulo) => [`### ${titulo ?? f.nome}`, '', `- **Onde:** ${f.onde}`, f.deixa && `- **Deixa no vídeo:** “${f.deixa.replace(/“/g, '‘').replace(/”/g, '’')}”`, `- **Quando:** ${f.quando}`, f.volta && `- **Quando voltar:** ${f.volta}`, f.evite && `- **Quando não usar:** ${f.evite}`, '- **Como:**', ...f.como.map((t, i) => `  ${i + 1}. ${t}`), f.fica && `- **O que fica guardado:** ${f.fica}`, f.tec && `- **O que só a tela faz:** ${f.tec}`, `- **Situação:** ${SITUACAO[f.est]}.`, ''].filter((x) => x !== undefined && x !== false).join('\n')
const total = aulas.reduce((s, a) => s + a.perg.length, 0)
const md = `# Onde, quando e como usar cada ferramenta

Guia das atividades e dos recursos de tecnologia de **Transformando o vilão em aliado**. Serve para quem grava, para quem programa e para quem atende a família. As telas estão na [proposta](../../../propostas/vilao-em-aliado-2026-12-30/README.md).

Este arquivo é gerado por \`docs/propostas/vilao-em-aliado-2026-12-30/gen/documento.mjs\`, a partir de \`gen/ferramentas.mjs\`. Para mudar um texto, mude lá e rode de novo. O gerador confere se as deixas e as perguntas continuam iguais às dos roteiros.

**Situação.** “${SITUACAO.muda}”: a atividade ou o recurso já existe e ganha a versão da proposta. “${SITUACAO.nova}”: o sistema ainda não tem. Tudo depende da aprovação da proposta.

## Qual ferramenta usar

| O que está acontecendo | Ferramenta |
|---|---|
${CASA.map((f) => `| ${f.sit} | ${f.nome} |`).join('\n')}
| Quero lembrar da frase no dia certo | Lembrete do plano |
| Outra pessoa vai ficar com ele | Mandar pra quem cuida comigo |
| Quero ver se alguma coisa mudou | O que mudou por aqui |

## As atividades das aulas

Toda atividade fica na última parte da aula e segue o mesmo caminho: **Experimente**, **O que entrou em ação** e **Com o seu filho**. O vídeo termina na deixa e a tela seguinte já é a ferramenta.

${ATIV.map((f) => ficha(f, `Aula ${f.n}. ${f.nome}`)).join('\n')}
## Durante o vídeo e no fim da aula

${AULA.map((f) => ficha(f)).join('\n')}
### As ${PAUSAS.length} perguntas que param o vídeo

Os roteiros têm ${total} perguntas com espera. Estas ${PAUSAS.length} viram pausa com resposta na tela. As outras continuam só faladas, porque pedem uma lembrança da pessoa ou porque a atividade da aula já repete a cena. Nenhuma resposta vale nota.

| Aula | Parte | Pergunta na tela | Respostas | Botão |
|---|---|---|---|---|
${PAUSAS.map((x) => `| ${x.a} | ${x.p}. ${aulas[x.a - 1].partes[x.p - 1]} | ${x.q} | ${x.op.join(' / ')} | ${x.b} |`).join('\n')}

## Para usar em casa

Ficam na página do curso, na aba “Para usar em casa”. A pessoa abre pela situação, sem precisar saber o nome da ferramenta. Quem comprou só o curso usa todas.

${CASA.map((f) => ficha(f)).join('\n')}
## Depois do curso

${RESULT.map((f) => ficha(f)).join('\n')}
## Para quem grava

- Termine a última fala na deixa, sem explicar botões nem antecipar o resultado da atividade.
- Nas ${PAUSAS.length} perguntas da tabela, grave a mesma espera do roteiro. O aplicativo para o vídeo nesse ponto, e quem só assiste não percebe diferença.
- Não cite as ferramentas novas antes de elas existirem. O roteiro de hoje já funciona sem elas.
- Mudou a deixa ou a pergunta no roteiro, rode o gerador. Ele avisa o que deixou de bater.

## Para quem programa

- A criança aparece pelo símbolo que a pessoa escolheu. Não peça nome nem foto.
- As atividades rodam dentro da aula, sem internet e sem microfone. Voz, lembrete, link e Zappy ficam nas telas da plataforma.
- Hoje o curso guarda só as opções marcadas. “Contar como foi” e a frase do plano passam a guardar texto escrito pela pessoa: precisam de campo próprio, de botão para apagar e de entrar na exclusão da conta.
- “Me ajuda com um momento” usa só o conteúdo do curso, tem limite por semana, não dá diagnóstico e leva para “Aconteceu algo estranho” quando o relato fala de perigo.
- O link do jogo leva só as escolhas do jogo. O link do plano pode ser desligado por quem mandou.
- O filho não recebe nota, e a tela não promete resultado na escola.

## Para quem atende

- “Não sei por onde começar”: aula 1, até o mapa. Depois, “Ideia pra agora”.
- “Ele não quis”: “Contar como foi”, opção “Hoje ele não quis”. A resposta sugere outra hora ou outro assunto.
- “Mudei de ideia sobre o que marquei”: “Fazer de novo” na atividade da aula. O plano se refaz.
- Relato de perigo com a criança: mande abrir “Aconteceu algo estranho” na hora.
`
writeFileSync(PASTA + 'FERRAMENTAS.md', md.replace(/\n{3,}/g, '\n\n')); console.log('FERRAMENTAS.md:', md.split('\n').length, 'linhas;', PAUSAS.length, 'de', total, 'perguntas;', ATIV.length + AULA.length + CASA.length + RESULT.length, 'ferramentas')
if (/—|–|\bpais\b|Vivi/i.test(md)) console.log('palavra proibida:', md.match(/.{20}(—|–|\bpais\b|Vivi).{10}/i)[0])
