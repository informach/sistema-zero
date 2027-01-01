import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { OficinaDePratica } from '../src/components/oficinas-de-pratica'
import { Opcoes } from '../src/components/oficinas-de-pratica/pecas'

const base = resolve(import.meta.dir, '../../../docs/aulas-interativas')
function json(caminho: string) {
  return JSON.parse(readFileSync(resolve(base, caminho), 'utf8'))
}
function conferir(texto: unknown, onde: string) {
  const s = JSON.stringify(texto)
  // Menções a materiais virtuais e a personagens das histórias são válidas.
  const dependencia =
    /\b(?:em dupla|peça (?:a |para )?um adulto|jogar com um adulto|com alguém registrando|pedir que um adulto toque|recorte peças de .+?em papel quadriculado|materiais da casa|no seu caderno|na sua casa ou na rua|ditado a uma pessoa|pesquise na internet|abra o navegador|visite (?:um|dois) sites?|imprima a folha|desenhe dois cartões e uma folha)\b/i
  expect(s.match(dependencia)?.[0], onde).toBeUndefined()
}

const selecao = [
  ['computacao/nativo', 14, [3, 5, 6, 10, 14]],
  ['educacao-financeira/nativo', 13, [5, 7, 8, 9, 10, 11, 12]],
  ['matematica-olimpica/aulas', 45, [6, 7, 8, 13, 22, 29, 30, 43, 44, 45]],
] as const

test('Construtor · as oficinas estão nas aulas previstas e as 163 etapas continuam na atividade', () => {
  let momentos = 0
  for (const [pasta, numeros, oficinas] of selecao) {
    const onde = `construtor/${pasta}`
    const arquivos = readdirSync(resolve(base, onde)).filter((f) => f.endsWith('.manifesto.json'))
    expect(arquivos).toHaveLength(numeros)
    const presentes: number[] = []
    for (const f of arquivos) {
      const aula = json(`${onde}/${f}`)
      const atividade = aula.blocks.find((b: { key: string }) => b.key === 'faca-voce').content
        .activity
      conferir(atividade, f)
      momentos += atividade.momentos.length
      const html = renderToStaticMarkup(<OficinaDePratica activity={atividade} />)
      if (!html) continue
      expect(html).toContain('Opcional')
      expect(html).toContain('aria-haspopup="dialog"')
      expect(html).not.toContain('href=')
      presentes.push(Number(f.match(/\d+/)?.[0]))
    }
    expect(presentes.sort((a, b) => a - b)).toEqual([...oficinas])
  }
  expect(momentos).toBe(163)
})

test('Outras faixas que reutilizam o painel financeiro não oferecem a oficina do Construtor', () => {
  for (const faixa of ['inventor', 'arquiteto', 'visionario', 'realizador']) {
    const pasta = `${faixa}/educacao-financeira/nativo`
    for (const f of readdirSync(resolve(base, pasta)).filter((f) =>
      f.endsWith('.manifesto.json'),
    )) {
      const atividade = json(`${pasta}/${f}`).blocks.find(
        (b: { key: string }) => b.key === 'faca-voce',
      )?.content.activity
      if (atividade?.momentos)
        expect(renderToStaticMarkup(<OficinaDePratica activity={atividade} />)).toBe('')
    }
  }
})

test('Bibliotecas do Construtor · exercício, pistas e apoios sem dependência externa', () => {
  for (const pasta of [
    'matematica-olimpica/importacao',
    'educacao-financeira/importacao',
    'computacao',
  ]) {
    const dir = `construtor/bibliotecas/${pasta}`
    for (const f of readdirSync(resolve(base, dir)).filter((f) => f.endsWith('.json'))) {
      const pacote = json(`${dir}/${f}`)
      for (const a of pacote.activities ?? []) conferir(a.content.variants, `${f} · ${a.key}`)
    }
  }
})

test('Simulados · cada questão da versão selecionada é resolvida na tela', () => {
  const pasta = 'construtor/matematica-olimpica/simulados/importacao/'
  for (const [f, n] of [
    ['mirim-2-fase-1.v3', 15],
    ['mirim-2-fase-2.v4', 15],
    ['canguru-p.v3', 24],
    ['adaptado-canguru-e.v3', 24],
    ['computacao', 20],
  ] as const) {
    const pacote = json(
      f === 'computacao'
        ? 'construtor/computacao/avaliacoes/computacao-construtor-simulado-final.json'
        : `${pasta + f}.json`,
    )
    for (const v of pacote.activities[0].content.variants) {
      expect(v.steps).toHaveLength(n)
      for (const s of v.steps) {
        expect(s.workspace.kind).toBe('interactive')
        conferir(s.workspace.interaction, f)
      }
    }
  }
  const olitef = json('construtor/educacao-financeira/avaliacao/simulado.json')
  expect(olitef.questions).toHaveLength(15)
  conferir(olitef.questions, 'OLITEF')
})

test('entrar na aula não carrega os jogos das quatro coleções de oficinas', async () => {
  const result = await Bun.build({
    entrypoints: [resolve(import.meta.dir, '../src/components/oficinas-de-pratica/index.tsx')],
    target: 'browser',
    splitting: true,
    minify: true,
    external: ['react', 'react/jsx-runtime', 'lucide-react'],
  })
  expect(result.success).toBe(true)
  const entry = result.outputs.find((output) => output.kind === 'entry-point')
  expect(entry).toBeDefined()
  // Só o seletor e o botão. As oficinas completas têm mais de 30 KB.
  expect(entry!.size).toBeLessThan(8 * 1024)
})

// O fundo da opção marcada é claro. No papel de botão cheio, a letra era branca e sumia.
test('Oficinas · a opção escolhida continua legível', () => {
  const html = renderToStaticMarkup(
    <Opcoes rotulo="Legenda" itens={['1 pinta', '0 pinta']} valor={0} mudar={() => {}} />,
  )
  const botoes = html.match(/<button[^>]*>/g) ?? []
  expect(botoes).toHaveLength(2)
  expect(botoes[0]).toContain('aria-pressed="true"')
  expect(botoes[1]).toContain('aria-pressed="false"')
  const classe = (b: string) => b.match(/class="([^"]*)"/)?.[1]
  expect(classe(botoes[0] as string)).toBe(classe(botoes[1] as string))
})
