// Gramática decimal compartilhada pela calculadora e pela planilha. Não executa código.
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 6, useGrouping: false })
export const exibir = (v: number) => decimal.format(v)
export function calcular(texto: string, ler?: (celula: string) => number) {
  const partes = texto.toUpperCase().match(/[A-ZÁÉÍÓÚ]+\d*|\d+(?:[.,]\d+)?|[<>]=|<>|[^\s]/g) ?? []
  let pos = 0
  const ver = () => partes[pos] ?? ''
  const aceita = (s: string) => ver() === s && ++pos
  function falha(): never {
    throw Error('Confira a expressão')
  }
  if (partes.length > 150) falha()
  function termo(): number {
    if (aceita('-')) return -termo()
    if (aceita('+')) return termo()
    if (aceita('(')) {
      const v = comparar()
      if (!aceita(')')) falha()
      return v
    }
    const t = partes[pos++] ?? ''
    if (/^\d/.test(t)) return Number(t.replace(',', '.'))
    if (!ler) falha()
    if (/^[A-Z]\d+$/.test(t)) return ler(t)
    if (!aceita('(')) falha()
    const valores: number[] = []
    do {
      if (/^[A-Z]\d+$/.test(ver()) && partes[pos + 1] === ':') {
        const de = ver()
        pos += 2
        const ate = ver()
        pos++
        if (!/^[A-Z]\d+$/.test(ate)) falha()
        const fim = Number(ate.slice(1))
        if (fim > 200 || fim < Number(de.slice(1)) || de.charCodeAt(0) > ate.charCodeAt(0)) falha()
        for (let c = de.charCodeAt(0); c <= ate.charCodeAt(0); c++)
          for (let i = Number(de.slice(1)); i <= fim; i++)
            valores.push(ler(String.fromCharCode(c) + i))
      } else valores.push(comparar())
    } while (aceita(';'))
    if (!aceita(')')) falha()
    if (t === 'SE' && valores.length === 3) return valores[0] ? valores[1]! : valores[2]!
    const soma = valores.reduce((s, x) => s + x, 0)
    if (t === 'MÍNIMO' || t === 'MINIMO') return Math.min(...valores)
    if (t === 'MÁXIMO' || t === 'MAXIMO') return Math.max(...valores)
    if (t === 'SOMA') return soma
    if (t === 'MEDIA' || t === 'MÉDIA') return soma / valores.length
    return falha()
  }
  function potencia(): number {
    let x = termo()
    if (aceita('%')) x /= 100
    return aceita('^') ? x ** potencia() : x
  }
  function produto() {
    let x = potencia()
    while (true) {
      if (aceita('*') || aceita('×')) x *= potencia()
      else if (aceita('/') || aceita('÷')) {
        const d = potencia()
        if (!d) throw Error('Divisão por zero')
        x /= d
      } else return x
    }
  }
  function soma() {
    let x = produto()
    while (true) {
      if (aceita('+')) x += produto()
      else if (aceita('-')) x -= produto()
      else return x
    }
  }
  function comparar(): number {
    const x = soma()
    if (aceita('=')) return Number(x === soma())
    if (aceita('<>')) return Number(x !== soma())
    if (aceita('>=')) return Number(x >= soma())
    if (aceita('<=')) return Number(x <= soma())
    if (aceita('>')) return Number(x > soma())
    if (aceita('<')) return Number(x < soma())
    return x
  }
  const resultado = comparar()
  if (pos !== partes.length || !Number.isFinite(resultado)) falha()
  return resultado
}
export const letra = (j: number) => String.fromCharCode(65 + j)
export const endereco = (i: number, j: number) => letra(j) + i
export type Resultado = { texto: string; valor?: number; erro?: string }
export function avaliar(grade: string[][]): Resultado[][] {
  const caminho = new Set<string>(),
    cache = new Map<string, number>()
  function ler(id: string): number {
    const salvo = cache.get(id)
    if (salvo !== undefined) return salvo
    if (caminho.has(id)) throw Error('Referência circular')
    if (caminho.size > 50) throw Error('Muitas referências')
    const valor = grade[Number(id.slice(1))]?.[id.charCodeAt(0) - 65]?.trim()
    if (!valor || Number(id.slice(1)) === 0) throw Error(`Confira ${id}`)
    caminho.add(id)
    try {
      const x = valor.startsWith('=')
        ? calcular(valor.slice(1), ler)
        : Number(valor.replace(',', '.'))
      if (!Number.isFinite(x)) throw Error(`Valor inválido em ${id}`)
      cache.set(id, x)
      return x
    } finally {
      caminho.delete(id)
    }
  }
  return grade.map((linha, i) =>
    linha.map((texto, j) => {
      if (!i || !texto.trim()) return { texto }
      try {
        const valor = ler(endereco(i, j))
        return { texto: exibir(valor), valor }
      } catch (e) {
        return texto.trim().startsWith('=')
          ? { texto: '⚠', erro: e instanceof Error ? e.message : 'Erro' }
          : { texto }
      }
    }),
  )
}
export function importarCSV(s: string) {
  const falha = () => {
    throw Error('Use CSV com cabeçalho, até 200 linhas e 26 colunas.')
  }
  if (!s.trim() || s.length > 500000) falha()
  const sep = s.split(/\r?\n/)[0]?.includes(';') ? ';' : ','
  const linhas: string[][] = []
  let linha: string[] = [],
    campo = '',
    aspas = false
  const encerrar = () => {
    if (campo.length > 500 || linha.length >= 26) falha()
    linha.push(campo)
    campo = ''
  }
  s = s.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  for (let i = 0; i < s.length; i++) {
    const v = s[i]
    if (v === '"') {
      if (aspas && s[i + 1] === '"') {
        campo += '"'
        i++
      } else aspas = !aspas
    } else if (!aspas && v === sep) encerrar()
    else if (!aspas && v === '\n') {
      encerrar()
      linhas.push(linha)
      linha = []
      if (linhas.length > 201) falha()
    } else campo += v
  }
  if (aspas) falha()
  if (campo || linha.length) {
    encerrar()
    linhas.push(linha)
  }
  if (linhas.length < 2 || linhas.length > 201) falha()
  const qtd = Math.max(...linhas.map((l) => l.length))
  return linhas.map((l) => Array.from({ length: qtd }, (_, i) => l[i] ?? ''))
}
export function csv(grade: string[][]) {
  return (
    '\uFEFF' +
    avaliar(grade)
      .map((l) =>
        l
          .map(({ texto, valor }) => {
            const seguro = valor === undefined && /^\s*[=+@-]/.test(texto) ? `'${texto}` : texto
            return `"${seguro.replaceAll('"', '""')}"`
          })
          .join(';'),
      )
      .join('\r\n')
  )
}
