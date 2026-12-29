/** Autoria local do extra "Minha primeira peça" (Construtor). Importação, gravação e publicação são etapas à parte. */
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
import { minhaPecaAjuda, minhaPecaAulas } from './minha-peca-conteudo'
import { minhaPecaChecks } from './minha-peca-criterios'
import {
  BLOCO_DO_MOLDA,
  MINHA_PECA_CURSO,
  MINHA_PECA_PASTA,
  MINHA_PECA_PREFIXO,
  MODELO_DO_HEROI,
  moldaDaPecaJson,
  montarProjetoMinhaPeca,
  TRIANGULOS_DA_PECA,
  VAGA_PECA,
} from './minha-peca-projeto'
import {
  extrairPartesElevenLabs,
  renderizarClipe,
  sincronizarRecadosNaPagina,
} from './roteiro-elevenlabs'

const dir = resolve(import.meta.dirname, '../../aulas-interativas', MINHA_PECA_PASTA)
mkdirSync(dir, { recursive: true })
// No formato da CI (biome ci).
const write = (name: string, v: string | object) =>
  gravarArquivo(resolve(dir, name), typeof v === 'string' ? v : formatarJson(v))

const CURSO = 'Minha primeira peça'
const nomeDaAula = (slug: string) => `${MINHA_PECA_PREFIXO}-${slug}`

// ── Passo a passo (versão textual) ───────────────────────────────────────────
const aulaDoPasso = (aula: string) => (aula === 'aula-1' ? 'Aula 1' : 'Aula 2')
const help = `# Passo a passo do projeto: ${CURSO}\n\nExtra do Construtor. Aqui estão as montagens das duas aulas: conhecer as ferramentas do Molda, fazer a sua peça e colocar a peça num jogo 3D. Você pode consultar quantas vezes quiser.\n\n${minhaPecaAjuda
  .map(
    (h, i) =>
      `## ${i + 1}. ${h.title} (${aulaDoPasso(h.aula)})\n\n**Relembre:** ${h.idea}\n\n${h.steps.map((s, n) => `${n + 1}. ${s}`).join('\n')}\n\n**Teste:** ${h.test}\n\n**Se não funcionar:** ${h.correction}`,
  )
  .join(
    '\n\n',
  )}\n\n## Entrega\n\nNa Aula 1, o Molda guarda sozinho cada mudança: clique em Reduzir, em Enviar meu modelo e confirme em Enviar. Quando aparecer Modelo enviado!, clique em Concluir aula. Na Aula 2, teste o jogo e clique em Verificar projeto. Corrija o que faltar, clique em Enviar meu projeto e confirme em Enviar. Quando aparecer Projeto enviado!, siga para a próxima parte. Quer outra peça? Volte à Aula 1, mude a peça e clique em Enviar de novo: na próxima vez que você abrir a Aula 2, o jogo vem com a peça nova.\n`
write('passo-a-passo.md', help)

const exemplo = (n: number) => `0a1da2ec-0000-4000-8002-${String(n).padStart(12, '0')}`
const inicial = await montarProjetoMinhaPeca('inicio')
const gabarito = await montarProjetoMinhaPeca('gabarito')
for (const [qual, projeto] of [
  ['inicial', inicial],
  ['gabarito', gabarito],
] as const)
  if (!isStudioAuthoringProject(projeto)) throw Error(`Projeto inválido: ${qual}`)

/** A paleta da Aula 2: os blocos do gabarito (o que a cena já usa e o que a criança acrescenta). */
const paleta = new Set<string>()
const visitar = (v: unknown) => {
  if (!v || typeof v !== 'object') return
  if ('type' in v && typeof v.type === 'string' && v.type.startsWith('sz_')) paleta.add(v.type)
  for (const c of Object.values(v)) visitar(c)
}
visitar(gabarito.blocksState)
const inventario = [...paleta].sort()

for (const [index, aula] of minhaPecaAulas.entries()) {
  const nome = nomeDaAula(aula.slug)
  const roteiro = `${nome}.roteiro.md`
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
        // O quiz da Aula 1 vem antes da entrega (adivinhar); o da Aula 2 fecha a aula.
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
    if (t.kind === 'model') {
      keys.push('peca')
      required.push('peca')
    }
    if (t.kind === 'delivery') {
      keys.push('projeto')
      required.push('projeto')
    }
    const workspace = t.kind === 'model' ? 'peca' : t.kind === 'delivery' ? 'projeto' : null
    sections.push({
      key: t.key,
      title: t.title,
      intent:
        t.kind === 'material'
          ? 'material'
          : t.kind === 'model' || t.kind === 'delivery'
            ? 'delivery'
            : 'explanation',
      objective: `${t.title}.`,
      blockKeys: keys,
      workspaceKey: workspace,
      externalTool: null,
      pendingMedia: [],
      completion: {
        version: 1,
        blockIds: required,
        ...(t.kind === 'delivery' ? { projectChecks: minhaPecaChecks } : {}),
        ...(workspace ? { submissionUpToDate: true as const } : {}),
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
  if (aula.trechos.some((t) => t.kind === 'model'))
    blocks.push({ key: 'peca', content: { ...BLOCO_DO_MOLDA } })
  const entrega = aula.trechos.find((t) => t.kind === 'delivery')
  if (entrega) {
    const examples: StudioProjectExamples['examples'] = {
      [exemplo(1)]: inicial as StudioProjectExamples['examples'][string],
      [exemplo(2)]: gabarito as StudioProjectExamples['examples'][string],
    }
    blocks.push({
      key: 'projeto',
      content: {
        kind: 'studio',
        purpose: 'submission',
        level: 'iniciante-3d',
        allowedModes: ['blocks'],
        allowLevelReveal: false,
        allowBlocks: inventario,
        initialProject: inicial,
        artSlots: [{ name: VAGA_PECA, mode: 'add' }],
        projectExamples: {
          version: 1,
          examples,
          sections: {
            [entrega.key]: { entryExampleId: exemplo(1), solutionExampleId: exemplo(2) },
          },
        },
      },
    })
  }
  const manifest = {
    version: 5,
    courseSlug: MINHA_PECA_CURSO,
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
  const voz = avatar === 'Dedé' ? 'dede' : 'debinha'
  const abertura =
    index === 0
      ? `O palco de gravação não monta no Molda: as partes com o Molda são gravadas à mão, no bloco do Molda da aula, um gesto por vez, com a peça escolhida antes da ferramenta. O Na tela dessas partes é prosa, com as deixas da fala; só os gestos de página levam colchetes. Os nomes do Molda (o título Adicionar e os botões Mover, Colocar em cima, Girar com o + de cada linha, Tamanho, Duplicar e as setas de Desfazer e Refazer) são os da oficina 3D; não há passo de guardar, porque o Molda guarda sozinho cada mudança; os do envio (Enviar meu modelo, Modelo enviado!) são os do bloco do Molda da aula: confira na tela antes de gravar e ajuste o roteiro se mudarem.`
      : 'A montagem no Estúdio segue os verbos do palco, um gesto por vez, com o destino à vista antes do bloco. O jogo é de teclado: o robô dá o foco ao jogo (Rodar de novo no Estúdio) antes de segurar as setas. A abertura mostra o jogo da referência e é gravada à mão.'
  const antes =
    index === 0
      ? '**Antes de gravar:** use um perfil de ensaio sem envio nesta aula. Grave a Parte 4 (o foguete) primeiro; a abertura é gravada depois, com o foguete pronto no bloco do Molda. Não preencha Recado nos envios. Mostre Modelo enviado! só quando a mensagem aparecer de verdade.'
      : '**Antes de gravar:** use um perfil de ensaio que já enviou o modelo da Aula 1 (o envio põe minha-peca nos materiais do jogo) e que ainda não enviou esta aula. Não preencha Recado nos envios. Mostre Objetivo cumprido! e Projeto enviado! só quando esses estados aparecerem de verdade (o objetivo da peça roda o jogo no executor do Estúdio).'
  let script = `# Roteiro de produção · ${aula.title}\n\nA professora grava toda a fala principal. Copie o arquivo .elevenlabs.txt para gerar a voz integral. Na montagem kids, ${avatar} substitui somente as frases das tabelas de substituição, com a voz do arquivo .${voz}.elevenlabs.txt e sem voz sobreposta; o adulto usa o master integral. ${abertura} Gravação e publicação desta revisão ainda não confirmadas.\n\n${antes}\n\n`
  for (const [i, t] of aula.trechos.entries())
    script +=
      t.kind === 'quiz'
        ? `## Parte ${i + 1}. ${t.title}\n\nQuiz sem vídeo: escolha, explicação e nova tentativa. Resposta corrigida pelo servidor.\n\n`
        : `## Parte ${i + 1}. ${t.title}\n\n${renderizarClipe(falaDaParte(t, index), t.screen)}\n`
  script = sincronizarRecadosNaPagina(script, manifest)
  write(roteiro, script)
  for (const [ext, text] of derivadosDeVoz(extrairPartesElevenLabs(script)))
    write(`${nome}${ext}`, text)
  const ferramenta =
    index === 0
      ? `Molda (oficina 3D) no bloco da aula, começando vazio, faixa básica de ferramentas, até ${TRIANGULOS_DA_PECA} triângulos; o modelo enviado preenche a vaga de arte \`${VAGA_PECA}\``
      : `Jogo 3D nos blocos, com a cena do exemplo "Meu herói do Molda" e a vaga de arte \`${VAGA_PECA}\` (o modelo da Aula 1 chega aos materiais do jogo)`
  write(
    `${nome}.md`,
    `# ${aula.title}\n\nExtra do Construtor · ${CURSO} · 3D · ${ferramenta}. Ajuda livre no Passo a passo do projeto; sem certificado e sem publicação obrigatória. Na edição kids, ${avatar} diz as frases das tabelas de substituição do roteiro.\n\n${sections.map((s, i) => `## Parte ${i + 1}. ${s.title}\n\n${s.objective}\n\n- Intenção: ${s.intent}.\n- Blocos: ${s.blockKeys.join(', ')}.\n- Espaço de trabalho: ${s.workspaceKey ?? 'não'}.\n- Conclusão: ${s.completion?.blockIds.join(', ') || 'avanço livre'}${s.completion?.submissionUpToDate ? '; envio atualizado' : ''}.\n\n${s.completion?.projectChecks?.map((c: { label: string }) => `- ${c.label}`).join('\n') ?? ''}`).join('\n\n')}\n\n[Fala integral](${roteiro}) · [Passo a passo](passo-a-passo.md).\n`,
  )
}

write(`${nomeDaAula('aula-2')}-inicio.szproject.json`, inicial)
write(`${nomeDaAula('aula-2')}.szproject.json`, gabarito)
write('blocos.json', inventario)
// O foguete de exemplo como o Molda o guarda e envia (o modelo do gabarito, para o Admin).
write('minha-peca-referencia.molda.json', moldaDaPecaJson())
const [a1, a2] = minhaPecaAulas
if (!a1 || !a2) throw Error('Minha primeira peça tem duas aulas')
const listaDeAula = (aula: typeof a1) =>
  aula.trechos.map((t, n) => `${n + 1}. ${t.title}.`).join('\n')
write(
  'modulos.md',
  `# ${CURSO}\n\n**Título do curso:** ${CURSO}\n\n**Descrição curta:** Conheça o Molda, faça a sua primeira peça 3D e coloque a peça num jogo.\n\n**Descrição longa:** Um extra do posto Construtor e o primeiro contato com o Molda, a oficina 3D da plataforma. Na primeira aula, você conhece as ferramentas (peças, Mover, Girar, Tamanho e cor), monta a sua peça e envia. Na segunda, a peça entra num jogo 3D preparado, ao lado do herói do Molda, em cima de uma base dourada. É um extra opcional e não conta para subir de posto. Este curso não concede certificado.\n\n## Módulo 1 · ${CURSO}\n\n**Resumo:** Monte a sua primeira peça no Molda e coloque a peça num jogo 3D.\n\n### Aula 1. ${a1.title}\n\nIdentificador: aula-1. Dimensão: 3D. Conhecer o Molda e fazer a peça.\n\n${listaDeAula(a1)}\n\n[Manifesto](${nomeDaAula('aula-1')}.manifesto.json) · [Roteiro](${nomeDaAula('aula-1')}.roteiro.md).\n\n### Aula 2. ${a2.title}\n\nIdentificador: aula-2. Dimensão: 3D. A peça no jogo.\n\n${listaDeAula(a2)}\n\n[Manifesto](${nomeDaAula('aula-2')}.manifesto.json) · [Roteiro](${nomeDaAula('aula-2')}.roteiro.md).\n\nDuas entregas: o modelo (bloco de Molda da Aula 1, vaga de arte \`${VAGA_PECA}\`) e o jogo com a peça (Aula 2, que importa a vaga com \`add\`; o jogo só tem o modelo \`${MODELO_DO_HEROI}\`). Extra opcional: não conta para subir de posto. Sem certificado nem publicação na comunidade. Produzir e anexar a mídia real antes de publicar.\n\nExtra 3 do posto Construtor (\`${MINHA_PECA_CURSO}\`). Módulo: **${CURSO}**. Preservar o ID do curso, do módulo reservado e da \`aula-1\` criados pelo seed da jornada. A \`aula-2\` não existe no seed: crie-a no Admin, no mesmo módulo e logo depois da \`aula-1\`, antes de importar o manifesto dela. Publique a Aula 1 antes da Aula 2: a vaga de arte do jogo precisa de um bloco de Molda publicado que a preencha.\n\nProjetos: \`${inicial.id}\`, \`${gabarito.id}\`.\n`,
)
console.log(
  'Minha primeira peça: duas aulas, roteiros, voz, ajuda, paleta, modelo e dois projetos gerados.',
)
