import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  CASAS_DO_CON,
  createFaiscaGameState,
  etapaDoCon,
  etapasDoCon,
  type FaiscaGameConfig,
  type FaiscaGameSolution,
  jogadaCertaDoCon,
  lugarNoMapa,
  reaisDoCon,
  textoDaOrdem,
  valorNaLacuna,
} from '@sistemazero/core/activity-games'
import { AULAS_CONSTRUTOR_ANO } from '@sistemazero/core/activity-games/aulas-construtor-ano'
import { CONSTRUTOR_ANO_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-avancado'
import { CONSTRUTOR_ANO_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-basico'
import { CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-intermediario'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'
import {
  type Formato,
  FormatoDoPalco,
} from '../../src/components/activity-library/games/formato-do-palco'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

type DoAno = Extract<FaiscaGameConfig, { mechanic: 'aula_con_ano' }>
type Rodada = Readonly<{
  nome: string
  config: FaiscaGameConfig
  solution: FaiscaGameSolution
  formato?: Formato
}>

const RODADAS: Rodada[] = Object.entries(AULAS_CONSTRUTOR_ANO).flatMap(([aula, momentos]) =>
  momentos.flatMap((m, i) =>
    m.config.mechanic === 'aula_con_ano'
      ? [{ nome: `aula ${aula}.${i + 1}`, config: m.config, solution: m.solution }]
      : [],
  ),
)

/** Os jogos das bibliotecas, no desenho do palco deitado e, uma rodada sim e outra não, no em pé. */
const DAS_BIBLIOTECAS = Object.entries({
  básico: CONSTRUTOR_ANO_BASICO_ACTIVITIES,
  intermediário: CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES,
  avançado: CONSTRUTOR_ANO_AVANCADO_ACTIVITIES,
}).map(([nivel, jogos]) => ({
  nivel,
  rodadas: jogos.flatMap((jogo) =>
    jogo.rounds.flatMap(({ config, solution }, i): Rodada[] =>
      config.mechanic === 'aula_con_ano'
        ? [
            {
              nome: `${nivel} ${jogo.number}.${i + 1}`,
              config,
              solution,
              formato: i % 2 ? 'emPe' : 'deitado',
            },
          ]
        : [],
    ),
  ),
}))

const CARTAS = '[aria-label="Respostas"]'
const NUMERO = '[aria-label="Escolha o número"]'
const TECLADO = '[aria-label="Teclado de números"]'

/** Monta a rodada e joga só com toques, pelos nomes que o leitor de tela diz. */
async function jogar({ nome, config, solution, formato = 'aula' }: Rodada) {
  if (config.mechanic !== 'aula_con_ano' || solution.mechanic !== 'aula_con_ano')
    throw new Error(`${nome}: outra mecânica`)
  const c = config as DoAno
  const q = c.quadro
  const alvo = jogadaCertaDoCon(c, solution)
  if (!alvo) throw new Error(`${nome}: sem jogada certa`)
  let state: ActivityFaiscaGameState = createFaiscaGameState(config)
  let marks: ReadonlySet<string> = new Set()
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const avaliar = () => {
    const r = evaluateFaiscaGame(config, solution, state)
    marks = new Set(r.marks ?? [])
    return r
  }
  const render = () => {
    const mudou = (next: ActivityFaiscaGameState) => {
      state = next
      // A estimativa aceita continua valendo quando o quadro muda (`useEtapaDoCon`).
      marks = new Set(marks.has('quadro') ? ['quadro'] : [])
      render()
    }
    const decidiu = (next: ActivityFaiscaGameState) => {
      state = next
      avaliar()
      render()
    }
    root.render(
      <FormatoDoPalco.Provider value={formato}>
        <FaiscaGameFields
          id="con"
          config={config}
          state={state}
          disabled={false}
          marks={marks}
          onChange={mudou}
          onDecide={decidiu}
          onSay={() => {}}
        />
      </FormatoDoPalco.Provider>,
    )
  }
  await act(async () => render())
  const botoes = (dentro = '') => [
    ...container.querySelectorAll<HTMLElement>(`${dentro} button, ${dentro} [role="button"]`),
  ]
  const nomes = (dentro = '') => botoes(dentro).map((b) => b.getAttribute('aria-label') ?? '')
  const toque = async (label: string, dentro = '') => {
    const achado = botoes(dentro).find((b) => b.getAttribute('aria-label') === label)
    if (!achado)
      throw new Error(`${nome}: botão ausente: ${label} (há ${nomes(dentro).join(' | ')})`)
    if (achado instanceof HTMLButtonElement && achado.disabled)
      throw new Error(`${nome}: botão desligado: ${label}`)
    await act(async () => {
      achado.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
  }
  const vezes = async (n: number, label: string) => {
    for (let i = 0; i < n; i++) await toque(label)
  }
  const conferir = async () => {
    const r = avaliar()
    await act(async () => render())
    return r
  }
  const jogada = () => {
    if (state.play.mechanic !== 'aula_con_ano') throw new Error(nome)
    return state.play
  }
  const v = () => jogada().valores
  /** O contador com mais e menos leva o valor até o alvo. */
  const conta = async (i: number, oque: string) => {
    const falta = (alvo.valores[i] ?? 0) - (v()[i] ?? 0)
    await vezes(Math.abs(falta), `${falta < 0 ? 'Menos' : 'Mais'}: ${oque}`)
  }
  const etapa = () => etapaDoCon(c, jogada(), marks)
  const semNome = () =>
    botoes().filter((b) => !(b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).length

  expect(evaluateFaiscaGame(config, solution, state).result, nome).toBe('not_yet')
  // A estimativa vem antes do material, que ainda não se mexe.
  if (c.antes) {
    expect(etapa(), nome).toBe('antes')
    await toque(c.antes.cartas[alvo.antes ?? 0] ?? '', CARTAS)
    expect(etapa(), nome).toBe('quadro')
  }
  expect(semNome(), `${nome}: botão sem nome`).toBe(0)
  switch (q.tipo) {
    case 'casas': {
      const exps = v().map((_, i) => q.maior - i)
      for (const [i, cartao] of alvo.valores.entries()) {
        const casa = nomes().find((n) => n.startsWith(`Casa: ${CASAS_DO_CON[5 - (exps[i] ?? 0)]},`))
        await toque(casa ?? '')
        await toque(`Algarismo ${q.algarismos[cartao]}`)
      }
      break
    }
    case 'fichas':
      for (let n = 0; n < 12; n++) {
        const trocar = nomes().find((x) => x.startsWith('Trocar dez fichas'))
        if (!trocar) break
        await toque(trocar)
      }
      break
    case 'dinheiro':
      for (const [i, n] of alvo.valores.entries()) {
        const valor = reaisDoCon(q.pecas[i] ?? 0)
        await vezes(n, q.modo === 'repartir' ? `Dar ${valor} a cada um` : `Pôr ${valor}`)
      }
      break
    case 'posicoes':
      for (const [i, l] of q.linhas.entries()) {
        const dentro = `[role="group"][aria-label="${l.rotulo}"]`
        const [corte = 0, onde = 0] = alvo.valores.slice(i * 2, i * 2 + 2)
        if (l.cortes.length > 1) await toque(`Cortar em ${l.cortes[corte]} partes`, dentro)
        if (q.desenho === 'reta')
          for (let k = 0; k < onde; k++) await toque(`Um risco para a direita: ${l.rotulo}`, dentro)
        else await toque(`Parte ${onde}`, dentro)
      }
      break
    case 'cortar':
      for (const i of q.barras.keys()) await conta(i, `Cortes da barra ${i + 1}`)
      break
    case 'fila':
      for (const i of alvo.valores) {
        const item = q.itens[i]
        await toque(`${item?.nome ? `${item.nome}, ` : ''}${item?.rotulo}`)
      }
      break
    case 'razao':
      for (const [i, l] of q.linhas.entries()) await conta(i, `barras de ${l.nome}`)
      if (q.total) await conta(q.linhas.length, 'valor de cada barra')
      break
    case 'proporcao':
      for (const [i, l] of q.linhas.entries())
        for (const [j, coluna] of q.colunas.slice(1).entries()) {
          const k = i * (q.colunas.length - 1) + j
          const falta = ((alvo.valores[k] ?? 0) - (v()[k] ?? 0)) / l.passo
          await vezes(falta, `Mais: ${l.nome} para ${coluna} ${q.coisa}`)
        }
      break
    case 'mapa': {
      const casa = (i: number) => {
        const lugar = lugarNoMapa(q, [i % q.colunas, Math.floor(i / q.colunas)])
        const achada = nomes().find((n) => n === lugar || n.startsWith(`${lugar}, `))
        return achada ?? lugar
      }
      if (q.modo === 'achar')
        for (const [k, i] of alvo.valores.entries()) {
          const pedido = q.pedidos?.[k]
          if (pedido) await toque(`Achar ${lugarNoMapa(q, pedido)}`)
          await toque(casa(i))
        }
      else if (q.modo === 'seguir') for (const i of alvo.valores) await toque(casa(i))
      else
        for (const ordem of alvo.valores)
          await toque(textoDaOrdem(ordem, ordem > 9 ? 'casas' : q.estilo))
      break
    }
    case 'desenhar':
      for (const i of alvo.valores)
        await toque(
          `Ponto da coluna ${(i % q.colunas) + 1}, linha ${Math.floor(i / q.colunas) + 1}`,
        )
      break
    case 'esquadro': {
      const grupo = '[role="group"][aria-label^="O canto"]'
      for (const [i, x] of alvo.valores.entries()) {
        await toque(
          nomes().find((n) => n === `Canto ${i + 1}` || n.startsWith(`Canto ${i + 1},`)) ?? '',
        )
        const tipos = nomes(grupo)
        expect(tipos, nome).toHaveLength(3)
        await toque(tipos[x] ?? '', grupo)
      }
      break
    }
    case 'dividir':
      for (const i of alvo.valores) await toque(`Canto ${i + 1}`)
      break
    case 'metades':
      for (const i of alvo.valores) await toque(`Metade ${i + 1}`)
      break
    case 'volta':
      for (const i of alvo.valores) await toque(`Lado ${i + 1}`)
      break
    case 'canteiros':
      for (const [i] of alvo.valores.entries()) {
        const oque = nomes()
          .filter((n) => n.startsWith('Mais: '))
          .map((n) => n.slice(6))[i]
        await conta(i, oque ?? '')
      }
      break
    case 'solido':
      // Marca as faces que aparecem e gira o sólido até não faltar nenhuma.
      for (let volta = 0; volta < 40 && v().length < alvo.valores.length; volta++) {
        while (nomes().includes('Face sem número')) await toque('Face sem número')
        // Uma volta inteira de lado; depois, a tampa de cima; por fim, a de baixo.
        if (volta % 13 === 12) await vezes(volta < 13 ? 2 : 1, 'Girar para cima')
        else await toque('Girar para a direita')
        if (volta === 25) await vezes(5, 'Girar para baixo')
      }
      break
    case 'moldes':
      await toque(`Molde ${(alvo.valores[0] ?? 0) + 1}`)
      await toque('Dobrar o molde')
      break
    case 'grafico':
      for (const [i, n] of alvo.valores.entries()) {
        if (q.desenho === 'figuras') {
          await conta(i, `figuras de ${q.categorias[i]}`)
          continue
        }
        // Pelo teclado, o toque na coluna só a escolhe; os botões de baixo é que sobem.
        const coluna = botoes().filter((b) => /: \d+$/.test(b.getAttribute('aria-label') ?? ''))[i]
        await toque(coluna?.getAttribute('aria-label') ?? '')
        const subir = nomes().find((x) => x.startsWith('Mais: altura de ')) ?? ''
        await vezes(n, subir)
      }
      break
    case 'maquina':
      for (const [i, k] of alvo.valores.entries()) {
        const grupo = `[role="group"][aria-label^="Passo ${i + 1} da volta"]`
        await toque(nomes(grupo)[k] ?? '', grupo)
      }
      break
    case 'pratos': {
      const contadores = nomes()
        .filter((n) => n.startsWith('Mais: '))
        .map((n) => n.slice(6))
      const lugar = [0, 2, 1, 3]
      expect(contadores, nome).toHaveLength(4)
      for (const [k, oque] of contadores.entries()) await conta(lugar[k] ?? 0, oque)
      break
    }
    case 'aros': {
      const onde = [`só ${q.nomes[0]}`, 'os dois', `só ${q.nomes[1]}`, 'nenhum']
      for (const [i, d] of alvo.valores.entries()) {
        await toque(nomes().find((n) => n.startsWith(`${q.pessoas[i]?.nome}: `)) ?? '')
        const lugares = nomes().filter((n) => n.startsWith('Pôr em: '))
        expect(new Set(lugares).size, `${nome}: ${onde}`).toBe(4)
        await toque(lugares[d] ?? '')
        if (v()[i] !== d) throw new Error(`${nome}: ${q.pessoas[i]?.nome} foi parar em outro lugar`)
      }
      break
    }
    case 'marcar':
      for (const i of alvo.valores) await toque(String(q.numeros[i]))
      break
    case 'palitos':
      await vezes((alvo.valores[0] ?? 1) - 1, 'Pôr mais uma')
      break
    case 'ligar':
      for (const [i, r] of alvo.valores.entries()) {
        await toque(`História ${i + 1}: ${q.esquerda[i]}`)
        await toque(q.direita[r] ?? '', '[aria-label="Respostas para ligar"]')
      }
      break
    case 'juntar':
      for (const i of alvo.valores) await toque(String(q.numeros[i]))
      break
    case 'inventar': {
      const lacunas = q.partes.filter((p) => !('texto' in p))
      for (const [i, n] of alvo.valores.entries()) {
        const parte = lacunas[i]
        await toque(`Espaço ${i + 1}, ainda vazio`)
        const grupo = `[role="group"][aria-label="Escolhas do espaço ${i + 1}"]`
        if (parte && 'opcoes' in parte) await toque(parte.opcoes[n] ?? '', grupo)
        else if (parte && 'numero' in parte) {
          await toque('Mais', NUMERO)
          for (let k = 0; k < 200 && (v()[i] ?? 0) !== n; k++)
            await toque((v()[i] ?? 0) < n ? 'Mais' : 'Menos', NUMERO)
        }
      }
      break
    }
    case 'calendario':
      for (const salto of alvo.valores) await toque(salto === 7 ? 'Andar 1 semana' : 'Andar 1 dia')
      break
    case 'pizzas':
      await toque(`Cortar cada pizza em ${q.cortes[alvo.valores[0] ?? 0]} fatias`)
      await vezes(alvo.valores[1] ?? 0, 'Dar uma fatia a cada um')
      break
    case 'fotos':
      await toque(
        nomes('[aria-label="Fotos para escolher"]')[alvo.valores[0] ?? 0] ?? '',
        '[aria-label="Fotos para escolher"]',
      )
      break
    case 'movimentos':
      for (const [i, k] of alvo.valores.entries()) {
        const grupo = `[role="group"][aria-label="Caso ${i + 1}"]`
        await toque(nomes(grupo)[k] ?? '', grupo)
      }
      break
    case 'pilha':
      for (const k of alvo.valores) await toque(`Abrir a ${k + 1}ª camada`)
      break
    case 'contraexemplo':
      for (const i of alvo.valores) await toque(`Balão ${i + 1}, vermelho`)
      break
    case 'vezes':
      await vezes(
        alvo.valores[0] ?? 0,
        `Juntar mais ${q.nome.endsWith('o') ? 'um' : 'uma'} ${q.nome}`,
      )
      break
    case 'ano':
      // Os quadros do Explorador já jogam só com toques em `aula-exp-ano-dom.fixture.tsx`.
      state = { ...state, play: { ...jogada(), valores: [...alvo.valores] } }
      await act(async () => render())
      break
  }
  if (q.tipo !== 'solido') expect(v(), nome).toEqual(alvo.valores)
  let fim = await conferir()

  // O registro: o primeiro erro diz o porquê e volta para a lacuna, sem apagar o que está certo.
  const lacunas = c.lacunas ?? []
  const escrever = async (i: number, texto: string) => {
    for (const t of texto.replaceAll('.', '')) await toque(t === ',' ? 'Vírgula' : t, TECLADO)
    await toque('Pronto', TECLADO)
    expect(jogada().registro[i], `${nome}: lacuna ${i + 1}`).not.toBeNull()
  }
  for (const [i, l] of lacunas.entries()) {
    expect(etapa(), nome).toBe('registro')
    const certo = alvo.registro[i] ?? 0
    if (i === 0) {
      await escrever(i, valorNaLacuna(l, certo === 1 ? 2 : 1))
      expect([...marks], `${nome}: erro na lacuna`).toContain('lacuna-0')
    }
    await escrever(i, valorNaLacuna(l, certo))
    expect([...marks], `${nome}: lacuna ${i + 1}`).not.toContain(`lacuna-${i}`)
  }
  if (c.depois) {
    expect(etapa(), nome).toBe('cartas')
    const certa = alvo.resposta ?? 0
    const errada = certa === 0 ? 1 : 0
    await toque(c.depois.cartas[errada] ?? '', CARTAS)
    expect([...marks], nome).toContain(`carta-${errada}`)
    await toque(c.depois.cartas[certa] ?? '', CARTAS)
  }
  fim = await conferir()
  expect(fim.result, `${nome}: ${fim.feedback}`).toBe('passed')
  expect(semNome(), `${nome}: botão sem nome no fim`).toBe(0)
  await act(async () => root.unmount())
  container.remove()
}

test('todas as rodadas novas têm quadro e etapa que a tela conhece', () => {
  expect(RODADAS).toHaveLength(72)
  for (const { config, nome } of RODADAS)
    expect(etapasDoCon(config as DoAno).length, nome).toBeGreaterThan(0)
})
for (const [de, ate] of [
  [1, 15],
  [16, 30],
  [31, 45],
] as const)
  test(`as aulas ${de} a ${ate} jogam só com toques`, async () => {
    const daqui = RODADAS.filter((r) => {
      const aula = Number.parseInt(r.nome.slice(5), 10)
      return aula >= de && aula <= ate
    })
    const erros: string[] = []
    for (const r of daqui)
      await jogar(r).catch((e: unknown) => erros.push(e instanceof Error ? e.message : String(e)))
    expect(erros).toEqual([])
  }, 60_000)

for (const { nivel, rodadas } of DAS_BIBLIOTECAS)
  test(`os jogos da biblioteca do ${nivel} jogam só com toques`, async () => {
    expect(rodadas.length).toBeGreaterThanOrEqual(36)
    const erros: string[] = []
    for (const r of rodadas)
      await jogar(r).catch((e: unknown) => erros.push(e instanceof Error ? e.message : String(e)))
    expect(erros).toEqual([])
  }, 60_000)
