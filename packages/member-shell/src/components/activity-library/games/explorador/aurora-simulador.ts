import type { ExploradorGameProps } from './tipos'

export type NaveProps = ExploradorGameProps<'aula_iv_computacao'>
export type Cenario = NaveProps['config']
export type Blocos = readonly number[]
export type PainelAurora = { config: Cenario; p: Blocos; passo: number; fim: boolean; erro: number }
export function nome(c: Cenario, p: Blocos, i: number) {
  return c.grupos[i]?.opcoes[p[i] ?? -1] ?? '…'
}
export const terreno = [true, false, false, true]
export const serie = [1, 0, 1, 1]
export const rochas = [1, 4, 2]
export const pista = [0, 1, 1, 0, 1]
export function valores(c: Cenario) {
  switch (c.cena) {
    case 'contar':
      return [2, 6, 4]
    case 'depurar':
      return [3, 4, 5]
    case 'medir':
      return serie
    case 'ficha':
    case 'vetor':
      return rochas
    case 'dobro':
      return [2, 4]
    case 'custo':
      return [1, 3]
    case 'contrato':
      return [2, 3, 4]
    default:
      return []
  }
}
export function ciclos(c: Cenario, p: Blocos) {
  switch (c.cena) {
    case 'ciclo':
      return [2, 4, 3][p[0]!] ?? 4
    case 'rota':
      return 2
    case 'jogo':
    case 'ajustar':
      return p.includes(-1)
        ? pista.length
        : pontuar(
            p,
            pista.map(() => 0),
          ).turno
    default:
      return valores(c).length || p.length
  }
}
export function disparo(c: Cenario, regra: number, x: number) {
  switch (c.cena) {
    case 'medir':
      return regra === 0 || x === (regra === 1 ? 1 : 0)
    case 'vetor':
      return regra === 2 || (regra === 1 ? x < 2 : x <= 2)
    default:
      return regra === 0 ? x < 4 : regra === 1 ? x >= 4 : x > 4
  }
}
export function mover(p: Blocos, n: number) {
  let x = 0,
    y = 2
  const visitados = [6]
  for (const v of p.slice(0, n)) {
    if (v === -1) break
    const a = x + Number(v === 0),
      b = y - Number(v === 1)
    if (a > 2 || b < 0) return { x, y, visitados, estado: 'Fora da pista' }
    x = a
    y = b
    visitados.push(y * 3 + x)
    if (x === 1 && y === 1) return { x, y, visitados, estado: 'Cratera' }
  }
  return { x, y, visitados, estado: x === 2 && y === 0 ? 'Na antena' : 'Em pista' }
}
export function simular(c: Cenario, p: Blocos, passo: number): string {
  const [a, b, d] = p as readonly [number, number, number]
  const l = (i: number) => nome(c, p, i)
  const it = valores(c).slice(0, passo)
  if (!passo || p.includes(-1)) return ''
  switch (c.cena) {
    case 'trilha':
      return mover(p, passo).estado
    case 'ciclo': {
      const casas = terreno.slice(0, passo)
      const pedras = b === 2 ? 0 : casas.filter(Boolean).length
      return (
        'Pedras • ' +
        pedras +
        '   |   Tentativas no vazio • ' +
        (b === 1 ? 0 : casas.filter((x) => !x).length)
      )
    }
    case 'contar':
    case 'depurar': {
      let n = 0
      for (const x of it) if (disparo(c, a, x)) n = b === 0 ? n + 1 : b === 1 ? n + x : 0
      return 'Contador • ' + n
    }
    case 'medir':
      return 'Energia • ' + it.filter((x) => disparo(c, a, x)).length * [1, 2, 4][b]! + ' unidades'
    case 'ficha':
    case 'vetor':
      return 'Cargas • ' + atualizar(c, p, passo).join(' · ')
    case 'dobro':
    case 'custo':
      return it.map((v) => v + ' → ' + calcular(c, p, v)).join('    /    ')
    case 'modulos': {
      let etapa = 0
      for (const x of p.slice(0, passo)) {
        if (x !== [1, 2, 0][etapa])
          return ['Sem posição', 'Garra vazia', 'Ordem interrompida'][etapa]!
        etapa++
      }
      return ['', 'Posição encontrada', 'Amostra na garra', 'Depósito • 1 amostra'][etapa]!
    }
    case 'reuso': {
      const lotes = p.slice(0, passo)
      const sul = lotes.includes(0) ? 2 : 0
      const norte = lotes.includes(1) ? 3 : lotes.includes(2) ? 2 : 0
      const repetiu = passo === 2 && (a === 0) === (b === 0)
      return (
        'Sul • ' +
        sul +
        '/2   Norte • ' +
        norte +
        '/3' +
        (repetiu ? ' • Base repetida' : ' • ' + (sul + norte) + ' viagens')
      )
    }
    case 'pacotes':
      return (
        'Recebido • ' +
        p
          .slice(0, passo)
          .map((k) => ['RA', 'AU', 'RO'][k])
          .join('')
      )
    case 'protocolo':
      return (
        (a === 0 ? '1 · 3 · 3' : '1 · 3') +
        (passo >= 2 ? ' + ' + (b + 1) : '') +
        (passo >= 3
          ? d === 0
            ? ' • Confirmação antecipada'
            : b === 1 && a === 1
              ? ' • AURORA confirmada'
              : ' • Falha na conferência'
          : '')
      )
    case 'compactar':
      return (
        'Restaurados • ' +
        p.slice(0, passo).reduce((s, x, i) => s + x + (i === 1 ? 1 : 2), 0) +
        ' pixels'
      )
    case 'rota':
      return 'A → ' + l(1) + (passo < 2 ? '' : a === 2 * b ? ' → D' : ' • Sem ligação com D')
    case 'grau':
      return 'Vizinhos de ' + l(0) + ' • ' + ['B, C', 'A, C', 'A, B, D', 'C'][a]
    case 'contrato':
      return a === 1 && b === 0
        ? it.map((x) => x + ' → ' + (x >= 3 ? 'Sim' : 'Não')).join('   /   ')
        : a !== 1
          ? 'Falta uma medida de carga'
          : 'A saída não informa se o veículo parte.'
    case 'versoes':
      return l(0) + ' • ' + (b ? 'Cópia criada' : 'Original sobrescrito')
    case 'sinal':
      return a === 0
        ? 'Código exposto'
        : a === 2
          ? 'Mensagem espalhada'
          : b === 2
            ? 'Verificação independente'
            : 'A origem não foi confirmada'
    case 'acesso':
      return a === 2
        ? 'O gravador ficou sem áudio'
        : b === 0
          ? 'Acesso extra a dados pessoais'
          : a === 1
            ? 'O microfone teve acesso mesmo fora de uso'
            : d === 1
              ? 'Acesso encerrado'
              : 'Acesso mantido'
    case 'forum':
      return a !== 1
        ? 'A ideia do colega ficou sem escuta'
        : b === 0
          ? 'As duas propostas vão a teste'
          : 'Faltou propor um teste em conjunto'
    case 'ajuda':
      return b === 1
        ? 'A mensagem circulou outra vez'
        : d === 0
          ? 'A pessoa ficou sem mediação'
          : 'Apoio solicitado em particular'
    case 'vida':
      return a === 0
        ? 'Faltaram materiais para fabricar'
        : b === 1
          ? 'Materiais descartados antes do uso'
          : d === 1
            ? 'Aparelhos substituídos • 0'
            : 'Aparelhos substituídos • 1'
    case 'coleta':
      return a === 0
        ? 'Dados pessoais ficaram acessíveis'
        : ['Risco de contaminação', 'Coleta especializada', 'Desmontagem insegura'][b]!
    case 'jogo':
    case 'ajustar':
      return pontuar(p, pista.map(() => 0).slice(0, passo)).texto
    case 'publicar':
      return a === 0
        ? 'Imagem sem autorização'
        : b === 1
          ? 'Crédito incompleto'
          : d === 0
            ? 'Público além do combinado'
            : 'Prévia do mural • Turma'
    default:
      return p
        .slice(0, passo)
        .map((_, i) => l(i))
        .join(' · ')
  }
}
export function pontuar(p: Blocos, escolhas: Blocos) {
  const meta = p[2]! + 1
  let soma = 0,
    turno = 0
  for (const faixa of escolhas) {
    if (soma >= meta || turno >= pista.length) break
    soma += pista[turno] === faixa ? [1, 2, 0][p[0]!]! : p[1]!
    turno++
  }
  return {
    soma,
    turno,
    terminou: soma >= meta || turno === pista.length,
    texto:
      soma +
      ' de ' +
      meta +
      ' pontos' +
      (soma >= meta ? ' • Meta atingida' : turno === pista.length ? ' • Fim da pista' : ''),
  }
}
export function calcular(c: Cenario, p: Blocos, v: number) {
  if (c.cena === 'dobro') {
    const n = p[0] === 0 ? 2 : v
    return p[1] === 0 ? n + 2 : p[1] === 1 ? n * 2 : n
  }
  const gasto = p[0] === 0 ? 3 : p[0] === 1 ? v + 3 : v * 3
  return 12 + (p[1] === 0 ? -gasto : gasto)
}
export function atualizar(c: Cenario, p: Blocos, passo: number) {
  return rochas.map((x, i) => {
    if (i >= passo || p.includes(-1)) return x
    if (c.cena === 'ficha') return p[0] === i ? [3, 5, 1][p[1]!]! : x
    return disparo(c, p[0]!, x) ? [2, x + 2, x - 1][p[1]!]! : x
  })
}
