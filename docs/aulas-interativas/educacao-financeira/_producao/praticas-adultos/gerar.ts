import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isLearningManifest } from '../../../../../packages/core/src/learning'
import { separarCertificado } from '../../../../aulas-interativas-tecnico/avaliacoes-adultas/certificados'
import { formatarJson } from '../../../../aulas-interativas-tecnico/qa/formatar-json'
import {
  blocoDePratica,
  type Caso,
  lerCasos,
} from '../../../../aulas-interativas-tecnico/qa/pratica-guiada'
import catalogo from '../catalogo-nativo.json'

const raiz = resolve(import.meta.dir, '../../../../..')
const chaves = ['faca-voce-explorar', 'faca-voce-aplicar']
const tituloRoteiro = '\n## Faça você nas aulas\n'
const objetivos = {
  'realizador-responsaveis':
    'Resolva os casos e escolha uma pergunta que ajude o jovem a explicitar a relação sem antecipar a resposta.',
  'realizador-educadores':
    'Resolva os casos e identifique uma evidência que permita distinguir um acerto de uma justificativa.',
}
const ler = (nome: string) => lerCasos(resolve(import.meta.dir, nome))
const fundamentos = ler('fundamentos.txt')
const responsaveis = ler('responsaveis.txt')
const educadores = ler('educadores.txt')
const mediacao = readFileSync(resolve(import.meta.dir, 'mediacao.txt'), 'utf8')
  .trim()
  .split('\n')
  .filter((linha) => !linha.startsWith('#'))
  .map((linha) => {
    const campos = linha.split('|')
    assert(campos.length === 2 && campos.every(Boolean), linha)
    return campos
  })
assert.equal(mediacao.length, 14)
const cenarios = readFileSync(resolve(import.meta.dir, 'cenarios.txt'), 'utf8')
  .trim()
  .split('\n')
  .map((linha) => {
    const campos = linha.split('|')
    assert(campos.length === 4 && campos.every(Boolean), linha)
    const [rotulo1, resultado1, rotulo2, resultado2] = campos
    return [
      { rotulo: rotulo1, resultado: resultado1 },
      { rotulo: rotulo2, resultado: resultado2 },
    ]
  })
assert.equal(fundamentos.length, 28)
assert.equal(cenarios.length, 14)
assert.equal(responsaveis.length, 12)
assert.equal(educadores.length, 12)

const conferir = process.argv.includes('--check')
function gravar(caminho: string, novo: string) {
  if (readFileSync(caminho, 'utf8') === novo) return
  if (conferir) throw new Error(`Arquivo desatualizado: ${caminho}`)
  writeFileSync(caminho, novo)
}

function roteiro(caminho: string, casos: Caso[], comum: boolean) {
  const base = readFileSync(caminho, 'utf8')
    .split(tituloRoteiro)[0]
    .trimEnd()
    .replace('A aula do aluno acontece em vídeo.', 'A aula combina videoaulas e prática no player.')
  const orientacao = comum
    ? 'Após a segunda videoaula, peça que o participante formule uma hipótese e compare as duas condições do primeiro caso. No Realizador, peça uma justificativa antes da variação. Com responsáveis, peça uma pergunta para apoiar a decisão em casa. Com educadores, peça uma evidência que mostraria compreensão.'
    : 'Após a segunda videoaula, peça uma hipótese antes da consulta ao apoio. Em seguida, use o caso de aplicação para observar que ação o participante escolhe e por quê.'
  const momentos = casos.map(({ pergunta, representacao, resposta, explicacao, cenarios }, i) =>
    [
      i === 0 ? '### Explore o caso' : '### Aplique em outro caso',
      pergunta,
      `**Apoio.** ${representacao}`,
      ...(cenarios ?? []).map(({ rotulo, resultado }) => `**${rotulo}.** ${resultado}`),
      `**Resposta e devolutiva.** ${resposta.replace(/[.!?]$/, '')}. ${explicacao}`,
    ].join('\n\n'),
  )
  gravar(caminho, `${base}\n${tituloRoteiro}\n${orientacao}\n\n${momentos.join('\n\n')}\n`)
}

for (const curso of catalogo.courses) {
  const perfil = curso.profile
  if (perfil !== 'realizador-responsaveis' && perfil !== 'realizador-educadores') continue
  const aulasComVideo = curso.lessons.filter(
    (arquivo) => !arquivo.endsWith('/simulado-final-formacao.manifesto.json'),
  )
  assert.equal(aulasComVideo.length, 20)
  for (const [i, arquivo] of aulasComVideo.entries()) {
    const caminho = resolve(raiz, arquivo)
    const aula: unknown = JSON.parse(readFileSync(caminho, 'utf8'))
    assert(isLearningManifest(aula), arquivo)
    assert.equal(aula.lessonSlug, `${curso.slug}-aula-${i + 1}`, arquivo)
    assert.equal(aula.courseSlug, curso.slug, arquivo)
    const videos = aula.blocks.filter((bloco) => 'plannedVideo' in bloco)
    // Nas duas formações, as aulas de fundação têm um terceiro vídeo próprio depois dos dois do Realizador: Em
    // casa, nos pais, e Na sala, nos educadores.
    const comVideoProprio = i < 14
    assert.deepEqual(
      videos.map((bloco) => bloco.key),
      comVideoProprio ? ['video-1', 'video-2', 'video-3'] : ['video-1', 'video-2'],
      arquivo,
    )
    const ultimaPonte = `ponte-${videos.length}`
    const partesDeVideo = curso.videoParts.filter((parte) => parte.lessonSlug === aula.lessonSlug)
    assert.deepEqual(
      partesDeVideo.map((parte) => parte.videoKey),
      videos.map((video) => video.key),
      arquivo,
    )
    const comum = i < 14
    const fonte = comum
      ? fundamentos
      : perfil === 'realizador-responsaveis'
        ? responsaveis
        : educadores
    const indice = comum ? i : i - 14
    const casos = fonte.slice(indice * 2, indice * 2 + 2)
    if (comum) casos[0] = { ...casos[0], cenarios: cenarios[i] }
    const objetivo = comum
      ? objetivos[perfil]
      : perfil === 'realizador-responsaveis'
        ? 'Escolha uma forma de acompanhar que ajude a criança a avançar com autonomia.'
        : 'Use a evidência do caso para escolher uma estratégia de ensino, mediação ou avaliação.'
    const aplicacaoDoPapel = comum ? mediacao[i][perfil === 'realizador-responsaveis' ? 0 : 1] : ''
    aula.blocks = aula.blocks
      .filter((item) => !chaves.includes(item.key))
      .map((item) => {
        if (item.key !== ultimaPonte || !('content' in item) || item.content.kind !== 'dialogue')
          return item
        return {
          ...item,
          content: {
            ...item.content,
            text: 'Na seção Faça você, formule uma hipótese, explore o apoio e aplique a ideia em outro caso.',
          },
        }
      })
    aula.blocks.push(
      ...casos.map((caso, j) => {
        const content = blocoDePratica(caso, j, i)
        if (j === 1 && aplicacaoDoPapel)
          content.instructions = `${content.instructions} ${aplicacaoDoPapel}`
        return { key: chaves[j], content }
      }),
    )
    aula.sections = aula.sections.filter((parte) => parte.key !== 'faca-voce')
    aula.sections.push({
      key: 'faca-voce',
      title: 'Faça você',
      objective: objetivo,
      intent: 'application',
      blockKeys: chaves,
      workspaceKey: null,
      externalTool: null,
      pendingMedia: [],
      completion: { version: 1, blockIds: chaves },
    })
    separarCertificado(aula)
    assert(isLearningManifest(aula), arquivo)
    gravar(caminho, formatarJson(aula))
    if (comum) continue
    const clipe = curso.videoParts.find((parte) => parte.lessonSlug === aula.lessonSlug)
    assert(clipe?.partKey.endsWith('-p01'), arquivo)
    const pasta = curso.folder.replace(/\/nativo$/, '/roteiros')
    roteiro(resolve(raiz, pasta, clipe.partKey.replace(/-p01$/, '.roteiro.md')), casos, comum)
  }
  console.log(`${perfil}: ${aulasComVideo.length} aulas, ${aulasComVideo.length * 2} práticas`)
}
