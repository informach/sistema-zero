import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { createFaiscaGameState } from '@sistemazero/core/activity-games'
import { evaluateFaiscaGame } from '@sistemazero/core/activity-games/evaluate'
import { isInteractiveBlock } from '@sistemazero/core/learning'
import { FaiscaGameFields } from '../../src/components/activity-library/games/faisca-game-fields'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

for (let aula = 1; aula <= 12; aula++) {
  test('Explorador · computação · as cenas da aula ' + aula, async () => {
    const file =
      import.meta.dir +
      '/../../../../docs/aulas-interativas/explorador/computacao/nativo/aula-' +
      aula +
      '.manifesto.json'
    const bloco = JSON.parse(readFileSync(file, 'utf8')).blocks.at(-1).content
    if (!isInteractiveBlock(bloco) || bloco.activity.type !== 'faisca-game') throw Error(file)
    for (const momento of bloco.activity.momentos) {
      const { config, solution } = momento.interaction
      if (config.mechanic !== 'aula_exp_computacao' || solution?.mechanic !== 'aula_exp_computacao')
        throw Error(file)
      const el = document.createElement('div')
      document.body.append(el)
      const root = createRoot(el)
      let state = createFaiscaGameState(config)
      let marks = new Set<string>()
      const results: string[] = []
      function render() {
        root.render(
          <FaiscaGameFields
            id="aula"
            config={config}
            state={state}
            disabled={false}
            marks={marks}
            onChange={(v) => {
              state = v
              marks.clear()
              render()
            }}
            onSay={() => {}}
            onDecide={(v) => {
              state = v
              const r = evaluateFaiscaGame(config, solution!, v)
              results.push(r.result)
              marks = new Set(r.result === 'passed' ? ['concluida'] : (r.marks ?? []))
              render()
            }}
          />,
        )
      }
      // O "Ver como" mostra o gesto com uma peça que não é o começo da resposta (régua da Faísca).
      // Na obra o plano já vem montado (o conserto): ali não há "Ver como".
      if (!config.depois && config.cena !== 'obra') {
        const demo = document.createElement('div')
        document.body.append(demo)
        const raiz = createRoot(demo)
        await act(async () =>
          raiz.render(
            <FaiscaGameFields
              id="demo"
              config={config}
              state={createFaiscaGameState(config)}
              disabled={false}
              marks={new Set()}
              onChange={() => {}}
              onSay={() => {}}
            />,
          ),
        )
        const ver = Array.from(demo.querySelectorAll<HTMLButtonElement>('button')).find(
          (b) => b.textContent?.trim() === 'Ver como',
        )
        if (!ver) throw Error('Ver como: ' + config.cena)
        await act(async () => ver.click())
        const marcada = demo.querySelector<HTMLElement>(
          '.ix-pecas [data-destaque="true"], [data-grupo="0"][data-destaque="true"]',
        )
        const op = Number(marcada?.dataset.op ?? -1)
        expect(op >= 0).toBe(true)
        const mapa = config.cena === 'ponte' || config.cena === 'flor'
        const usadas = solution.planos.flatMap((p) => (mapa ? p : p.slice(0, 1)))
        if (config.cena !== 'entrega') expect(usadas.includes(op)).toBe(false)
        await act(async () => raiz.unmount())
        demo.remove()
      }
      async function toque(selector: string, i = 0) {
        const b = el.querySelectorAll<HTMLButtonElement>(selector)[i]
        if (!b || b.disabled) throw Error(selector)
        await act(async () => b.click())
      }
      await act(async () => render())

      try {
        async function escolher(nome: string) {
          const pos = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).findIndex(
            (b) => !b.hasAttribute('data-fg-drop') && b.textContent?.trim() === nome,
          )
          if (pos < 0) throw Error(c + ': ' + nome)
          await toque('button', pos)
        }
        const c = config.cena
        if (config.depois) {
          const acoes: Record<string, string[]> = {
            dentro: ['Verdadeiro', 'Falso'],
            fora: ['Falso', 'Verdadeiro'],
            mar: ['Mar', 'Atravessar'],
            ceu: ['Céu', 'Subir'],
            pintar: ['Tablet', 'Pintura'],
            gravar: ['Microfone', 'Gravador'],
            letra: ['Tecla A', 'Tela'],
            som: ['Botão', 'Caixa de som'],
            folhas: ['Número 3', 'Folhas'],
            canto: ['Gravação', 'Sabiá'],
            capa: ['Sol', 'Sol'],
            edicao: ['Coração', 'Nova'],
            busca: ['Coelho e comida', 'Guia de animais'],
            sugestao: ['Coelhos', 'Livro • pelos'],
            mural: ['Perguntar', 'Desenho'],
            segredo: ['Parar', 'Adulto de confiança'],
            maquinas: ['Somar', 'Avançar'],
            sites: ['Come feno', 'Clínica dos Bichos'],
            grupos: ['Todos têm roda', 'Avião'],
            torres: ['Falso', 'Verdadeiro'],
            aparelhos: ['Tablet', 'Leitor do caixa'],
            computador: ['Mouse', 'Impressora'],
            formas: ['Vermelho', '05/08'],
            sair: ['Sair da conta', 'Raio Azul'],
          }
          if (c === 'capa') {
            await escolher('Mudar cor')
            await escolher('Mudar legenda')
          }
          if (c === 'letra') {
            await escolher('Câmera')
            expect(marks.has('ajustar')).toBe(true)
          }
          const par = acoes[c]!
          if (c === 'sites') {
            // As escolhas só ligam depois da pesquisa nos dois navegadores.
            const escolha = () =>
              Array.from(el.querySelectorAll<HTMLButtonElement>('.ix-par button')).every(
                (b) => b.disabled,
              )
            expect(escolha()).toBe(true)
            await escolher('Busca Lupa')
            expect(escolha()).toBe(true)
            await escolher('Busca Foguete')
            expect(escolha()).toBe(false)
            expect(el.querySelectorAll('.ix-pagina').length).toBe(2)
            await escolher('Imagens')
            expect(el.querySelectorAll('.ix-foto').length).toBe(1)
          }
          await escolher(par[0]!)
          expect(marks.has('etapa-2')).toBe(true)
          await escolher(par[1]!)
          if (c === 'capa')
            expect(el.querySelector('.ix-convite')?.textContent).toContain('Vem brincar!')
          if (c === 'sugestao')
            expect(el.querySelector('.ix-livro')?.textContent).toContain('pelos')
        } else {
          // A chegada pode incluir uma pausa mesmo sem deslocamento. Espere a
          // próxima decisão do jogo, sem reproduzir os tempos da animação aqui.
          const testar = async () => {
            const antes = results.length
            await escolher('Testar')
            const limite = performance.now() + 5000
            while (results.length === antes && performance.now() < limite) {
              await act(async () => {
                await Bun.sleep(50)
              })
            }
            expect(results.length).toBe(antes + 1)
          }
          if (c === 'ponte' || c === 'flor') {
            await escolher('Ponte')
            await escolher(c === 'ponte' ? 'Barraca' : 'Flor')
            const completo = JSON.stringify(state)
            await toque('.ix-lugares button', 0)
            await escolher('Desfazer')
            expect(JSON.stringify(state)).toBe(completo)
          } else if (c === 'formatos') {
            await escolher('Mudar frase')
            for (const nome of ['Desenho', 'Gravador', 'Animação']) await escolher(nome)
            await testar()
            expect(marks.has('passo-0')).toBe(true)
            await escolher('Texto')
          } else if (c === 'obra' || c === 'entrega') {
            if (c === 'obra') for (let i = 0; i < 3; i++) await toque('.ix-lugares button', i)
            await escolher('Cima')
            await escolher('Direita')
            await escolher('Direita')
          } else if (c === 'faixa' || c === 'selo') {
            await toque('[data-grupo="0"]', c === 'faixa' ? 0 : 1)
            const passos = c === 'faixa' ? 3 : 2
            await escolher(String(passos))
          } else {
            await escolher('Até a bandeira')
            const passos = c === 'partida' ? 0 : 2
            await escolher(String(passos))
          }
          await testar()
        }
        expect(results.at(-1)).toBe('passed')
        if (c === 'formatos')
          expect(el.querySelector('.ix-mural b')?.textContent).toBe('Vem brincar!')
      } finally {
        await act(async () => root.unmount())
        el.remove()
      }
    }
  }, 20000)
}
