import { type Tecla, teclas } from '../fisica/comandos'
import type { ModoAventura } from '../interacoes'

type Passeio = { type: string; tipoParque?: boolean; guiado?: boolean }
interface Contexto {
  modo: ModoAventura
  passeio: Passeio | null
  sinal: boolean
  foco: boolean
  torre: boolean
  saltando: boolean
  molhado: boolean
}
export type EventoDeEntrada =
  | { tipo: 'botao'; id: 'levantar' | 'exitride' | 'pause' | 'cancel' | 'map' }
  | { tipo: 'botao'; id: 'rodar'; valor: string }
  | { tipo: 'camera'; tecla: string }
  | { tipo: 'andar'; tecla: Tecla }
  | { tipo: 'interagir' | 'pular' }

// A tecla mantida repete a câmera do editor. As outras ações têm borda
// única, inclusive quando sair do passeio ou levantar muda o modo no ato.
export function interpretar(k: string, repetir: boolean, c: Contexto): EventoDeEntrada | undefined {
  const r = c.passeio
  const sair = k === 'escape' || k === 'e'
  if (repetir && c.modo !== 'construir') return
  if (c.modo === 'móvel') return sair ? { tipo: 'botao', id: 'levantar' } : undefined
  if (!repetir && c.sinal && /^[123]$/.test(k))
    return { tipo: 'botao', id: 'rodar', valor: String(Number(k) - 1) }
  if (sair && (r?.tipoParque || r?.type === 'sail' || r?.type === 'voo'))
    return { tipo: 'botao', id: 'exitride' }
  if (k === 'escape')
    return repetir ? undefined : { tipo: 'botao', id: c.modo === 'construir' ? 'cancel' : 'pause' }
  if (c.modo === 'oficina') return
  if (c.modo === 'construir') return { tipo: 'camera', tecla: k }
  if (k === 'm' && (!r || r.tipoParque || r.type === 'sail')) return { tipo: 'botao', id: 'map' }
  if (r && !(r.type === 'sail' && !r.guiado)) return
  if (k === 'e') return { tipo: 'interagir' }
  if (c.modo === 'missão') return
  if (k === ' ' && !c.foco && !c.torre && !c.saltando && !c.molhado && !r) return { tipo: 'pular' }
  if (teclas.includes(k as Tecla)) return { tipo: 'andar', tecla: k as Tecla }
}

export function acionarBotao(
  alvo: EventTarget | null,
  executar: (id: string, valor?: string) => void,
) {
  if (!(alvo instanceof Element)) return
  const b = alvo.closest<HTMLButtonElement>('button[data-id]')
  const acao = b?.dataset.id
  if (!b || b.disabled || !acao) return
  const separador = acao.indexOf(':')
  const id = separador < 0 ? acao : acao.slice(0, separador)
  const valor = separador < 0 ? undefined : acao.slice(separador + 1)
  if (id) executar(id, valor)
}

interface Receptores {
  botao: (id: string, valor?: string) => void
  interagir: () => void
  camera: (tecla: string) => boolean
  andar: (tecla: Tecla) => void
  pular: () => boolean
}
export function receptorDeEntrada(acoes: Receptores) {
  return (evento: EventoDeEntrada) => {
    switch (evento.tipo) {
      case 'botao':
        acoes.botao(evento.id, 'valor' in evento ? evento.valor : undefined)
        return true
      case 'interagir':
        acoes.interagir()
        return true
      case 'andar':
        acoes.andar(evento.tecla)
        return true
      case 'camera':
        return acoes.camera(evento.tecla)
      case 'pular':
        return acoes.pular()
      default:
        return evento satisfies never
    }
  }
}
