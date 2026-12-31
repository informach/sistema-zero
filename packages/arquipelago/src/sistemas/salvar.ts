import {
  CompraDeInsumosPendenteSchema,
  ConflitoDeSalvamentoSchema,
  type Insumo,
  type ItensDaVenda,
  type MoradorDoPedido,
  PedidosPendentesSchema,
  type ResultadoDaCompraDeInsumos,
  type ResultadoDaVenda,
  type ResultadoDoPedido,
  type Salvamento,
  type SalvamentoGuardado,
  SalvamentoGuardadoSchema,
  type ServicoDoJogo,
  VendasPendentesSchema,
} from '@sistemazero/arquipelago-contracts'
import type { ArmazemDeSalvamento, RascunhoDoJogo } from './armazem-salvamento'
import { mesmosDados } from './conciliar-salvamento'
import { agendaDeEnvio } from './salvamento/agenda'
import { diarioLocal } from './salvamento/diario'
import { RespostaDeSalvamentoError } from './salvamento/erros'
import {
  type Comando,
  type NovaOperacao,
  prepararComando,
  type ResultadoDaOperacao,
  solicitar,
} from './salvamento/operacoes'
import { reconciliar, type Transicao } from './salvamento/revisao'
import { transporteDaFila } from './salvamento/transporte'

export type SituacaoDoSalvamento =
  | 'ok'
  | 'offline'
  | 'conflito'
  | 'erro-local'
  | 'recusado'
  | 'confirmando'

export { VendaRecusadaNoServicoError } from './salvamento/erros'
export interface FilaDeSalvamento {
  guardar(salvamento: Salvamento): void
  salvarAgora(): Promise<void>
  parar(): Promise<void>
  temPendente(): boolean
  resolver(escolha: 'local' | 'remoto'): Promise<void>
  copiaLocal(): string
  comprarInsumos(item: Insumo, quantidade: number): Promise<ResultadoDaCompraDeInsumos>
  entregarPedido(morador: MoradorDoPedido): Promise<ResultadoDoPedido>
  /** Vender pratos na banca da feira (A22): uma venda por dia, pelo serviço. */
  venderNaFeira(itens: ItensDaVenda): Promise<ResultadoDaVenda>
  retomarOperacoes(): Promise<void>
}
export interface OpcoesDaFila {
  servico: ServicoDoJogo
  guardadoInicial: SalvamentoGuardado
  rascunhoInicial: RascunhoDoJogo | null
  armazem: ArmazemDeSalvamento
  aoAdotar(guardado: SalvamentoGuardado): void
  aoSituacao(situacao: SituacaoDoSalvamento): void
  aoErro(erro: unknown): void
  intervaloMs?: number
  agora?: () => Date
  agendar?: (fn: () => void, ms: number) => unknown
  cancelar?: (id: unknown) => void
  /** O jogo verifica a reserva do servidor antes de armar qualquer PUT da abertura. */
  conferirOperacoes?: boolean
}

/**
 * Toda alteração vai ao diário local antes do envio. O snapshot enviado fica registrado até a
 * confirmação: uma resposta perdida não duplica consumo nem apaga alterações feitas durante o PUT.
 * Revisão concorrente é conciliada por domínio; divergência econômica pausa para escolha explícita.
 */
export function criarFilaDeSalvamento(o: OpcoesDaFila): FilaDeSalvamento {
  const agenda = agendaDeEnvio(
    () => {
      void salvarAgora()
    },
    o.intervaloMs,
    o.agendar,
    o.cancelar,
  )
  const transporte = transporteDaFila(o.servico)
  const { buscar } = transporte
  let base = o.rascunhoInicial?.base ?? o.guardadoInicial
  let local = o.rascunhoInicial?.local ?? o.guardadoInicial.salvamento
  let enviado = o.rascunhoInicial?.enviado ?? null
  let remotoEmConflito: SalvamentoGuardado | null = null
  const armazenamento = diarioLocal(o.armazem, (erro) => {
    if (!parado) {
      o.aoErro(erro)
      avisar('erro-local')
    }
  })
  let recusado = false
  let emVoo: Promise<void> | null = null
  let parado = false
  let encerramento: Promise<void> | null = null
  let compra = o.rascunhoInicial?.compra ?? null
  let entrega = o.rascunhoInicial?.entrega ?? null
  let venda = o.rascunhoInicial?.venda ?? null
  let operacoesProntas = !o.conferirOperacoes
  let operacaoEmVoo: Promise<ResultadoDaOperacao | null> | null = null
  let ultimaSituacao: SituacaoDoSalvamento = 'ok'

  const avisar = (s: SituacaoDoSalvamento) => {
    if (parado) return
    if (s !== 'confirmando') ultimaSituacao = s
    o.aoSituacao(operacaoEmVoo && s === 'ok' ? 'confirmando' : s)
  }
  const pendente = () => local !== null && !mesmosDados(base.salvamento, local)
  function fotografia() {
    return {
      base,
      local,
      enviado,
      ...(compra ? { compra } : {}),
      ...(entrega ? { entrega } : {}),
      ...(venda ? { venda } : {}),
    }
  }
  function persistir() {
    return armazenamento.gravar(
      local && (pendente() || remotoEmConflito || enviado || compra || entrega || venda)
        ? { ...fotografia(), local }
        : null,
    )
  }
  function armar() {
    if (
      parado ||
      remotoEmConflito ||
      armazenamento.falhou ||
      recusado ||
      !pendente() ||
      !operacoesProntas ||
      compra ||
      entrega ||
      venda ||
      operacaoEmVoo
    )
      return
    agenda.armar()
  }
  function conciliar(
    atual: SalvamentoGuardado,
    comando?: { revisaoBase: number; preparar: Transicao },
  ): void {
    if (parado) return
    if (!local) {
      base = atual
      local = atual.salvamento
      return
    }
    const junto = reconciliar(base, local, enviado, atual, comando)
    if (!junto) {
      remotoEmConflito = atual
      avisar('conflito')
      return
    }
    base = atual
    local = junto
    enviado = null
    remotoEmConflito = null
    o.aoAdotar({ ...atual, salvamento: junto })
    avisar('ok')
  }
  async function enviar(): Promise<void> {
    if (!local || remotoEmConflito || parado || compra || entrega || venda || !operacoesProntas)
      return
    try {
      // Antes de substituir um envio sem resposta por um snapshot mais novo, consulta o que
      // realmente chegou. Manter a identidade desse envio é necessário também sem recarregar.
      if (enviado) {
        const leitura = await buscar('/salvamento')
        if (parado) return
        if (leitura.status !== 200) throw new RespostaDeSalvamentoError(leitura.status)
        conciliar(SalvamentoGuardadoSchema.parse(leitura.corpo))
        await persistir()
        if (remotoEmConflito || armazenamento.falhou || parado || !pendente()) return
      }
      const alvo = local
      const revisao = base.revisao
      enviado = alvo
      await persistir()
      if (armazenamento.falhou || parado) return
      const r = await buscar('/salvamento', 'PUT', { revisaoBase: revisao, salvamento: alvo })
      if (parado) return
      if (r.status === 200) {
        const confirmado = SalvamentoGuardadoSchema.parse(r.corpo)
        if (confirmado.revisao !== revisao + 1 || !mesmosDados(confirmado.salvamento, alvo))
          throw new Error('Confirmação do salvamento não corresponde ao envio.')
        base = confirmado
        enviado = null
        await persistir()
        if (!armazenamento.falhou) avisar('ok')
        return
      }
      if (r.status === 409) {
        const conflito = ConflitoDeSalvamentoSchema.safeParse(r.corpo)
        if (conflito.success) {
          conciliar(conflito.data.atual)
          await persistir()
          return
        }
      }
      throw new RespostaDeSalvamentoError(r.status)
    } catch (erro) {
      if (!parado) {
        o.aoErro(erro)
        recusado =
          erro instanceof RespostaDeSalvamentoError &&
          erro.status >= 400 &&
          erro.status < 500 &&
          erro.status !== 408 &&
          erro.status !== 429
        if (erro instanceof RespostaDeSalvamentoError && erro.status === 423) {
          operacoesProntas = false
          avisar('confirmando')
        } else avisar(recusado ? 'recusado' : 'offline')
      }
    }
  }
  function salvarAgora(): Promise<void> {
    if (parado) return armazenamento.aguardar()
    if (operacaoEmVoo)
      return operacaoEmVoo.then(
        () => salvarAgora(),
        () => armazenamento.aguardar(),
      )
    return escoar()
  }
  // A preparação de um comando pode escoar o progresso anterior sem
  // aguardar a própria promessa. As chamadas externas passam por salvarAgora.
  function escoar(): Promise<void> {
    agenda.cancelar()
    if (emVoo) return emVoo
    if (compra || entrega || venda || !operacoesProntas)
      return operacaoEmVoo ? armazenamento.aguardar() : retomarOperacoes()
    if (!parado && armazenamento.falhou)
      return persistir().then(async () => {
        if (armazenamento.falhou) return
        avisar(remotoEmConflito ? 'conflito' : 'ok')
        if (!remotoEmConflito && !parado && !operacaoEmVoo) await escoar()
      })
    if (parado || remotoEmConflito || !pendente()) return armazenamento.aguardar()
    recusado = false
    emVoo = enviar().finally(() => {
      emVoo = null
      armar()
    })
    return emVoo
  }

  async function confirmar(comando: Comando) {
    if (parado) throw Error('Esta sessão já foi encerrada.')
    function limpar() {
      if (comando.tipo === 'compra') compra = null
      else if (comando.tipo === 'entrega') entrega = null
      else venda = null
    }
    const { resultado, preparar } = await solicitar(comando, base.revisao, buscar, async () => {
      if (parado) return
      limpar()
      operacoesProntas = false
      await persistir()
    })
    if (parado) throw Error('Esta sessão já foi encerrada.')
    conciliar(
      resultado.guardado,
      preparar ? { revisaoBase: comando.pedido.revisaoBase, preparar } : undefined,
    )
    limpar()
    await persistir()
    if (armazenamento.falhou) throw Error('Não foi possível guardar a confirmação neste aparelho.')
    return resultado
  }
  function executarOperacao(nova?: NovaOperacao): Promise<ResultadoDaOperacao | null> {
    if (operacaoEmVoo) {
      if (nova) return Promise.reject(new Error('Aguarde a confirmação anterior.'))
      return operacaoEmVoo
    }
    if (parado) return Promise.reject(new Error('Esta sessão já foi encerrada.'))
    const executar = async () => {
      if (parado) throw new Error('Esta sessão já foi encerrada.')
      agenda.cancelar()
      avisar('confirmando')
      if (emVoo) await emVoo
      if (parado) throw Error('Esta sessão já foi encerrada.')
      if (nova) {
        if (
          !operacoesProntas ||
          compra ||
          entrega ||
          venda ||
          remotoEmConflito ||
          armazenamento.falhou ||
          recusado
        )
          throw new Error('Confirme seu progresso antes de continuar.')
        // O estado da loja já está pausado. Uma gravação anterior pode estar em voo.
        await escoar()
        if (pendente() && !armazenamento.falhou && !recusado && !remotoEmConflito) await escoar()
        if (
          parado ||
          pendente() ||
          enviado ||
          !local ||
          base.revisao < 1 ||
          armazenamento.falhou ||
          recusado ||
          remotoEmConflito
        )
          throw new Error('Seu progresso precisa chegar ao serviço antes de continuar.')
        const comando = prepararComando(nova, local, base.revisao, o.agora?.() ?? new Date())
        if (comando.tipo === 'compra') compra = comando.pedido
        else if (comando.tipo === 'entrega') entrega = comando.pedido
        else venda = comando.pedido
        await persistir()
        if (armazenamento.falhou || parado)
          throw new Error('Não foi possível guardar o pedido neste aparelho.')
        return confirmar(comando)
      }
      // Resolve primeiro a confirmação que este aparelho pode ter perdido. Em seguida,
      // procura a reserva feita em outro aparelho antes de permitir novas alterações.
      let resultado: ResultadoDaOperacao | null = null
      if (compra) resultado = await confirmar({ tipo: 'compra', pedido: compra })
      if (entrega) resultado = await confirmar({ tipo: 'entrega', pedido: entrega })
      if (venda) resultado = await confirmar({ tipo: 'venda', pedido: venda })
      if (parado) throw new Error('Esta sessão já foi encerrada.')
      {
        const r = await buscar('/insumos/pendente')
        if (parado) throw new Error('Esta sessão já foi encerrada.')
        if (r.status !== 200) throw new RespostaDeSalvamentoError(r.status)
        const remoto = CompraDeInsumosPendenteSchema.parse(r.corpo).pedido
        if (!remoto) {
          const salvo = await buscar('/salvamento')
          if (parado) throw Error('Esta sessão já foi encerrada.')
          if (salvo.status !== 200) throw new RespostaDeSalvamentoError(salvo.status)
          conciliar(SalvamentoGuardadoSchema.parse(salvo.corpo))
          await persistir()
        }
        if (parado) throw new Error('Esta sessão já foi encerrada.')
        if (remoto) {
          compra = remoto
          await persistir()
          if (armazenamento.falhou)
            throw new Error('Não foi possível guardar a retomada neste aparelho.')
          resultado = await confirmar({ tipo: 'compra', pedido: remoto })
        }
      }
      // Crédito pendente não bloqueia o save: o consumo já foi confirmado no serviço.
      // Retoma no máximo um por abertura, usando a mesma chave, sem encadear várias esperas.
      {
        if (parado) throw new Error('Esta sessão já foi encerrada.')
        const r = await buscar('/pedidos/pendentes')
        if (parado) throw new Error('Esta sessão já foi encerrada.')
        if (r.status !== 200) throw new RespostaDeSalvamentoError(r.status)
        const pendenteDoMorador = PedidosPendentesSchema.parse(r.corpo).pedidos[0]
        if (
          pendenteDoMorador &&
          !(
            resultado &&
            'pedido' in resultado &&
            resultado.pedido.chave === pendenteDoMorador.chave
          )
        ) {
          entrega = pendenteDoMorador
          await persistir()
          if (armazenamento.falhou)
            throw new Error('Não foi possível guardar a retomada neste aparelho.')
          resultado = await confirmar({ tipo: 'entrega', pedido: pendenteDoMorador })
        }
      }
      // O mesmo para a venda na feira (A22). Um serviço anterior, sem a rota, responde 404:
      // não há venda a retomar, e o salvamento segue normalmente.
      {
        if (parado) throw new Error('Esta sessão já foi encerrada.')
        const r = await buscar('/feira/vendas/pendentes')
        if (parado) throw new Error('Esta sessão já foi encerrada.')
        if (r.status !== 200 && r.status !== 404) throw new RespostaDeSalvamentoError(r.status)
        const vendaPendente =
          r.status === 200 ? VendasPendentesSchema.parse(r.corpo).vendas[0] : undefined
        if (
          vendaPendente &&
          !(resultado && 'venda' in resultado && resultado.venda.chave === vendaPendente.chave)
        ) {
          venda = vendaPendente
          await persistir()
          if (armazenamento.falhou)
            throw new Error('Não foi possível guardar a retomada neste aparelho.')
          resultado = await confirmar({ tipo: 'venda', pedido: vendaPendente })
        }
      }
      operacoesProntas = true
      recusado = false
      return resultado
    }
    // O microtask publica a exclusão antes de qualquer chamada assíncrona.
    operacaoEmVoo = Promise.resolve()
      .then(executar)
      .catch((erro) => {
        if (!parado) o.aoErro(erro)
        throw erro
      })
      .finally(() => {
        operacaoEmVoo = null
        if (!parado) {
          avisar(
            armazenamento.falhou
              ? 'erro-local'
              : remotoEmConflito
                ? 'conflito'
                : compra || entrega || venda || !operacoesProntas
                  ? 'confirmando'
                  : recusado
                    ? 'recusado'
                    : ultimaSituacao === 'offline'
                      ? 'offline'
                      : 'ok',
          )
          armar()
        }
      })
    return operacaoEmVoo
  }
  async function retomarOperacoes(): Promise<void> {
    await executarOperacao()
  }

  if (o.rascunhoInicial) {
    conciliar(o.guardadoInicial)
    void persistir()
    armar()
  }
  return {
    guardar(salvamento) {
      if (parado || remotoEmConflito || recusado) return
      local = salvamento
      void persistir()
      armar()
    },
    salvarAgora,
    async comprarInsumos(item, quantidade) {
      const resultado = await executarOperacao({ item, quantidade })
      if (!resultado || !('situacao' in resultado)) throw new Error('Compra sem confirmação.')
      return resultado
    },
    async entregarPedido(morador) {
      const resultado = await executarOperacao({ morador })
      if (!resultado || !('pedido' in resultado) || !('pagamento' in resultado))
        throw new Error('Pedido sem confirmação.')
      return resultado
    },
    async venderNaFeira(itens) {
      const resultado = await executarOperacao({ venda: itens })
      if (!resultado || !('venda' in resultado)) throw new Error('Venda sem confirmação.')
      return resultado
    },
    retomarOperacoes,
    parar() {
      if (encerramento) return encerramento
      parado = true
      agenda.cancelar()
      transporte.encerrar()
      encerramento = (async () => {
        try {
          await operacaoEmVoo
        } catch {
          /* O comando durável é retomado na próxima abertura. */
        }
        await emVoo
        await armazenamento.fechar()
      })()
      return encerramento
    },
    temPendente: () => pendente() || compra !== null || entrega !== null || venda !== null,
    async resolver(escolha) {
      if (!remotoEmConflito || parado) return
      // Se outro aparelho avançar de novo, o CAS produzirá outro conflito; escolher a cópia
      // local nunca autoriza um PUT sem revisão.
      base = remotoEmConflito
      if (escolha === 'remoto') local = base.salvamento
      remotoEmConflito = null
      enviado = null
      await persistir()
      if (parado || armazenamento.falhou) return
      o.aoAdotar({ ...base, salvamento: local })
      avisar('ok')
      await salvarAgora()
    },
    copiaLocal: () => JSON.stringify({ versao: 1, ...fotografia() }, null, 2),
  }
}
