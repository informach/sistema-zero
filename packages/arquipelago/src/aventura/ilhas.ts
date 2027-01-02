import R from '@dimforge/rapier3d-compat'
import { vestirAvatar, vestirReserva } from './avatar'
import { inspecaoSolicitada } from './diagnostico/ativacao'
import { montarTela } from './interface/tela'
import { carregarLumis } from './lumisDaPraca'
import { carregarAcervo } from './recursos/acervo'
import { abrirEscopo } from './recursos/escopo'
import type { PerfilAventura } from './sessao'
import { prepararExecucao } from './sessao/execucao'

let rapier: Promise<void> | undefined

// O WASM e os vetores imutáveis de arte admitem reuso. Cena, DOM e avatar
// pertencem à geração representada pelo AbortSignal do perfil.
export async function montarIlhas(el: HTMLElement, origemDoPerfil: PerfilAventura) {
  if (origemDoPerfil.signal.aborted) return
  const escopo = abrirEscopo(origemDoPerfil.signal)
  const { signal } = escopo
  const perfil: PerfilAventura = {
    ...origemDoPerfil,
    signal,
    falhar(erro) {
      if (signal.aborted) return
      escopo.encerrar(erro)
      origemDoPerfil.falhar(erro)
    },
  }
  try {
    const origem = performance.now()
    const tela = montarTela(el, signal)
    const sessao = prepararExecucao(el, perfil, origem, tela, escopo.registrar)
    const vestir = vestirAvatar(perfil.avatar, signal)
      .then(sessao.vestir)
      .catch((erro) => {
        if (!signal.aborted) perfil.falhaAvatar(erro)
      })
    rapier ??= R.init().catch((erro) => {
      rapier = undefined
      throw erro
    })
    const [lumi, , carga, diagnostico] = await Promise.all([
      carregarLumis(signal, sessao.fontes),
      rapier,
      carregarAcervo(
        sessao.files,
        signal,
        sessao.ilha,
        sessao.temAvatar,
        async (dados) => {
          const reserva = await vestirReserva(dados, signal)
          sessao.reserva(reserva)
        },
        vestir,
      ),
      inspecaoSolicitada(location) ? import('./inspecao') : undefined,
    ])
    signal.throwIfAborted()
    await sessao.iniciar(carga, lumi, diagnostico)
  } catch (erro) {
    if (signal.aborted) return
    escopo.encerrar(erro)
    throw erro
  }
}
