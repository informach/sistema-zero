import type { CriacaoQueCabe } from '@sistemazero/arquipelago-contracts'
import type { AparenciaNoMundo } from '../mundo/carregar-aparencia'
import type { Oficina } from './autoria'
import type { Objeto, Terreno } from './contratos'
import type { Controles } from './oficinas/controles'
import type { PerfilAventura } from './sessao'

type Obra = Oficina & {
  passo?: number
  pecas?: import('./expedicoes').Pecas
  arte?: string | null
  mais?: boolean
  mudou?: boolean
}

import { CATALOGO_DE_OBJETOS, CriacaoQueCabeSchema } from '@sistemazero/arquipelago-contracts'
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { carregarAparencia } from '../mundo/carregar-aparencia'
import { amostra } from './bolha.json'

// O cartaz reutiliza a tela 4:3 do fliperama. A consulta é sempre da plataforma
// do perfil ativo. Nunca aceitar uma URL no salvamento ou gravar os bytes nele.
export function expositor(
  scene: Objeto,
  land: Terreno,
  perfil: PerfilAventura,
  atualizar: () => void,
) {
  const molde = CATALOGO_DE_OBJETOS.fliperama.molde
  const tela = new Mesh(new PlaneGeometry(0.8, 0.6), new MeshBasicMaterial())
  tela.name = 'tela'
  const espaco = new Group()
  espaco.position.set(65, land(65, 31) + 7, 31)
  scene.add(espaco)
  let lista: CriacaoQueCabe[] | null = null,
    carregando = false,
    geracao = 0,
    recurso: AparenciaNoMundo | null = null,
    som: AudioContext | null = null,
    bolha: AudioBuffer | null = null
  const sinal = perfil.signal
  function retirar() {
    lista = null
    removerObra()
  }
  function removerObra() {
    carregando = false
    geracao++
    recurso?.raiz.removeFromParent()
    recurso?.liberar()
    recurso = null
  }
  sinal.addEventListener(
    'abort',
    () => {
      retirar()
      espaco.removeFromParent()
      tela.geometry.dispose()
      tela.material.dispose()
      void som?.close()
    },
    { once: true },
  )
  async function mostrar(e: Obra) {
    removerObra()
    if (!e.arte || !perfil.lerAparencia) return
    const vez = geracao
    const resultado = await carregarAparencia(perfil.lerAparencia, e.arte, molde, tela, sinal)
    if (sinal.aborted || vez !== geracao) {
      resultado?.liberar()
      return
    }
    if (!resultado) {
      e.recado = 'A criação está indisponível. A festa continua com os símbolos da ilha.'
      atualizar()
      return
    }
    recurso = resultado
    const suporte = new Group()
    suporte.add(recurso.raiz)
    suporte.scale.setScalar(10)
    espaco.clear()
    espaco.add(suporte)
    atualizar()
  }
  async function listar(e: Obra) {
    if (!perfil.listarCriacoesQueCabem) return
    if (carregando) return
    const vez = geracao
    lista = null
    carregando = true
    e.recado = 'Buscando suas criações compatíveis…'
    try {
      const r = await perfil.listarCriacoesQueCabem(molde, sinal)
      if (sinal.aborted || vez !== geracao) return
      lista = r.filter((item) => CriacaoQueCabeSchema.safeParse(item).success).slice(0, 24)
      e.recado = lista.length
        ? 'Escolha uma peça para o centro da festa.'
        : 'Você pode usar uma imagem do Pinta no molde da tela ou um objeto pequeno do Molda.'
    } catch {
      if (sinal.aborted || vez !== geracao) return
      e.recado = 'Sem conexão com a galeria. Os símbolos da ilha continuam disponíveis.'
    } finally {
      if (!sinal.aborted && vez === geracao) {
        carregando = false
        atualizar()
      }
    }
  }
  function tocar(e: Extract<Obra, { id: 10 }>) {
    if (!e.d.efeito || sinal.aborted || !window.AudioContext) return
    // Bolha do Sonora, exportada pelo motor oficial, mono de 11.025 Hz.
    try {
      som ??= new AudioContext()
      void som.resume().catch(() => {})
      if (!bolha) {
        const pcm = atob(amostra),
          b = som.createBuffer(1, pcm.length, 11025)
        const canal = b.getChannelData(0)
        for (let i = 0; i < pcm.length; i++) canal[i] = (pcm.charCodeAt(i) - 128) / 430
        bolha = b
      }
      const src = som.createBufferSource()
      src.buffer = bolha
      src.connect(som.destination)
      src.start()
    } catch {
      /* O ensaio também funciona em silêncio. */
    }
  }
  function botoes(
    e: Extract<Obra, { id: 10 }>,
    linha: Controles['linha'],
    botao: Controles['botao'],
  ) {
    if (!e.mais || e.visitante) return
    linha(
      perfil.listarCriacoesQueCabem &&
        botao(
          'galeria',
          'Pinta e Molda',
          () => {
            void listar(e)
          },
          false,
          'image',
        ),
      botao(
        'bolha',
        e.d.efeito ? 'Sonora · Bolha' : 'Sem efeito sonoro',
        () => {
          e.d.efeito = e.d.efeito ? 0 : 1
          tocar(e)
        },
        !!e.d.efeito,
        'volume-2',
      ),
      e.arte &&
        botao('limparArte', 'Usar símbolos', () => {
          e.arte = null
          e.mudou = true
          removerObra()
        }),
    )
    if (lista?.length)
      linha(
        lista.map((item, i) =>
          botao(
            'obra' + i,
            (item.ferramenta === 'pinta' ? 'Pinta · ' : 'Molda · ') +
              item.nome
                .slice(0, 36)
                .replace(/[&<>]/g, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[s]!),
            () => {
              e.arte = item.id
              e.mudou = true
              void mostrar(e)
            },
            item.id === e.arte,
            'palette',
          ),
        ),
      )
  }
  return { mostrar, retirar, botoes, tocar }
}
