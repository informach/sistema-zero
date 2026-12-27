/** Compartilhada entre aulas e provas, sem carregar questões ou cartões de consulta. */
export const CONFIRA_A_CONTA = 'Confira a conta'
/** O visor guarda até 40 caracteres. */
export const VISOR_MAXIMO = 40

/**
 * A conta do visor: números com vírgula, + − × ÷, parênteses e %. O % divide por 100 (`80×25%` =
 * 20), mas depois de + ou − é do valor anterior, como no celular (`200+10%` = 220). O resultado
 * vem com vírgula (e com "−" se negativo, para continuar a conta); conta incompleta, ÷ 0 ou fora do
 * alcance: "Confira a conta".
 */
export function calcularExpressao(expressao: string): string {
  const t = expressao.replace(/\s/g, '').replace(/,/g, '.')
  let i = 0
  const falhou = (): never => {
    throw new Error('conta')
  }
  const porCento = (v: number) => {
    let valor = v
    while (t[i] === '%') {
      i++
      valor /= 100
    }
    return valor
  }
  const numero = (): number => {
    if (t[i] === '(') {
      i++
      const v = soma()
      if (t[i] !== ')') falhou()
      i++
      return porCento(v)
    }
    if (t[i] === '−') {
      i++
      return -numero()
    }
    const achado = /^\d+(\.\d+)?/.exec(t.slice(i))
    if (!achado) return falhou()
    i += achado[0].length
    return porCento(Number(achado[0]))
  }
  const produto = (): number => {
    let v = numero()
    while (t[i] === '×' || t[i] === '÷') {
      const op = t[i++]
      const w = numero()
      if (op === '÷' && w === 0) falhou()
      v = op === '×' ? v * w : v / w
    }
    return v
  }
  function soma(): number {
    let v = produto()
    while (t[i] === '+' || t[i] === '−') {
      const op = t[i++]
      const inicio = i
      let w = produto()
      // "200 + 10%": o % é do valor anterior.
      if (/^\d+(\.\d+)?%$/.test(t.slice(inicio, i))) w = v * w
      v = op === '+' ? v + w : v - w
    }
    return v
  }
  try {
    if (!t) return CONFIRA_A_CONTA
    const v = soma()
    if (i !== t.length || !Number.isFinite(v)) return CONFIRA_A_CONTA
    const arredondado = Math.round(v * 1e8) / 1e8
    const texto = String(Math.abs(arredondado))
    if (/e/i.test(texto)) return CONFIRA_A_CONTA
    return `${arredondado < 0 ? '−' : ''}${texto.replace('.', ',')}`
  } catch {
    return CONFIRA_A_CONTA
  }
}

export type TeclaDaCalculadora = Readonly<{ tecla: string; aria: string }>
const ARIA_DA_TECLA: Readonly<Record<string, string>> = {
  '÷': 'dividir',
  '×': 'vezes',
  '−': 'menos',
  '+': 'mais',
  '=': 'igual',
  C: 'limpar',
  '⌫': 'apagar',
  '%': 'por cento',
  ',': 'vírgula',
}
/** O teclado, na ordem da tela: 4 colunas, o "=" na linha inteira. */
export const TECLAS_DA_CALCULADORA: readonly TeclaDaCalculadora[] = [
  '7',
  '8',
  '9',
  '÷',
  '4',
  '5',
  '6',
  '×',
  '1',
  '2',
  '3',
  '−',
  '0',
  ',',
  '%',
  '+',
  'C',
  '⌫',
  '(',
  ')',
  '=',
].map((tecla) => ({ tecla, aria: ARIA_DA_TECLA[tecla] ?? tecla }))

/** Uma tecla no visor: o visor novo e se uma conta deu certo (o "=" com resultado). */
export function teclarNaCalculadora(
  visor: string,
  tecla: string,
): Readonly<{ visor: string; calculou: boolean }> {
  const atual = visor === CONFIRA_A_CONTA ? '' : visor
  if (tecla === 'C') return { visor: '', calculou: false }
  if (tecla === '⌫') return { visor: atual.slice(0, -1), calculou: false }
  if (tecla === '=') {
    if (!atual) return { visor: '', calculou: false }
    const resultado = calcularExpressao(atual)
    return { visor: resultado, calculou: resultado !== CONFIRA_A_CONTA }
  }
  return { visor: `${atual}${tecla}`.slice(0, VISOR_MAXIMO), calculou: false }
}
