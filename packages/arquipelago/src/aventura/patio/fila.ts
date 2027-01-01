import type { Plataforma } from '@sistemazero/arquipelago-contracts'
import {
  aplicar,
  lerRegistro,
  type PedidoPatio,
  PedidoPatioSchema,
  type Registro,
} from '@sistemazero/arquipelago-contracts/patio/registro'

export function filaPatio(
  inicial: Registro,
  servico: Pick<Plataforma['servico'], 'buscar'>,
  signal: AbortSignal,
  perfil: string,
  armazenamento?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  somenteLeitura = false,
) {
  // Suporte pode experimentar a ilha sem tocar na fila nem no progresso da pessoa.
  if (somenteLeitura) armazenamento = undefined
  const chave = 'arquipelago.patio.1.' + perfil
  const fila: PedidoPatio[] = []
  let atual = inicial,
    desativado = false,
    atraso = 1000,
    falhou = false
  let tarefa: Promise<void> | undefined, timer: ReturnType<typeof setTimeout> | undefined
  function guardar() {
    try {
      if (fila.length) armazenamento?.setItem(chave, JSON.stringify(fila))
      else armazenamento?.removeItem(chave)
    } catch {
      /* A fila em memória continua disponível em modo privado. */
    }
  }
  try {
    const brutos: unknown = JSON.parse(armazenamento?.getItem(chave) ?? '[]')
    if (Array.isArray(brutos))
      for (const bruto of brutos) {
        const pedido = PedidoPatioSchema.parse(bruto)
        if (pedido.id === inicial.ultimo) continue
        const r = aplicar(atual, pedido)
        if (!r) break
        atual = r
        fila.push(pedido)
      }
  } catch {
    /* Ignorar rascunho inválido sem substituir o registro confirmado. */
  }
  guardar()
  // Uma aba retomada pode ter perdido a autorização ou recebido vitórias em outro aparelho.
  async function atualizar() {
    if (signal.aborted || desativado) return
    if (fila.length) return confirmar()
    const antes = atual
    try {
      const r = await servico.buscar('/patio', {
        metodo: 'GET',
        sinal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      })
      if (signal.aborted || desativado || atual !== antes) return
      if (r.status === 401 || r.status === 403 || (r.status === 200 && !r.corpo)) {
        desativado = true
        return
      }
      if (r.status !== 200) return
      const servidor = lerRegistro(r.corpo)
      if (servidor.revisao > atual.revisao) atual = servidor
    } catch {
      /* O próximo comando também verifica a revisão. */
    }
  }
  async function enviar() {
    while (fila.length && !signal.aborted && !desativado) {
      const pedido = fila[0]!
      try {
        const { corpo, status } = await servico.buscar('/patio', {
          metodo: 'PUT',
          corpo: pedido,
          sinal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
        })
        if (signal.aborted) return
        if (status === 403 || status === 401) {
          desativado = true
          return
        }
        if (status !== 409 && status !== 200) throw Error('Gravação interrompida')
        const salvo = lerRegistro(corpo)
        if (status === 409 || salvo.ultimo !== pedido.id || salvo.revisao !== pedido.revisao + 1) {
          atual = salvo
          fila.length = 0
        } else fila.shift()
        falhou = false
        atraso = 1000
        guardar()
      } catch {
        if (signal.aborted) return
        falhou = true
        timer = setTimeout(() => {
          void confirmar()
        }, atraso)
        atraso = Math.min(30000, atraso * 2)
        return
      }
    }
  }
  function confirmar() {
    clearTimeout(timer)
    if (!tarefa && fila.length)
      tarefa = enviar().finally(() => {
        tarefa = undefined
      })
    return tarefa
  }
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  void confirmar()
  return {
    get atual() {
      return atual
    },
    get desativado() {
      return desativado
    },
    get situacao() {
      return desativado
        ? 'Pátio indisponível'
        : falhou
          ? 'Sem conexão. Vou tentar de novo.'
          : somenteLeitura
            ? 'Somente leitura • sem salvar'
            : fila.length
              ? 'Salvando…'
              : ''
    },
    confirmar,
    atualizar,
    get falhou() {
      return falhou
    },
    registrar(operacao: PedidoPatio['operacao']) {
      if (desativado || signal.aborted) return false
      const pedido = { id: crypto.randomUUID(), revisao: atual.revisao, operacao }
      const r = aplicar(atual, pedido)
      if (!r) return false
      atual = r
      if (somenteLeitura) return true
      fila.push(pedido)
      guardar()
      void confirmar()
      return true
    },
  }
}
export type FilaPatio = ReturnType<typeof filaPatio>
