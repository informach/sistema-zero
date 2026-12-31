import R from '@dimforge/rapier3d-compat'
import { vestirAvatar, vestirReserva } from './avatar'
import { inspecaoSolicitada } from './diagnostico/ativacao'
import { montarTela } from './interface/tela'
import { carregarLumis } from './lumisDaPraca'
import { carregarAcervo } from './recursos/acervo'
import type { PerfilAventura } from './sessao'
import { prepararExecucao } from './sessao/execucao'

let rapier: Promise<void> | undefined

// Somente a inicialização do WASM é compartilhada. Arquivos, DOM e avatar
// pertencem à geração representada pelo AbortSignal do perfil.
export async function montarIlhas(el: HTMLElement, perfil: PerfilAventura) {
  const { signal } = perfil
  if (signal.aborted) return
  const origem = performance.now()
  const tela = montarTela(el, signal)
  const sessao = prepararExecucao(el, perfil, origem, tela)
  void vestirAvatar(perfil.avatar, signal)
    .then(sessao.vestir)
    .catch((erro) => {
      if (!signal.aborted) perfil.falhaAvatar(erro)
    })
  rapier ??= R.init().catch((erro) => {
    rapier = undefined
    throw erro
  })
  const [lumi, , carga, diagnostico] = await Promise.all([
    carregarLumis(signal),
    rapier,
    carregarAcervo(sessao.files, signal, sessao.ilha, sessao.temAvatar, async (dados) => {
      const reserva = await vestirReserva(dados, signal)
      sessao.reserva(reserva)
    }),
    inspecaoSolicitada(location) ? import('./inspecao') : undefined,
  ])
  await sessao.iniciar(carga, lumi, diagnostico)
}
