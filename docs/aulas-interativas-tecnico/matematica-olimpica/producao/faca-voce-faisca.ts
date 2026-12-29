#!/usr/bin/env bun
/**
 * A seção "Faça você" das 12 aulas do curso de matemática da Faísca (canvas de 17/12/2026).
 *
 * Roda DEPOIS do `gerar_conteudo.py` (que não escreve mais a pergunta de múltipla escolha da
 * Faísca: as alternativas saíam como "5.0" e a criança de 5–6 anos não lê). Para cada aula:
 * tira o bloco `verificacao` e a seção `revisao` (se ainda existirem), acrescenta, depois do
 * vídeo 2, o bloco interativo `faca-voce` (o jogo da Faísca com os dois momentos do catálogo
 * `AULAS_FAISCA` do core) e a seção `faca-voce` (intenção de aplicação, concluída pelo jogo).
 * O rascunho que já tinha a pergunta a aposenta por `retireBlockKeys`.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-faisca.ts          (escreve)
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-faisca.ts --check  (confere)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  AULAS_FAISCA,
  MOMENTOS_FAISCA,
} from '../../../../packages/core/src/activity-games/aulas-faisca'
import { isLearningManifest } from '../../../../packages/core/src/learning'

const AULAS = resolve(
  import.meta.dir,
  '../../../aulas-interativas/faisca/matematica-olimpica/aulas',
)
const BLOCO = 'faca-voce'
const PERGUNTA_ANTIGA = 'verificacao'

type Manifesto = {
  version: 5
  courseSlug: string
  lessonSlug: string
  title: string
  blocks: { key: string; [campo: string]: unknown }[]
  sections: { key: string; blockKeys: string[]; objective: string; [campo: string]: unknown }[]
  retireBlockKeys?: string[]
}

export function comFacaVoce(manifesto: Manifesto, numero: number): Manifesto {
  const momentos = AULAS_FAISCA[numero]
  if (!momentos) throw new Error(`A aula ${numero} não tem os momentos do "Faça você".`)
  const tinhaPergunta =
    manifesto.blocks.some((b) => b.key === PERGUNTA_ANTIGA) ||
    (manifesto.retireBlockKeys ?? []).includes(PERGUNTA_ANTIGA)
  const blocks = manifesto.blocks.filter((b) => b.key !== PERGUNTA_ANTIGA && b.key !== BLOCO)
  const sections = manifesto.sections.filter((s) => s.key !== 'revisao' && s.key !== BLOCO)
  const objetivo = sections[0]?.objective ?? manifesto.title
  blocks.push({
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
          key: MOMENTOS_FAISCA[i]?.key ?? `momento-${i + 1}`,
          title: MOMENTOS_FAISCA[i]?.title ?? `Momento ${i + 1}`,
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
  })
  sections.push({
    key: BLOCO,
    title: 'Faça você',
    objective: objetivo,
    intent: 'application',
    blockKeys: [BLOCO],
    workspaceKey: null,
    externalTool: null,
    pendingMedia: [],
    completion: { version: 1, blockIds: [BLOCO] },
  })
  const { retireBlockKeys: _antigo, ...resto } = manifesto
  return {
    ...resto,
    blocks,
    sections,
    ...(tinhaPergunta ? { retireBlockKeys: [PERGUNTA_ANTIGA] } : {}),
  }
}

/** O mesmo formato que o biome deixa (2 espaços, listas curtas numa linha não importam aqui). */
const texto = (valor: unknown) => `${JSON.stringify(valor, null, 2)}\n`

function main() {
  const conferir = process.argv.includes('--check')
  const arquivos = readdirSync(AULAS)
    .filter((nome) => nome.endsWith('.manifesto.json'))
    .sort()
  if (arquivos.length !== 12) throw new Error(`Esperava 12 aulas, achei ${arquivos.length}.`)
  const diferentes: string[] = []
  for (const nome of arquivos) {
    const numero = Number(nome.slice(0, 2))
    const caminho = resolve(AULAS, nome)
    const atual = JSON.parse(readFileSync(caminho, 'utf8')) as Manifesto
    const novo = comFacaVoce(atual, numero)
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
      ? 'As 12 aulas da Faísca têm o "Faça você" do catálogo.'
      : `Atualizadas: ${diferentes.length ? diferentes.join(', ') : 'nenhuma'}`,
  )
}

if (import.meta.main) main()
