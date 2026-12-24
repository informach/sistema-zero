/**
 * Os arquivos de produção dos vídeos da trilha de jogos do Explorador, tirados de
 * `faixa-explorador-cena-viva-videos.ts`. A forma do `cenas.json` e dos storyboards é a da Faísca.
 */
import {
  aulasDoCurso,
  CURSOS,
  type CursoExplorador,
  divisaoDoCurso,
  parteDoPasso,
  ponteDoPasso,
} from './faixa-explorador-cena-viva'
import { CLIPES, CURSO_DOS_VIDEOS, clipesDoCurso } from './faixa-explorador-cena-viva-videos'
import { cenasDosClipes, storyboardDe } from './faixa-faisca-cena-viva-producao'
import { duracaoEstimada } from './faixa-faisca-cena-viva-videos'
import { formatarJson } from './formatar-json'

/** O que a página mostra em cada vídeo: o recado do Zappy, a tarefa e a conferência. */
function naPagina(curso: CursoExplorador, parte: number) {
  if (parte === 1) return { recado: curso.ponteAbertura, tarefa: curso.jogoPronto.instrucoes }
  const i = curso.passos.findIndex((_, passo) => parteDoPasso(curso, passo) === parte)
  const passo = curso.passos[i]
  if (!passo) return { recado: curso.desenho!.ponte, tarefa: curso.desenho!.objetivo }
  return {
    recado: ponteDoPasso(curso, i),
    tarefa: passo.objetivo,
    confere: passo.objetivos.filter((o) => !o.optional).map((o) => o.label),
    extra: passo.objetivos.filter((o) => o.optional).map((o) => o.label),
    quiz: passo.quiz,
  }
}

export function roteiroDoCurso(curso: CursoExplorador): string {
  const partes = clipesDoCurso(curso.slug).map((clipe) => {
    const pagina = naPagina(curso, clipe.parte)
    const tela = clipe.linhas
      .map(
        (linha) =>
          `No "${linha.ancora}", ${linha.imagem.charAt(0).toLowerCase()}${linha.imagem.slice(1)}`,
      )
      .join(' ')
    const notas = [
      `**Na tela.** ${tela}`,
      `**Recado do Zappy na página.** ${pagina.recado}`,
      `**Na aula.** ${pagina.tarefa}`,
      ...(pagina.confere ? [`**O que o Estúdio confere.** ${pagina.confere.join(' ')}`] : []),
      ...(pagina.extra?.length ? [`**Desafio extra, opcional.** ${pagina.extra.join(' ')}`] : []),
      ...(pagina.quiz
        ? [
            `**Depois, o quiz ilustrado.** ${pagina.quiz.titulo} Zappy: ${pagina.quiz.fala} Pergunta: ${pagina.quiz.pergunta} Depois da resposta: ${pagina.quiz.explicacao}`,
          ]
        : []),
    ]
    return `## ${clipe.titulo}\n\n${clipe.id}\n\n${clipe.fala}\n\n${notas.join('\n\n')}\n`
  })
  return `# ${curso.titulo}

${divisaoDoCurso(curso)} Cada vídeo termina na vez da criança. Gerado por \`gerar-faixa-explorador-cena-viva.ts\`; não editar à mão.

${partes.join('\n')}
## Para observar

- ${curso.comoObservar}.
- Longe da tela: ${curso.foraDaTela}
`
}

const minutos = (segundos: number) =>
  `${Math.floor(segundos / 60)} min ${String(segundos % 60).padStart(2, '0')} s`

/** O tempo de um curso, com os 3 s entre as partes de cada aula. */
export function tempoDoCurso(curso: CursoExplorador): number {
  const clipes = clipesDoCurso(curso.slug)
  return (
    clipes.reduce((s, c) => s + duracaoEstimada(c), 0) +
    3 * (clipes.length - aulasDoCurso(curso).length)
  )
}

/** As tabelas dos dois READMEs, com os números de agora. */
export function tabelaDosVideos(): string {
  const linhas = CURSOS.map(
    (c) =>
      `| ${c.item} | ${c.titulo} | ${c.ideia} | ${clipesDoCurso(c.slug).length} | ${minutos(tempoDoCurso(c))} | [storyboard](${c.slug}.storyboard.md) |`,
  )
  const total = CURSOS.reduce((s, c) => s + tempoDoCurso(c), 0)
  return `| Ordem | Curso | A ideia | Vídeos | Tempo estimado | Storyboard |
| --- | --- | --- | --- | --- | --- |
${linhas.join('\n')}
| | **Total** | | **${CLIPES.length}** | **${minutos(total)}** | |`
}

export function tabelaDosCursos(): string {
  return `| Ordem | Curso | O que a criança faz | Blocos novos | Novo depois da Faísca | Aulas | Vídeos |
| --- | --- | --- | --- | --- | --- | --- |
${CURSOS.map(
  (c) =>
    `| ${c.item} | [${c.titulo}](${c.slug}/README.md) | ${c.oQueFaz} | ${c.blocosNovos} | ${c.novidade} | ${aulasDoCurso(c).length} | ${clipesDoCurso(c.slug).length} |`,
).join('\n')}`
}

/** A porta de entrada da trilha, com os números de agora. */
function readmeDaTrilha(): string {
  const aulas = CURSOS.reduce((s, c) => s + aulasDoCurso(c).length, 0)
  const quizzes = CURSOS.flatMap((c) => c.passos).filter((p) => p.quiz).length
  return `# Criação de Jogos do Explorador

Criar jogos curtos com uma regra e um final, para 7 e 8 anos. São ${CURSOS.length} cursos, ${aulas} aulas, ${CLIPES.length} vídeos e ${quizzes} quizzes ilustrados.

A trilha serve a quem começa hoje, sem saber nada, e a quem veio da [Faísca](../../faisca/criacao-de-jogos/README.md):

- **Do zero.** A mesa começa vazia, cada bloco é apresentado na primeira vez e todas as ideias da Faísca aparecem aqui.
- **Com novidade.** Os cursos 1 e 2 são primeiros passos. Do 3 em diante, todo curso ensina algo que a Faísca não ensinou.
- **Com desafio extra.** Cada curso tem um desafio opcional para quem já tem prática. Ele nunca segura a aula.
- **Com Ouvir.** A pergunta, os recados, os objetivos e o envio têm o botão Ouvir. Segurar um bloco também diz o que ele faz.

${tabelaDosCursos()}

- Na pasta de cada curso: os manifestos das aulas, os módulos, os blocos liberados e o projeto do Estúdio, no começo e pronto.
- [roteiros/](roteiros/): o que a Helena fala e o que aparece na tela, parte por parte.
- [producao-flat2d/](producao-flat2d/README.md): storyboards, câmera e o que falta para gravar.
- [vozes/](vozes/): as falas para o ElevenLabs, uma lista por pessoa.
- [trilha.json](trilha.json): a ordem dos cursos no Admin.
- [Alinhamento](producao-flat2d/ALINHAMENTO.md) com o Guia de Perfis e a BNCC, e a [revisão](producao-flat2d/REVIEW.md) que deu forma à trilha.

## Importação do desenho

Na primeira aula de **Meu jogo de explorador**, crie o bloco do Pinta e confirme o modelo didático completo da folha vetorial em branco antes da primeira importação. O modelo usa o nome \`meu-heroi\`, com 64 × 64 e uma animação vazia. Use a importação com preservação para manter o arquivo privado verificado pelo Admin. A referência parcial do manifesto não substitui essa confirmação.

A criança envia o desenho na segunda parte. No fechamento, ela testa o personagem no Estúdio e precisa fazê-lo andar ao toque. Na segunda aula, ela continua o mesmo jogo e entrega o projeto.

Os arquivos saem de \`docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts\`. Mude a fonte e rode o gerador.

[Voltar para o Explorador](../README.md)
`
}

function readmeDaProducao(): string {
  const planos = CLIPES.reduce((s, c) => s + c.linhas.length, 0)
  return `# Criação de Jogos · Explorador · produção em flat 2D

Os oito roteiros foram reescritos em 24/12/2026, com tudo explicado passo a passo. **Os vídeos de O robô explorador e da aula 1 de Cadê o pássaro? são anteriores a essa revisão e precisam ser regravados.** O resto da trilha espera a gravação. Aqui está tudo o que ela pede: ${CLIPES.length} clipes em ${planos} planos, com o tempo estimado pela fala. Comece pelo [guia de produção e revisão](../../../../../scripts/cursos/estudio/REVISAO-DAS-AULAS.md) e pelo [contrato de storyboard](../../../../propostas/aulas-animadas-2026-12-21/STORYBOARD-EDISVG.md).

${tabelaDosVideos()}

No estúdio de vídeo os oito formam um curso só, \`${CURSO_DOS_VIDEOS}\`, com o número de produção na ordem da tabela. Entregue um MP4 por aula, com 3 s entre as partes.

## O que vale em todos os vídeos

- **Abertura:** a Helena se apresenta, o Zappy fala uma frase com a voz dele e o jogo pronto roda na tela. A abertura só promete o que o jogo daquele curso faz.
- **Mesa vazia:** nenhum bloco vem pronto. O palco mostra como está antes e como fica depois de cada bloco.
- **Gavetas à vista:** no Estúdio do Explorador elas ficam na coluna da esquerda, com a figura e o nome embaixo, sempre no mesmo lugar. A fala diz a cor e a figura da gaveta e, depois, o desenho e o nome do bloco.
- **A receita de cada bloco:** onde ele mora, como é, o que faz e o que mudou na mesa, com um gesto por frase e no máximo um bloco nunca visto por parte. Está nas [Diretrizes](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md#a-receita-para-explicar-um-bloco-direção-de-24122026).
- **Direção:** a fala, a seta e o movimento dizem a mesma coisa. Quem demonstra dá um passo, para, e só então dá o próximo.
- **Mudar alguém de lugar** pede o jogo parado: primeiro Começo, o botão azul, depois o dedo no personagem.
- **Ritmo:** a fala segue normal, e a aula vai com calma. Depois de cada passo a fala para (*Tempo de ver*): a mão chega devagar, toca, e o resultado fica na tela antes do próximo passo. Abrir a gaveta e tocar no bloco são dois passos. Nunca mostre o passo seguinte com o anterior ainda acontecendo.
- **Pausas:** a pergunta termina, vem o silêncio, e só depois a resposta aparece. Na pausa de brincar, os personagens fazem o gesto junto com a criança.
- **Botões:** Verificar projeto fica à direita na faixa Objetivos do projeto, embaixo do editor. Enviar meu projeto fica na barra de cima, ao lado de Reduzir. Eles nunca aparecem soltos.
- **Quiz:** não tem vídeo. A página faz a pergunta, com o programa desenhado e uma figura por resposta.

## Personagens

- **Helena:** a professora, com o crachá à vista.
- **Zappy:** voz própria, uma frase por aparição. A Helena responde pelo nome.
- **Dedé:** moletom azul-marinho com estrela, jeans, tênis vermelho e óculos. Em O robô explorador ele tem 12 anos (\`dede-inventor\`): camisa vermelha aberta sobre camiseta azul-marinho.
- **Debinha:** blusa rosa de manga comprida, jardineira jeans, presilha rosa e tênis branco de cadarço rosa.
- As crianças são cerca de 8% mais altas que na Faísca. Quem fala é a Helena; o Dedé ou a Debinha diz uma frase curta, no máximo uma vez por aula.

## Tela

1920 × 1080, 30 fps. Tudo o que importa fica entre x 84 e 1836 e entre y 92 e 1008.

## O Estúdio vai mudar de desenho

O design system da plataforma (24/12/2026, \`docs/propostas/padrao-plataforma-2026-12-24\`) prevê outra tela para o Estúdio do Explorador. **Confira se ela já está pronta no app antes de gravar voz ou vídeo.** Os roteiros descrevem a tela pela cor, pelo desenho e pelo lugar, então a voz também muda. O que a proposta mostra de diferente:

| Hoje, nos roteiros | Na proposta |
| --- | --- |
| Rodar: botão verde com a bandeira, em cima do jogo | Botão azul com a bandeira e a palavra, embaixo do jogo |
| Começo: botão azul com a setinha que volta | Botão branco, com a palavra azul |
| Gaveta Mover: uma seta | Quatro setas em cruz |
| Bloco Andar: duas pegadas | Só a palavra, a seta e o número |
| Bloco do som: Som, com o alto-falante | Tocar, com a nota musical |
| Verificar projeto: botão azul | Botão verde |

Quando a tela nova estiver no app: capture de novo as peças, acerte essas frases nos oito cursos, regrave só as partes que mudaram e siga para o vídeo.

## Antes de gravar cada curso

Repita esta conferência a cada curso, mesmo que ele já tenha passado antes. Ajuste o que precisar na fonte **antes** da voz e do vídeo. Os critérios (artes, jogo, passo a passo, didática, simplicidade e ritmo) estão nas [Diretrizes](../../../../aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md#conferir-tudo-antes-de-gravar-e-o-ritmo-do-vídeo-direção-de-24122026).

1. Leia o roteiro inteiro com o jogo aberto. O jogo pronto da primeira parte faz o que a aula ensina: mesmos lugares, direções e números.
2. Rode os três testes da seção Conferir só com o curso da vez e olhe as fotos: a trilha, os toques no Estúdio e o jogo pronto no player.
3. Faça no player cada parte, o quiz (uma resposta errada e a certa), o desafio extra e o envio.
4. Tire das falas e dos recados o que ensina a operar a ferramenta, como expandir o Estúdio ou arrastar a mesa. Isso fica nos tutoriais "Como fazer". O vídeo já abre no Estúdio grande.

## Como gravar o próximo curso

A gravação de O robô explorador é o modelo **técnico** (arte, câmera e mão); as falas e o exemplo do Dedé seguem o roteiro novo. Todos os comandos partem da raiz.

1. Tela do editor: suba o player com \`PORT=5209 bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts\`. Depois, \`captura-explorador.mjs\` extrai as gavetas, os blocos, os menus, o palco e as janelas, e \`arte_explorador.py\` grava as peças SVG e as medidas (\`explorador-medidas.json\`).
2. Grave as falas de [vozes](../vozes/) e alinhe cada tomada com \`alinha.py\`, com um corte em cada pausa e com \`--soltar\`, que devolve à palavra o som que o alinhador marcou como silêncio (sem ele a boca fecha antes da hora). Confira o "Oi!" do começo: se ele sair com menos de 0,2 s, corte a tomada logo depois dele.
3. Receita: parta de \`receita_robo_explorador.py\`, com a arte só daquele curso em um arquivo próprio, como \`arte_robo_explorador.py\`. Em \`receita_cade_passaro.py\` está o modelo do ritmo com calma: cada passo espera o tempo de ver, e a câmera e a mão só andam nele com \`junto\`. O EdiSVG aceita até 2.000 objetos por projeto e 4.000 vértices por traçado.
4. Monte e renderize com \`producao.ts\`. Una com \`bun scripts/cursos/estudio/entregar-cena-viva.ts <curso> <aula>\`, que junta só os vídeos daquela aula e pula as partes que são quiz. Reveja o MP4 com \`cortes.py\` e \`revisar-camera.ts\`.
5. Escreva o teste dos toques, como em \`robo-explorador-producao.test.ts\` e \`cade-passaro-producao.test.ts\`: cada toque cai dentro do controle que a fala cita.

## Conferir

\`\`\`bash
bun docs/aulas-interativas-tecnico/qa/gerar-faixa-explorador-cena-viva.ts     # regrava tudo e confere as falas
bun test docs/aulas-interativas-tecnico/qa/faixa-explorador-cena-viva.test.ts
bun test docs/aulas-interativas-tecnico/qa/falas-explorador/receita-dos-blocos.test.ts     # a receita de cada bloco
\`\`\`

O teste dos toques monta cada parte no Estúdio de verdade, só com o que a fala manda, e confere os objetivos. Divida em dois grupos de quatro cursos para levar cerca de um minuto cada:

\`\`\`bash
bun run --cwd packages/studio dev -- --port 5193 --host 127.0.0.1 --strictPort
bun scripts/cursos/estudio/conferir-passos-explorador.ts o-robo-explorador cade-o-passaro
\`\`\`

O terceiro joga o jogo pronto no player da aula, com os toques que a primeira parte manda, e guarda as fotos:

\`\`\`bash
PORT=5209 bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
node scripts/cursos/estudio/conferir-jogos-prontos.mjs o-robo-explorador cade-o-passaro
\`\`\`
`
}

/** Os arquivos de produção, a partir da pasta da trilha. */
export function arquivosDeProducao(): Record<string, string> {
  return {
    'README.md': readmeDaTrilha(),
    'producao-flat2d/README.md': readmeDaProducao(),
    'producao-flat2d/cenas.json': formatarJson(cenasDosClipes(CURSO_DOS_VIDEOS, CLIPES)),
    'vozes/helena-videos.elevenlabs.txt': `${CLIPES.map((c) => c.fala).join('\n\n[long pause]\n\n')}\n`,
    ...Object.fromEntries(
      CURSOS.flatMap((curso) => [
        [`roteiros/${curso.slug}.md`, roteiroDoCurso(curso)],
        [
          `producao-flat2d/${curso.slug}.storyboard.md`,
          storyboardDe(curso, clipesDoCurso(curso.slug), 'gerar-faixa-explorador-cena-viva.ts'),
        ],
      ]),
    ),
  }
}
