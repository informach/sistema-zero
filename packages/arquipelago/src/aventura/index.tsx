import {
  type AventuraDasIlhas,
  AventuraDasIlhasSchema,
  SALVAMENTO_MAX_BYTES,
} from '@sistemazero/arquipelago-contracts'
import { useEffect, useRef, useState } from 'react'
import { useJogo } from '../estado/contexto'
import { TelaCarregando } from '../interface/telas'
import { salvamentoPausado } from '../sistemas/pausa'
import type { Faixa } from './faixas'

export const carregarIlhas = () => import('./ilhas')

export function Aventura({
  faixa,
  abrirClassico,
}: {
  faixa: Faixa
  abrirClassico: (v: boolean) => void
}) {
  const { loja, plataforma, fila } = useJogo()
  const raiz = useRef<HTMLDivElement>(null)
  const [erro, falhou] = useState(false)
  const [pronto, iniciou] = useState(false)
  const [sessao, reabrir] = useState(0)
  useEffect(() => {
    if (erro) return
    const el = raiz.current
    if (!el) return
    const controller = new AbortController()
    const { signal } = controller
    let ultima = loja.getState().salvamento.aventura
    let descartado = false
    const off = loja.subscribe((s) => {
      // Uma escolha de versão após conflito substitui a simulação inteira, inclusive o editor.
      if (s.salvamento.aventura !== ultima && !descartado) {
        descartado = true
        controller.abort()
        iniciou(false)
        reabrir(sessao + 1)
      }
    })
    function pausa() {
      const s = loja.getState()
      return (
        s.tempoPausado ||
        s.tempoAcabou ||
        s.tempoSincronizando ||
        salvamentoPausado(s.salvamentoSituacao)
      )
    }
    function cabe(
      aventura: AventuraDasIlhas,
      necessidades = loja.getState().salvamento.necessidades,
    ) {
      const proximo = { ...loja.getState().salvamento, aventura, necessidades }
      return new TextEncoder().encode(JSON.stringify(proximo)).length <= SALVAMENTO_MAX_BYTES
    }
    function guardar(
      dados: AventuraDasIlhas,
      necessidades = loja.getState().salvamento.necessidades,
    ) {
      if (signal.aborted || pausa() || !fila) return false
      const lido = AventuraDasIlhasSchema.safeParse(dados)
      if (!lido.success) {
        plataforma.relatarErro(lido.error, 'aventura')
        return false
      }
      const s = loja.getState()
      const proximo = { ...s.salvamento, aventura: lido.data, necessidades }
      if (!cabe(lido.data, necessidades)) return false
      ultima = lido.data
      s.mudar(() => proximo)
      return loja.getState().salvamento.aventura === ultima
    }
    let patio: import('./sessao').PerfilAventura['patio']
    async function preparar() {
      try {
        const r = await plataforma.servico.buscar('/patio', {
          metodo: 'GET',
          sinal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
        })
        if (r.status !== 200 || !r.corpo || signal.aborted) return
        const m = await import('./patio/montagem')
        patio = await m.prepararPatio(plataforma, r.corpo, signal, !fila)
      } catch (e) {
        if (!signal.aborted) plataforma.relatarErro(e, 'aventura')
      }
    }
    async function confirmar() {
      if (!fila) return false
      await fila.salvarAgora()
      return !signal.aborted && !fila.temPendente() && loja.getState().salvamentoSituacao === 'ok'
    }
    async function sair(classico: boolean) {
      await patio?.confirmar()
      if (fila) await fila.salvarAgora()
      if (signal.aborted || salvamentoPausado(loja.getState().salvamentoSituacao)) return
      if (classico) abrirClassico(true)
      else plataforma.voltarParaPlataforma()
    }
    function falhar(erro: unknown) {
      if (signal.aborted) return
      controller.abort()
      plataforma.relatarErro(erro, 'aventura')
      falhou(true)
    }
    const leitura = import('./cenarios/publicada')
      .then((m) => m.lerComposicao(plataforma.cenarios, signal))
      .catch((e) => {
        if (!signal.aborted) plataforma.relatarErro(e, 'aventura')
        return undefined
      })
    void Promise.all([carregarIlhas(), preparar(), leitura])
      .then(async ([{ montarIlhas }, , composicao]) => {
        if (signal.aborted) return
        el.dataset.composicao = String(composicao?.revisao ?? 0)
        await montarIlhas(el, {
          composicao,
          patio,
          necessidades: loja.getState().salvamento.necessidades,
          faixa,
          signal,
          estado: ultima,
          lerAparencia: plataforma.lerAparencia?.bind(plataforma),
          listarCriacoesQueCabem: plataforma.listarCriacoesQueCabem?.bind(plataforma),
          avatar: loja.getState().avatar,
          falhar,
          falhaAvatar: (e) => plataforma.relatarErro(e, 'avatar'),
          pausa,
          cabe,
          guardar,
          confirmar,
          sair,
          somenteLeitura: !fila,
        })
        if (!signal.aborted) iniciou(true)
      })
      .catch(falhar)
    return () => {
      off()
      controller.abort()
    }
  }, [loja, plataforma, fila, faixa, abrirClassico, sessao, erro])
  if (erro)
    return (
      <div className="arq-tela">
        <div>
          <h1>Não foi possível abrir as ilhas</h1>
          <p>Confira sua conexão e se o navegador permite gráficos 3D.</p>
          <button
            className="arq-botao"
            type="button"
            onClick={() => {
              iniciou(false)
              reabrir((atual) => atual + 1)
              falhou(false)
            }}
          >
            Tentar de novo
          </button>
          <button className="arq-botao leve" type="button" onClick={() => abrirClassico(true)}>
            Abrir o mundo anterior
          </button>
          <button
            className="arq-botao leve"
            type="button"
            onClick={() => plataforma.voltarParaPlataforma()}
          >
            Voltar
          </button>
        </div>
      </div>
    )
  return (
    <>
      <div ref={raiz} key={sessao} style={{ position: 'absolute', inset: 0 }} />
      {!pronto && <TelaCarregando />}
    </>
  )
}
