/**
 * Os jogos de hoje, como a plataforma os mostra: o texto de cada rodada vem do manifesto que se
 * importa no Admin e os textos para o adulto vêm do Core, os mesmos da gaveta "Para o adulto".
 * Nada é escrito aqui: mudou o jogo, muda o caderno.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { faiscaParadaDoJogo } from '../../../../../packages/community-kids/src/lib/faisca-biblioteca'
import {
  FAISCA_GAME_MECHANIC_GUIDE,
  type FaiscaGameMechanic,
  faiscaPagina,
} from '../../../../../packages/core/src/activity-games/index'
import { COMPLEMENTOS } from './complementos'

export const RAIZ = resolve(import.meta.dir, '../../../../..')
export type Faixa = 'faisca' | 'explorador'
export type Nivel = 'basico' | 'intermediario' | 'avancado'
export const NIVEIS: readonly Nivel[] = ['basico', 'intermediario', 'avancado']
export const NOME_DO_NIVEL = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
} as const

/** A parte vigente da biblioteca de cada nível (as partes anteriores já saíram do ar). */
const MANIFESTOS = {
  faisca: { basico: '02', intermediario: '02', avancado: '02' },
  explorador: { basico: '04', intermediario: '04', avancado: '03' },
} as const

export type Rodada = {
  pergunta: string
  /** A pergunta que aparece depois da montagem, com as escolhas. */
  segunda: { pergunta: string; escolhas: readonly string[]; certa: string } | null
  dica: string
  /** Nos cartões de desafio, a letra da alternativa certa. */
  letra: string
  resposta: string
  foto: string
}
export type Jogo = {
  nivel: Nivel
  numero: number
  titulo: string
  ensina: string
  conversa: string
  ajudar: readonly string[]
  observar: readonly string[]
  rever: { nivel: string; titulo: string } | null
  rodadas: Rodada[]
}

/** "Isso!" é a comemoração do Zappy; no caderno fica só o que explica. */
const semComemoracao = (t: string) => t.replace(/^(Isso|Achou)!\s*/, '')

// biome-ignore lint/suspicious/noExplicitAny: o manifesto é o JSON que o Admin importa e valida.
type Bruto = any

/** A segunda pergunta da rodada: `depois` (cartas) ou `porque` (frases). */
function segundaPergunta(config: Bruto, solucao: Bruto): Rodada['segunda'] {
  const [pergunta, escolhas, certa] = config.depois
    ? [config.depois, config.cartas, solucao.resposta]
    : config.porque
      ? [config.porque.pergunta, config.porque.itens, solucao.porque.certo]
      : [null, [], -1]
  if (!pergunta) return null
  if (typeof escolhas[certa] !== 'string') throw Error(`"${pergunta}": sem a escolha certa`)
  return { pergunta, escolhas, certa: escolhas[certa] }
}

export function jogosDa(faixa: Faixa): Jogo[] {
  const jogos = lerJogos(faixa)
  for (const chave of Object.keys(COMPLEMENTOS[faixa])) {
    const [nivel, rodada] = chave.split(' ')
    const [jogo, r] = (rodada as string).split('.').map(Number) as [number, number]
    const achou = jogos.find((j) => j.nivel === nivel && j.numero === jogo)?.rodadas[r - 1]
    if (!achou || achou.letra) throw Error(`complemento sem rodada: ${faixa} ${chave}`)
  }
  return jogos
}

function lerJogos(faixa: Faixa): Jogo[] {
  return NIVEIS.flatMap((nivel) => {
    const arquivo = resolve(
      RAIZ,
      `docs/aulas-interativas/${faixa}/bibliotecas/matematica-olimpica/importacao/matematica-${faixa}-${nivel}-${MANIFESTOS[faixa][nivel]}.json`,
    )
    return JSON.parse(readFileSync(arquivo, 'utf8')).activities.map((a: Bruto, i: number): Jogo => {
      const c = a.content
      const passos = c.variants[0].steps
      const mecanica: FaiscaGameMechanic = passos[0].workspace.interaction.config.mechanic
      const parada = faiscaParadaDoJogo(c.title, mecanica)
      if (!parada) throw Error(`${a.key}: "${c.title}" não está na trilha`)
      if (
        parada.trail.level !== nivel ||
        parada.trail.perfil !== faixa ||
        parada.stop.number !== i + 1
      )
        throw Error(`${a.key}: fora do lugar na trilha`)
      const pagina = faiscaPagina(parada.trail.level, parada.stop.number, parada.trail.perfil)
      if (!pagina) throw Error(`${a.key}: sem o texto para o adulto`)
      if (passos.length !== 3) throw Error(`${a.key}: esperava 3 rodadas`)
      return {
        nivel,
        numero: i + 1,
        titulo: c.title,
        ensina: parada.stop.skill ?? FAISCA_GAME_MECHANIC_GUIDE[mecanica].skill,
        conversa: parada.stop.home ?? FAISCA_GAME_MECHANIC_GUIDE[mecanica].home,
        ajudar: pagina.ajudar.filter((x) => x !== parada.stop.home),
        observar: pagina.observar,
        rever: parada.rever ? { nivel: parada.rever.nivel, titulo: parada.rever.stop.title } : null,
        rodadas: passos.map((p: Bruto, r: number): Rodada => {
          const it = p.workspace.interaction
          return {
            pergunta: it.prompt,
            segunda: segundaPergunta(it.config, it.solution),
            letra: it.config.card ? ('ABCDE'[it.solution.card.answer] as string) : '',
            dica: it.hints?.[0] ?? '',
            resposta: [
              COMPLEMENTOS[faixa][`${nivel} ${i + 1}.${r + 1}`],
              semComemoracao(it.solution.explanation),
            ]
              .filter(Boolean)
              .join(' '),
            foto: resolve(
              RAIZ,
              '.cache/caderno-da-familia',
              faixa,
              `${nivel}-${i + 1}-${r + 1}.png`,
            ),
          }
        }),
      }
    })
  })
}

if (import.meta.main) {
  for (const faixa of ['faisca', 'explorador'] as const) {
    const jogos = jogosDa(faixa)
    const maior = Math.max(...jogos.map((j) => [...j.ajudar, ...j.observar].join('').length))
    const semDica = jogos.flatMap((j) => j.rodadas).filter((r) => !r.dica).length
    console.log(
      faixa,
      jogos.length,
      'jogos; texto maior para o adulto:',
      maior,
      '; sem dica:',
      semDica,
    )
    for (const i of [0, 20, 45]) if (jogos[i]) console.log(JSON.stringify(jogos[i], null, 1))
  }
}
