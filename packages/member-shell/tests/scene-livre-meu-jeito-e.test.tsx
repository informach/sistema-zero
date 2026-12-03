import { describe, expect, test } from 'bun:test'
import {
  discoveryGuidance,
  type ExperimentationActivity,
  initialExperiment,
  type SceneAction,
  type SceneStart,
  type SceneState,
  stepExperiment,
} from '@sistemazero/core/learning/scene'
import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DiscoveryContext } from '../src/components/scene-discovery-frame'
import {
  LivreCopyVsOriginal,
  METAS_DA_COPIA,
  proximoGestoDaCopia,
} from '../src/components/scene-livre/copy-vs-original'

/**
 * O Jogo do Meu Jeito em exploração livre (02/11/2026): `copy-vs-original`, `published-copy`,
 * `same-rules-new-skin`, `sheet-vs-sprite`, `two-clocks` e `unique-names`. Só a IDEIA na tela (com a
 * exceção das aulas 6 e 7, em que o bloco é o conceito); o que cada caso faz só aparece depois do teste
 * daquele caso, e o botão em destaque é o gesto que a fala do Zappy pede.
 */
type Cena = 'copy-vs-original'
const METAS: Record<Cena, readonly string[]> = {
  'copy-vs-original': METAS_DA_COPIA,
}
const TELAS: Record<Cena, ComponentType> = {
  'copy-vs-original': LivreCopyVsOriginal,
}
const caso = (scene: Cena) => {
  const activity: ExperimentationActivity = {
    type: 'experimentation',
    scene,
    cenario: 'meu-jeito',
    setup: { freeExploration: true, goals: [...METAS[scene]] },
  }
  const start: SceneStart = { scene, setup: activity.setup }
  // Os gestos passam pela SESSÃO de verdade (`stepExperiment`), como no player: na exploração livre o
  // `reset` dela é o "Recomeçar experiência", que apaga tudo. `passo` continua da última sessão.
  let sessao = initialExperiment(start)
  const play = (actions: SceneAction[]) => {
    sessao = actions.reduce((x, a) => stepExperiment(start, x, a).session, initialExperiment(start))
    return sessao.state
  }
  const passo = (_atual: SceneState, a: SceneAction) => {
    sessao = stepExperiment(start, sessao, a).session
    return sessao.state
  }
  const fala = (s: SceneState) => discoveryGuidance(activity, s)?.id
  const tela = (s: SceneState, running = false) => {
    const Tela = TELAS[scene]
    return renderToStaticMarkup(
      <DiscoveryContext.Provider
        value={{
          activity,
          state: s,
          dispatch: () => {},
          running,
          setRunning: () => {},
          tick: () => {},
          instruction: 'Fala do Zappy',
          dialogue: (text) => <p>{text}</p>,
          tools: null,
        }}
      >
        <Tela />
      </DiscoveryContext.Provider>,
    )
  }
  return { activity, play, passo, fala, tela }
}
const texto = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
/** O nome de cada botão em destaque (o `aria-label`, ou o texto). */
const destaques = (html: string) =>
  [...html.matchAll(/<button([^>]*data-tom="gesto"[^>]*)>([\s\S]*?)<\/button>/g)].map(
    (m) => /aria-label="([^"]*)"/.exec(m[1] ?? '')?.[1] ?? texto(m[2] ?? '').trim(),
  )
const SO_A_IDEIA = /\bregra|\bbloco|\bcódigo|\bcomando|\bsprite/i

/**
 * Segue o destaque, gesto a gesto, até a fala de conclusão: em cada passo, o botão aceso é o do gesto,
 * e o gesto leva às metas. `rodando` simula o relógio do player (o ▶ que a tela solta).
 */
function seguirODestaque(
  scene: Cena,
  proximo: (
    fala: string | undefined,
    s: SceneState,
    rodando: boolean,
  ) => {
    acao: SceneAction | 'rodar' | 'esperar'
    rotulo: string | null
  } | null,
  { rodando: rodandoNoComeco = false, tempoPorGesto = 0 } = {},
) {
  const { play, passo, fala, tela } = caso(scene)
  let s = play([])
  let rodando = rodandoNoComeco
  for (let i = 0; i < 80 && fala(s) !== `${scene}-complete`; i++) {
    const p = proximo(fala(s), s, rodando)
    expect(p).not.toBeNull()
    if (!p) break
    expect([fala(s), destaques(tela(s, rodando))]).toEqual([fala(s), p.rotulo ? [p.rotulo] : []])
    if (p.acao === 'rodar') rodando = true
    else if (p.acao === 'esperar') s = passo(s, { type: 'advance', seconds: 0.5 })
    else {
      s = passo(s, p.acao)
      if (p.acao.type === 'restart-case') rodando = false
      if (rodando && tempoPorGesto) s = passo(s, { type: 'advance', seconds: tempoPorGesto })
    }
  }
  expect(fala(s)).toBe(`${scene}-complete`)
  for (const meta of METAS[scene]) expect(s.evidence.discoveries).toContain(meta)
  return s
}

describe('Meu Jeito (E): as telas falam só da ideia', () => {
  const casos: [Cena, SceneAction[][]][] = [
    [
      'copy-vs-original',
      [[], [{ type: 'export-file' }], [{ type: 'export-file' }, { type: 'import-file' }]],
    ],
  ]
  test.each(casos)('%s: sem regra, bloco nem código', (scene, estados) => {
    const { play, tela } = caso(scene)
    for (const acoes of estados) expect(texto(tela(play(acoes)))).not.toMatch(SO_A_IDEIA)
  })
})

describe('Meu Jeito (E): os rótulos de todos os controles', () => {
  const ROTULOS: Record<Cena, string[]> = {
    'copy-vs-original': [
      'Baixar o projeto',
      'Importar no Estúdio',
      'Cor da nave da aula',
      'Cor da nave do Estúdio',
      'azul',
      'rosa',
      'verde',
      'laranja',
      'Recomeçar experiência',
    ],
  }
  test.each(Object.keys(ROTULOS) as Cena[])('%s', (scene) => {
    const { play, tela } = caso(scene)
    const lido = texto(tela(play([])))
    for (const rotulo of ROTULOS[scene]) expect(lido).toContain(rotulo)
  })
})

describe('Meu Jeito (E): o que cada caso faz só aparece depois do teste', () => {
  const REVELA: [Cena, SceneAction[], string, string[]][] = [
    [
      'copy-vs-original',
      [{ type: 'export-file' }],
      'Sai um arquivo com uma cópia; o jogo continua na aula',
      ['A cópia vira um projeto seu no Estúdio', 'Só aquele lado muda; o outro fica como estava'],
    ],
  ]
  test.each(REVELA)('%s', (scene, primeiro, resposta, outras) => {
    const { play, tela } = caso(scene)
    const antes = texto(tela(play([])))
    for (const r of [resposta, ...outras]) expect(antes).not.toContain(r)
    expect(antes).toContain('Teste para descobrir')
    const depois = texto(tela(play(primeiro)))
    expect(depois).toContain(resposta)
    for (const r of outras) expect(depois).not.toContain(r)
  })
})

describe('Meu Jeito (E): o destaque é o gesto do Zappy, e segui-lo completa as metas', () => {
  test('copy-vs-original', () => {
    seguirODestaque('copy-vs-original', (fala, s) => {
      const g = proximoGestoDaCopia(fala, s.copies)
      if (!g) return null
      if (g.gesto === 'baixar') return { acao: { type: 'export-file' }, rotulo: 'Baixar o projeto' }
      if (g.gesto === 'importar')
        return { acao: { type: 'import-file' }, rotulo: 'Importar no Estúdio' }
      return {
        acao: { type: 'recolor', side: 'studio', color: g.cor },
        rotulo: `Nave do Estúdio ${g.cor}`,
      }
    })
  })
})
