#!/usr/bin/env bun
/**
 * A seção "Faça você" das 68 aulas do curso de matemática do Realizador (canvas de 19/12/2026).
 *
 * Roda DEPOIS do `gerar_conteudo.py` (que não escreve mais a pergunta de múltipla escolha do
 * Realizador: as alternativas saíam como "541.0"). Para cada aula: tira o bloco `verificacao` e a
 * seção `revisao` (a da pergunta, se ainda existirem) e põe o bloco interativo `faca-voce` (o jogo
 * com os dois momentos do catálogo `AULAS_REALIZADOR` do core, com a previsão e a situação nova)
 * com a sua seção (intenção de aplicação, concluída pelo jogo). Nas aulas 1 a 47 a seção entra
 * antes do vídeo 3 (`conferir`, "Conferir a solução", que fecha a aula; até a revisão dos vídeos
 * flat 2D de 22/12/2026 era o vídeo 7); nas aulas 48 a 68, que têm dois vídeos, depois do vídeo 2. O rascunho que já tinha a pergunta a aposenta por `retireBlockKeys`.
 * As práticas HTML da segunda edição são retiradas pelas chaves, sem duplicar exercícios.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-realizador.ts          (escreve)
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-realizador.ts --check  (confere)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  AULAS_REALIZADOR,
  MOMENTOS_REALIZADOR,
} from '../../../../packages/core/src/activity-games/aulas-realizador'
import { isLearningManifest } from '../../../../packages/core/src/learning'

import { formatarJson } from '../../qa/formatar-json'

const AULAS = resolve(
  import.meta.dir,
  '../../../aulas-interativas/realizador/matematica-olimpica/aulas',
)
const BLOCO = 'faca-voce'
const PERGUNTA_ANTIGA = 'verificacao'
const PRATICAS_ANTERIORES = ['faca-voce-explorar', 'faca-voce-aplicar']
// A regeneração também precisa reconhecer as 58 perguntas da primeira edição.
const SEM_PERGUNTA = new Set([2, 12, 19, 23, 26, 32, 39, 42, 46, 47])
/** A seção do vídeo que fecha as aulas 1 a 47 (`conferir`): o "Faça você" vem logo antes dela. */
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

export function comFacaVoceRealizador(manifesto: Manifesto, numero: number): Manifesto {
  const momentos = AULAS_REALIZADOR[numero]
  if (!momentos) throw new Error(`A aula ${numero} não tem os momentos do "Faça você".`)
  const tinhaPergunta =
    !SEM_PERGUNTA.has(numero) ||
    manifesto.blocks.some((b) => b.key === PERGUNTA_ANTIGA) ||
    (manifesto.retireBlockKeys ?? []).includes(PERGUNTA_ANTIGA)
  const retireBlockKeys = [
    ...new Set([
      ...(manifesto.retireBlockKeys ?? []),
      ...(tinhaPergunta ? [PERGUNTA_ANTIGA] : []),
      ...PRATICAS_ANTERIORES,
    ]),
  ]
  const blocosAntes = manifesto.blocks.filter(
    (b) => b.key !== PERGUNTA_ANTIGA && b.key !== BLOCO && !PRATICAS_ANTERIORES.includes(b.key),
  )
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
          key: MOMENTOS_REALIZADOR[i]?.key ?? `momento-${i + 1}`,
          title: MOMENTOS_REALIZADOR[i]?.title ?? `Momento ${i + 1}`,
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
  const { retireBlockKeys: _antigo, ...resto } = manifesto
  return {
    ...resto,
    blocks,
    sections,
    retireBlockKeys,
  }
}

function main() {
  const conferir = process.argv.includes('--check')
  const arquivos = readdirSync(AULAS)
    .filter((nome) => nome.endsWith('.manifesto.json'))
    .sort()
  if (arquivos.length !== 68) throw new Error(`Esperava 68 aulas, achei ${arquivos.length}.`)
  const diferentes: string[] = []
  for (const nome of arquivos) {
    const numero = Number(nome.slice(0, 2))
    const caminho = resolve(AULAS, nome)
    const atual = JSON.parse(readFileSync(caminho, 'utf8')) as Manifesto
    const novo = comFacaVoceRealizador(atual, numero)
    if (!isLearningManifest(novo)) throw new Error(`${nome}: o manifesto novo não é válido.`)
    // O roteiro é do `gerar_conteudo.py --faixa realizador` (flat 2D, 22/12/2026): a seção "Faça você" dele já cita
    // o jogo do catálogo. Este script só põe o jogo no manifesto.
    if (JSON.stringify(novo) === JSON.stringify(atual)) continue
    diferentes.push(nome)
    if (!conferir) writeFileSync(caminho, formatarJson(novo))
  }
  if (conferir && diferentes.length) {
    console.error(`Fora do catálogo (rode sem --check): ${diferentes.join(', ')}`)
    process.exit(1)
  }
  console.log(
    conferir
      ? 'As 68 aulas do Realizador têm o "Faça você" do catálogo.'
      : `Atualizadas: ${diferentes.length ? diferentes.join(', ') : 'nenhuma'}`,
  )
}

if (import.meta.main) main()
