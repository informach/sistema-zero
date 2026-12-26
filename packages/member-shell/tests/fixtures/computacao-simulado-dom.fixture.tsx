import { afterEach, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import {
  chaveDoJogo,
  JOGOS_DE_COMPUTACAO,
} from '../../src/components/activity-library/explorador-simulado/treino-computacao'
import { tentativaDoSimulado } from '../support/simulado-falso'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { SimuladoDoExplorador } = await import(
  '../../src/components/activity-library/explorador-simulado/simulado-do-explorador'
)

type Faixa = keyof typeof JOGOS_DE_COMPUTACAO
const FAIXAS = Object.keys(JOGOS_DE_COMPUTACAO) as Faixa[]
const montados: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const desmontar of montados.splice(0)) await desmontar()
  localStorage.clear()
})

/** O simulado final de Computação da faixa, publicado como o importador faz. */
function provaDa(faixa: Faixa) {
  const manifesto = parseActivityManifestJson(
    readFileSync(
      resolve(
        import.meta.dir,
        `../../../../docs/aulas-interativas/${faixa}/computacao/avaliacoes/computacao-${faixa}-simulado-final.json`,
      ),
      'utf8',
    ),
  )
  if (manifesto.kind !== 'library') throw Error('Simulado sem biblioteca')
  const publicacao = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(manifesto.activities[0]!.content, () => randomUUID()),
  )
  const questoes = publicacao.variants[0]!.steps.map((step) => {
    if (step.workspace.kind !== 'interactive' || step.workspace.interaction.kind !== 'choice')
      throw Error('Questão sem alternativas')
    const { config, solution } = step.workspace.interaction
    return {
      certa: solution.answerId,
      erradas: config.choices
        .map(({ id }) => id)
        .filter((id) => id !== solution.answerId && id !== 'blank'),
      porque: solution.feedbackByChoiceId ?? {},
      explicacao: solution.explanation,
      jogo: JOGOS_DE_COMPUTACAO[faixa][step.learning?.skillKey ?? '']!,
    }
  })
  return { publicacao, questoes }
}

async function montar(faixa: Faixa) {
  const { publicacao, questoes } = provaDa(faixa)
  const tentativa = tentativaDoSimulado(publicacao)
  const abertos: string[] = []
  const pedidos: unknown[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () =>
    root.render(
      <SimuladoDoExplorador
        initial={tentativa.view()}
        api={tentativa.api}
        {...(faixa === 'explorador' ? {} : { faixa })}
        onSair={() => {}}
        treinos={async (prova) => {
          pedidos.push(prova)
          return Object.fromEntries(
            Object.values(JOGOS_DE_COMPUTACAO[faixa]).map(([nivel, numero]) => [
              chaveDoJogo(nivel, numero),
              `#${nivel}-${numero}`,
            ]),
          )
        }}
        abrirTreino={(href) => abertos.push(href)}
      />,
    ),
  )
  montados.push(async () => {
    await act(async () => root.unmount())
    container.remove()
  })
  const esperar = async () => {
    for (let i = 0; i < 4; i++)
      await act(async () => {
        await new Promise((ok) => setTimeout(ok, 0))
      })
  }
  const botoes = () => [...container.querySelectorAll<HTMLButtonElement>('button')]
  const nome = (b: HTMLButtonElement) =>
    (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
  const tocar = async (rotulo: string | RegExp) => {
    const achado = botoes().find((b) =>
      typeof rotulo === 'string' ? nome(b) === rotulo : rotulo.test(nome(b)),
    )
    if (!achado) throw Error(`Botão ausente: ${rotulo} (há: ${botoes().map(nome).join(' | ')})`)
    await act(async () => achado.click())
    await esperar()
  }
  const marcar = (id: string) => tocar(new RegExp(`^${'ABCD'[Number(id.slice(6)) - 1]}: `))
  const texto = () => container.textContent ?? ''
  return { questoes, tentativa, abertos, pedidos, botoes, nome, tocar, marcar, texto, esperar }
}

for (const faixa of FAIXAS)
  test(`só com toques · ${faixa}: guardar e seguir, entregar faltando uma, corrigir e treinar`, async () => {
    const p = await montar(faixa)
    const total = p.questoes.length
    await p.tocar(/^Começar/)

    // A primeira: sem resposta, o botão só segue; com resposta, ele diz que guarda, e guardou.
    expect(p.botoes().some((b) => p.nome(b).startsWith('Guardar'))).toBe(false)
    await p.marcar(p.questoes[0]!.certa)
    expect(p.tentativa.chamadas.filter((c) => c.action === 'save').at(-1)?.choiceId).toBe(
      p.questoes[0]!.certa,
    )
    await p.tocar('Guardar e ir para a próxima')
    expect(p.texto()).toContain(`Questão 2 de ${total}`)

    if (faixa === 'explorador') {
      // "Anterior" volta para a questão de antes, com a resposta guardada.
      await p.tocar('Anterior')
      expect(p.botoes().some((b) => p.nome(b) === 'Anterior')).toBe(false)
      expect(p.texto()).toContain(`Questão 1 de ${total}`)
      const marcada = p.botoes().find((b) => b.getAttribute('aria-pressed') === 'true')
      expect(marcada ? p.nome(marcada).slice(0, 1) : null).toBe(
        'ABCD'[Number(p.questoes[0]!.certa.slice(6)) - 1]!,
      )
      await p.tocar('Guardar e ir para a próxima')
    }

    // A segunda errada, a quarta em branco e o resto certo.
    const errada = p.questoes[1]!.erradas[0]!
    for (let i = 1; i < total; i++) {
      expect(p.texto()).toContain(`Questão ${i + 1} de ${total}`)
      if (i !== 3) await p.marcar(i === 1 ? errada : p.questoes[i]!.certa)
      for (let vez = 0; vez < 3; vez++) {
        if (i + 1 < total && p.texto().includes(`Questão ${i + 2} de ${total}`)) break
        // A ação principal é sempre a última do pé.
        const seguir = p
          .botoes()
          .filter((b) =>
            /^(Guardar e|Próxima|Continuar|Ir para|Ver as questões|Ver o plano|Revisar e entregar)/.test(
              p.nome(b),
            ),
          )
          .at(-1)
        if (!seguir) break
        await p.tocar(p.nome(seguir))
      }
    }
    // Antes de entregar, nada de acerto na tela.
    expect(p.texto()).not.toContain('Acertou')
    await p.tocar(/^Entregar/)
    expect(p.texto()).toContain('Falta a questão 4')
    await p.tocar(/^Entregar (assim|mesmo)/)

    const entregues = p.tentativa.chamadas.filter((c) => c.action === 'submit')
    expect(entregues.map((c) => c.choiceId)).toEqual(
      p.questoes.map((q, i) => (i === 1 ? errada : i === 3 ? 'blank' : q.certa)),
    )
    expect(p.pedidos).toEqual([{ financas: false, computacao: true }])

    // O resultado diz o que treinar, com o jogo de cada questão.
    const [, , titulo] = p.questoes[1]!.jogo
    expect(p.texto()).toContain(`jogo ${titulo}`)
    await p.tocar(/^Ver a correção/)
    expect(p.texto()).toContain(p.questoes[1]!.porque[errada]!)
    expect(p.texto()).toContain(p.questoes[1]!.explicacao)
    await p.tocar(`Treinar: ${titulo}`)
    const [nivel, numero] = p.questoes[1]!.jogo
    expect(p.abertos).toEqual([`#${nivel}-${numero}`])
  })
