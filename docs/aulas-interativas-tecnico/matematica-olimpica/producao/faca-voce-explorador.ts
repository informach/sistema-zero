#!/usr/bin/env bun
/**
 * A seção "Faça você" das 32 aulas do curso de matemática do Explorador (canvas de 17/12/2026).
 *
 * Roda DEPOIS do `gerar_conteudo.py` (que não escreve mais a pergunta de múltipla escolha do
 * Explorador: as alternativas saíam como "541.0"). Para cada aula: tira o bloco `verificacao` e a
 * seção `revisao` (se ainda existirem) e põe o bloco interativo `faca-voce` (o jogo com os
 * momentos do catálogo `AULAS_EXPLORADOR` do core) com a sua seção (intenção de aplicação,
 * concluída pelo jogo). Nas aulas 1 a 13 a seção entra antes do vídeo 3 (`conferir`, o engano comum
 * que fecha a aula); nas aulas 14 a 32, que não têm esse vídeo, depois do último. O rascunho que já
 * tinha a pergunta a aposenta por `retireBlockKeys`, e as outras aposentadorias do gerador continuam.
 *
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-explorador.ts          (escreve)
 *   bun docs/aulas-interativas-tecnico/matematica-olimpica/producao/faca-voce-explorador.ts --check  (confere)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  AULAS_EXPLORADOR,
  MOMENTOS_EXPLORADOR,
} from '../../../../packages/core/src/activity-games/aulas-explorador'
import { isLearningManifest } from '../../../../packages/core/src/learning'

const AULAS = resolve(
  import.meta.dir,
  '../../../aulas-interativas/explorador/matematica-olimpica/aulas',
)
const BLOCO = 'faca-voce'
const PERGUNTA_ANTIGA = 'verificacao'
/** A seção do vídeo 3 (aulas 1 a 13): o "Faça você" vem logo antes dela. */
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

export function comFacaVoceExplorador(manifesto: Manifesto, numero: number): Manifesto {
  const momentos = AULAS_EXPLORADOR[numero]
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
          key: momento.nome?.key ?? MOMENTOS_EXPLORADOR[i]?.key ?? `momento-${i + 1}`,
          title: momento.nome?.title ?? MOMENTOS_EXPLORADOR[i]?.title ?? `Momento ${i + 1}`,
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
  // As outras aposentadorias (os vídeos 3 a 6 das aulas 1 a 13, que saíram na revisão de 22/12/2026)
  // vêm do gerador e continuam, depois da pergunta antiga.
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
  const esperadas = Object.keys(AULAS_EXPLORADOR).length
  if (arquivos.length !== esperadas)
    throw new Error(`Esperava ${esperadas} aulas, achei ${arquivos.length}.`)
  const diferentes: string[] = []
  for (const nome of arquivos) {
    const numero = Number(nome.slice(0, 2))
    const caminho = resolve(AULAS, nome)
    const atual = JSON.parse(readFileSync(caminho, 'utf8')) as Manifesto
    const novo = comFacaVoceExplorador(atual, numero)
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
      ? `As ${esperadas} aulas do Explorador têm o "Faça você" do catálogo.`
      : `Atualizadas: ${diferentes.length ? diferentes.join(', ') : 'nenhuma'}`,
  )
}

if (import.meta.main) main()
