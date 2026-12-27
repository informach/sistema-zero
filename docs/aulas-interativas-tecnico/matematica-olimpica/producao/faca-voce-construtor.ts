#!/usr/bin/env bun
/**
 * A seção "Faça você" das 45 aulas do curso de matemática do Construtor (plano de 27/12/2026).
 *
 * Roda DEPOIS do `gerar_conteudo.py`. Para cada aula, põe o bloco interativo `faca-voce` (o jogo com os
 * dois ou três momentos do catálogo `AULAS_CONSTRUTOR_ANO` do core) com a sua seção (intenção de
 * aplicação, concluída pelo jogo), logo antes do último vídeo (`conferir`, o "Olho no engano" que fecha a
 * aula). O momento com nome próprio ("Agora um desafio", "Agora crie o seu") leva esse nome. As
 * aposentadorias que o gerador escreveu continuam.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-construtor.ts          (escreve)
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-construtor.ts --check  (confere)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { MOMENTOS_CONSTRUTOR } from '../../../../packages/core/src/activity-games/aulas-construtor'
import { AULAS_CONSTRUTOR_ANO } from '../../../../packages/core/src/activity-games/aulas-construtor-ano'
import { isLearningManifest } from '../../../../packages/core/src/learning'

const AULAS = resolve(
  import.meta.dir,
  '../../../aulas-interativas/construtor/matematica-olimpica/aulas',
)
const BLOCO = 'faca-voce'
const PERGUNTA_ANTIGA = 'verificacao'
/** A seção do último vídeo: o "Faça você" vem logo antes dela. */
const FECHAMENTO = 'conferir'

type Bloco = { key: string; [campo: string]: unknown }
type Secao = { key: string; blockKeys: string[]; objective: string; [campo: string]: unknown }
type Manifesto = {
  version: 5
  courseSlug: string
  lessonSlug: string
  title: string
  blocks: Bloco[]
  sections: Secao[]
  retireBlockKeys?: string[]
}

/** Põe `item` antes do primeiro que satisfaz `antes`; sem nenhum, no fim. */
function inserir<T>(lista: T[], item: T, antes: (atual: T) => boolean): T[] {
  const i = lista.findIndex(antes)
  return i < 0 ? [...lista, item] : [...lista.slice(0, i), item, ...lista.slice(i)]
}

export function comFacaVoceConstrutor(manifesto: Manifesto, numero: number): Manifesto {
  const momentos = AULAS_CONSTRUTOR_ANO[numero]
  if (!momentos) throw new Error(`A aula ${numero} não tem os momentos do "Faça você".`)
  const tinhaPergunta =
    manifesto.blocks.some((b) => b.key === PERGUNTA_ANTIGA) ||
    (manifesto.retireBlockKeys ?? []).includes(PERGUNTA_ANTIGA)
  const blocosAntes = manifesto.blocks.filter((b) => b.key !== PERGUNTA_ANTIGA && b.key !== BLOCO)
  const secoesAntes = manifesto.sections.filter((s) => s.key !== 'revisao' && s.key !== BLOCO)
  const objetivo = secoesAntes[0]?.objective ?? manifesto.title
  const fechamento = secoesAntes.find((s) => s.key === FECHAMENTO)
  const bloco: Bloco = {
    key: BLOCO,
    content: {
      kind: 'interactive',
      title: 'Faça você',
      instructions: 'Agora é a sua vez: faça como no vídeo e depois um caso novo.',
      hints: [],
      required: true,
      activity: {
        type: 'faisca-game',
        momentos: momentos.map((momento, i) => ({
          key: momento.nome?.key ?? MOMENTOS_CONSTRUTOR[i]?.key ?? `momento-${i + 1}`,
          title: momento.nome?.title ?? MOMENTOS_CONSTRUTOR[i]?.title ?? `Momento ${i + 1}`,
          rever: momento.rever,
          interaction: {
            version: 1,
            kind: 'faisca_game',
            prompt: momento.prompt,
            hints: [...momento.hints],
            config: momento.config,
            solution: momento.solution,
          },
        })),
      },
    },
  }
  const secao: Secao = {
    key: BLOCO,
    title: 'Faça você',
    objective: objetivo,
    intent: 'application',
    blockKeys: [BLOCO],
    workspaceKey: null,
    externalTool: null,
    pendingMedia: [],
    completion: { version: 1, blockIds: [BLOCO] },
  }
  const blocks = inserir(blocosAntes, bloco, (b) => Boolean(fechamento?.blockKeys.includes(b.key)))
  const sections = inserir(secoesAntes, secao, (s) => s.key === FECHAMENTO)
  const { retireBlockKeys: antigas = [], ...resto } = manifesto
  const retirar = [
    ...(tinhaPergunta ? [PERGUNTA_ANTIGA] : []),
    ...antigas.filter((chave) => chave !== PERGUNTA_ANTIGA),
  ]
  return {
    ...resto,
    blocks,
    sections,
    ...(retirar.length ? { retireBlockKeys: retirar } : {}),
  }
}

/** O mesmo formato que o biome deixa (2 espaços). */
const texto = (valor: unknown) => `${JSON.stringify(valor, null, 2)}\n`

function main() {
  const conferir = process.argv.includes('--check')
  const arquivos = readdirSync(AULAS)
    .filter((nome) => nome.endsWith('.manifesto.json'))
    .sort()
  const total = Object.keys(AULAS_CONSTRUTOR_ANO).length
  if (arquivos.length !== total)
    throw new Error(`Esperava ${total} aulas, achei ${arquivos.length}.`)
  const diferentes: string[] = []
  for (const nome of arquivos) {
    const numero = Number(nome.slice(0, 2))
    const caminho = resolve(AULAS, nome)
    const atual = JSON.parse(readFileSync(caminho, 'utf8')) as Manifesto
    const novo = comFacaVoceConstrutor(atual, numero)
    if (!isLearningManifest(novo)) throw new Error(`${nome}: o manifesto novo não é válido.`)
    if (JSON.stringify(novo) === JSON.stringify(atual)) continue
    diferentes.push(nome)
    if (!conferir) writeFileSync(caminho, texto(novo))
  }
  if (conferir && diferentes.length) {
    console.error(`Fora do catálogo (rode sem --check): ${diferentes.join(', ')}`)
    process.exit(1)
  }
  console.log(
    conferir
      ? `As ${total} aulas do Construtor têm o "Faça você" do catálogo.`
      : `Atualizadas: ${diferentes.length ? diferentes.join(', ') : 'nenhuma'}`,
  )
}

if (import.meta.main) main()
