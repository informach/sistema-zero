/** Autoria local do extra "A Tartaruga" (Construtor). Importação, gravação e publicação são etapas à parte. */
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { isLearningManifest, type LearningManifest } from '../../../packages/core/src/learning'
import {
  LEARNING_IMPORT_BODY_MAX_BYTES,
  learningImportBodyBytes,
} from '../../../packages/core/src/learning/authoring-manifest-projection'
import type { StudioProjectExamples } from '../../../packages/core/src/learning/studio-project-examples'
import { isStudioAuthoringProject } from '../../../packages/core/src/studio/authoring-project'
import { avatarDaAula } from './avatares-video'
import { falaDaParte, itensDosMateriais, videoPlanejado } from './faisca-comum'
import { formatarJson } from './formatar-json'
import { derivadosDeVoz } from './gerar-falas-elevenlabs'
import { gravarArquivo } from './gravar-arquivo'
import {
  extrairPartesElevenLabs,
  renderizarClipe,
  sincronizarRecadosNaPagina,
} from './roteiro-elevenlabs'
import { tartarugaAjuda, tartarugaAulas } from './tartaruga-conteudo'
import { TARTARUGA_CHECKS } from './tartaruga-criterios'
import {
  DEMONSTRACAO_DO_SPINNER,
  PALETA_DA_TARTARUGA,
  PROJETOS_DA_TARTARUGA,
  projetoDemonstracaoDoSpinner,
  projetoTartaruga,
  TARTARUGA_CURSO,
  TARTARUGA_PASTA,
  TARTARUGA_PREFIXO,
} from './tartaruga-projeto'

const dir = resolve(import.meta.dirname, '../../aulas-interativas', TARTARUGA_PASTA)
mkdirSync(dir, { recursive: true })
// No formato da CI (biome ci).
const write = (name: string, v: string | object) =>
  gravarArquivo(resolve(dir, name), typeof v === 'string' ? v : formatarJson(v))

const CURSO = 'A Tartaruga'
const nomeDaAula = (slug: string) => `${TARTARUGA_PREFIXO}-${slug}`

// ── Passo a passo (versão textual) ───────────────────────────────────────────
const aulaDoPasso = (aula: string) => (aula === 'aula-1' ? 'Aula 1' : 'Aula 2')
const help = `# Passo a passo do projeto: ${CURSO}\n\nExtra do Construtor. Aqui estão as montagens das duas aulas: ler e mudar a estrela da tartaruga e montar o seu spinner, nos blocos com o código Python junto. Você pode consultar quantas vezes quiser.\n\n${tartarugaAjuda
  .map(
    (h, i) =>
      `## ${i + 1}. ${h.title} (${aulaDoPasso(h.aula)})\n\n**Relembre:** ${h.idea}\n\n${h.steps.map((s, n) => `${n + 1}. ${s}`).join('\n')}\n\n**Teste:** ${h.test}\n\n**Se não funcionar:** ${h.correction}`,
  )
  .join(
    '\n\n',
  )}\n\n## Entrega\n\nEm cada aula, rode o desenho e clique em Verificar projeto. Corrija o que faltar, clique em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, siga para a próxima parte ou clique em Concluir aula.\n`
write('passo-a-passo.md', help)

const exemplo = (aula: number, n: number) =>
  `7a27a2a0-0000-4000-800${aula}-${String(n).padStart(12, '0')}`

for (const [index, aula] of tartarugaAulas.entries()) {
  const nome = nomeDaAula(aula.slug)
  const roteiro = `${nome}.roteiro.md`
  const inicial = projetoTartaruga(aula.slug, 'inicio')
  const gabarito = projetoTartaruga(aula.slug, 'gabarito')
  for (const [qual, projeto] of [
    ['inicial', inicial],
    ['gabarito', gabarito],
  ] as const)
    if (!isStudioAuthoringProject(projeto)) throw Error(`Projeto inválido: ${aula.slug} ${qual}`)
  const entrega = aula.trechos.find((t) => t.kind === 'delivery')
  if (!entrega) throw Error(`${aula.slug}: sem parte de entrega`)
  const examples: StudioProjectExamples['examples'] = {
    [exemplo(index + 1, 1)]: inicial as StudioProjectExamples['examples'][string],
    [exemplo(index + 1, 2)]: gabarito as StudioProjectExamples['examples'][string],
  }

  const sections: LearningManifest['sections'] = []
  const blocks: LearningManifest['blocks'] = []
  for (const t of aula.trechos) {
    if (t.kind === 'quiz') {
      blocks.push(
        { key: `ponte-${t.key}`, content: { kind: 'dialogue', pose: 'thinking', text: t.ponte } },
        { key: `quiz-${t.key}`, content: { kind: 'quiz', ...aula.quiz } },
      )
      sections.push({
        key: t.key,
        title: t.title,
        // O quiz da Aula 1 vem antes da entrega (prever); o da Aula 2 fecha a aula.
        intent: index === 0 ? 'explanation' : 'closing',
        objective: `${t.title}.`,
        blockKeys: [`ponte-${t.key}`, `quiz-${t.key}`],
        workspaceKey: null,
        externalTool: null,
        pendingMedia: [],
        completion: { version: 1, blockIds: [`quiz-${t.key}`] },
      })
      continue
    }
    const keys = [`video-${t.key}`, `ponte-${t.key}`]
    const required = [`video-${t.key}`]
    blocks.push(
      {
        key: `video-${t.key}`,
        plannedVideo: videoPlanejado(t.title, roteiro, falaDaParte(t, index)),
      },
      { key: `ponte-${t.key}`, content: { kind: 'dialogue', pose: 'speaking', text: t.ponte } },
    )
    if (t.kind === 'material') keys.push('materiais')
    if (t.kind === 'delivery') {
      keys.push('projeto')
      required.push('projeto')
    }
    sections.push({
      key: t.key,
      title: t.title,
      intent: t.kind === 'intro' ? 'explanation' : t.kind === 'material' ? 'material' : 'delivery',
      objective: `${t.title}.`,
      blockKeys: keys,
      workspaceKey: t.kind === 'delivery' ? 'projeto' : null,
      externalTool: null,
      pendingMedia: [],
      completion: {
        version: 1,
        blockIds: required,
        ...(t.kind === 'delivery'
          ? { projectChecks: TARTARUGA_CHECKS[aula.slug], submissionUpToDate: true as const }
          : {}),
      },
    })
  }
  if (aula.trechos.some((t) => t.kind === 'material'))
    blocks.push({
      key: 'materiais',
      content: {
        kind: 'materials',
        title: `Passo a passo do projeto: ${CURSO}`,
        bookPreview: true,
        // O livro do Passo a passo (o PDF anexado) e os links de ajuda, sem texto para ler.
        items: itensDosMateriais(),
      },
    })
  blocks.push({
    key: 'projeto',
    content: {
      kind: 'studio',
      purpose: 'submission',
      allowedModes: ['blocks', 'bridge'],
      allowLevelReveal: false,
      pythonLevel: 1,
      allowBlocks: PALETA_DA_TARTARUGA[aula.slug],
      initialProject: inicial,
      projectExamples: {
        version: 1,
        examples,
        sections: {
          [entrega.key]: {
            entryExampleId: exemplo(index + 1, 1),
            solutionExampleId: exemplo(index + 1, 2),
          },
        },
      },
    },
  })
  const manifest = {
    version: 5,
    courseSlug: TARTARUGA_CURSO,
    lessonSlug: aula.slug,
    title: aula.title,
    blocks,
    sections,
  }
  if (!isLearningManifest(manifest)) throw Error(`Manifesto inválido: ${aula.slug}`)
  if (
    learningImportBodyBytes(
      manifest,
      'preserve',
      'a'.repeat(64),
      '00000000-0000-4000-8000-000000000000',
    ) > LEARNING_IMPORT_BODY_MAX_BYTES
  )
    throw Error('Importação acima de 2 MiB')
  write(`${nome}.manifesto.json`, manifest)

  const avatar = avatarDaAula(index)
  let script = `# Roteiro de produção · ${aula.title}\n\nA professora grava toda a fala principal. Copie o arquivo .elevenlabs.txt para gerar a voz integral. Na montagem kids, ${avatar} substitui somente as frases das tabelas de substituição, com a voz do arquivo .${avatar === 'Dedé' ? 'dede' : 'debinha'}.elevenlabs.txt e sem voz sobreposta; o adulto usa o master integral. O palco de gravação ainda não monta blocos Python: as partes com o Estúdio são gravadas à mão, com o Estúdio expandido no modo Ponte (os blocos e o código Python, na aba main.py, à vista juntos), um gesto por vez, com o destino à vista antes do bloco. Grave numa janela de 1400 px de largura ou mais: abaixo disso o seletor de modo fica só no ícone (sem o nome Ponte) e, abaixo de 1024 px, os blocos e o código viram as abas Blocos e Código Python. O Na tela dessas partes é prosa, com as deixas da fala; só os gestos de página levam colchetes. Gravação e publicação desta revisão ainda não confirmadas.\n\n**Antes de gravar:** use um perfil de ensaio sem envio nesta aula. Não preencha Recado nos envios. Mostre Objetivo cumprido! e Projeto enviado! só quando esses estados aparecerem de verdade (os objetivos rodam o programa no executor do Estúdio).\n\n`
  for (const [i, t] of aula.trechos.entries())
    script +=
      t.kind === 'quiz'
        ? `## Parte ${i + 1}. ${t.title}\n\nQuiz sem vídeo: escolha, explicação e nova tentativa. Resposta corrigida pelo servidor.\n\n`
        : `## Parte ${i + 1}. ${t.title}\n\n${renderizarClipe(falaDaParte(t, index), t.screen)}\n`
  script = sincronizarRecadosNaPagina(script, manifest)
  write(roteiro, script)
  for (const [ext, text] of derivadosDeVoz(extrairPartesElevenLabs(script)))
    write(`${nome}${ext}`, text)
  write(
    `${nome}.md`,
    `# ${aula.title}\n\nExtra do Construtor · ${CURSO} · 2D · Python com a extensão Turtle, nos blocos com o código Python junto (modo Ponte). Ajuda livre no Passo a passo do projeto; sem certificado e sem publicação obrigatória. Na edição kids, ${avatar} diz as frases das tabelas de substituição do roteiro.\n\n${sections.map((s, i) => `## Parte ${i + 1}. ${s.title}\n\n${s.objective}\n\n- Intenção: ${s.intent}.\n- Blocos: ${s.blockKeys.join(', ')}.\n- Espaço de trabalho: ${s.workspaceKey ?? 'não'}.\n- Conclusão: ${s.completion?.blockIds.join(', ') || 'avanço livre'}${s.completion?.submissionUpToDate ? '; envio atualizado' : ''}.\n\n${s.completion?.projectChecks?.map((c: { label: string }) => `- ${c.label}`).join('\n') ?? ''}`).join('\n\n')}\n\n[Fala integral](${roteiro}) · [Passo a passo](passo-a-passo.md).\n`,
  )
  write(`${nome}-inicio.szproject.json`, inicial)
  write(`${nome}.szproject.json`, gabarito)
}

// O projeto em que a abertura da Aula 2 é gravada: o spinner sem a função do desafio extra.
const demonstracao = projetoDemonstracaoDoSpinner()
if (!isStudioAuthoringProject(demonstracao)) throw Error('Projeto inválido: demonstração')
write(`${nomeDaAula('aula-2')}-demonstracao.szproject.json`, demonstracao)

write('blocos.json', PALETA_DA_TARTARUGA)
const [a1, a2] = tartarugaAulas
if (!a1 || !a2) throw Error('A Tartaruga tem duas aulas')
const listaDeAula = (aula: typeof a1) =>
  aula.trechos.map((t, n) => `${n + 1}. ${t.title}.`).join('\n')
write(
  'modulos.md',
  `# ${CURSO}\n\n**Título do curso:** ${CURSO}\n\n**Descrição curta:** Conheça o Python com uma tartaruga que desenha: leia, adivinhe, mude e crie desenhos.\n\n**Descrição longa:** Um extra do posto Construtor e o primeiro contato com Python, ensinado do começo. A tartaruga anda, vira e deixa uma linha por onde passa. Na primeira aula, você lê o programa de uma estrela, adivinha o que cada mudança faz e muda a estrela. Na segunda, cria o seu spinner com repetir, andar e virar. Tudo nos blocos, com o código Python junto: cada bloco de comando é uma linha do programa. É um extra opcional e não conta para subir de posto. Este curso não concede certificado.\n\n## Módulo 1 · ${CURSO}\n\n**Resumo:** Leia, adivinhe e mude a estrela da tartaruga e crie o seu spinner em Python, nos blocos com o código Python junto.\n\n### Aula 1. ${a1.title}\n\nIdentificador: aula-1. Dimensão: 2D. Ler, prever e mudar.\n\n${listaDeAula(a1)}\n\n[Manifesto](${nomeDaAula('aula-1')}.manifesto.json) · [Roteiro](${nomeDaAula('aula-1')}.roteiro.md).\n\n### Aula 2. ${a2.title}\n\nIdentificador: aula-2. Dimensão: 2D. Criar.\n\n${listaDeAula(a2)}\n\n[Manifesto](${nomeDaAula('aula-2')}.manifesto.json) · [Roteiro](${nomeDaAula('aula-2')}.roteiro.md).\n\nExtra opcional: não conta para subir de posto. Sem certificado nem publicação na comunidade. Produzir e anexar a mídia real antes de publicar.\n\nExtra 2 do posto Construtor (\`${TARTARUGA_CURSO}\`). Módulo: **${CURSO}**. Preservar o ID do curso, do módulo reservado e da \`aula-1\` criados pelo seed da jornada. A \`aula-2\` não existe no seed: crie-a no Admin, no mesmo módulo e logo depois da \`aula-1\`, antes de importar o manifesto dela.\n\nProjetos: ${Object.values(
    PROJETOS_DA_TARTARUGA,
  )
    .flatMap((p) => [p.inicio.id, p.gabarito.id])
    .map((id) => `\`${id}\``)
    .join(
      ', ',
    )}. Demonstração da abertura da Aula 2 (fora do manifesto): \`${DEMONSTRACAO_DO_SPINNER.id}\`.\n`,
)
console.log(
  'A Tartaruga: duas aulas, roteiros, voz, ajuda, paletas, quatro projetos e a demonstração gerados.',
)
