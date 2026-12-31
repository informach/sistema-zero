import type { expositor } from '../expositor'
import { type Ativo, animal, type Edicao, ordem } from './sessao'

interface AcoesDaEdicao {
  sair(voltar: boolean): void
  abrir(id: number, versao?: string, original?: Edicao): void
  devolver(original: Edicao): void
  atual(): Ativo | null
  rascunho(): boolean
  publicar(): void
  toast(texto: string): void
  foto(i: number): void
  trilhas: Pick<HTMLElement, 'scrollTop'>
  vitrine: Pick<ReturnType<typeof expositor>, 'tocar'>
  desenhar(): void
}
export function acoesDaEdicao({
  sair,
  abrir,
  devolver,
  atual,
  rascunho,
  publicar,
  toast,
  foto,
  trilhas,
  vitrine,
  desenhar,
}: AcoesDaEdicao) {
  return (a: Edicao, id: string, v: string) => {
    if (a.passo >= 0) return true
    if (id === 'descartar') {
      sair(a.sair === 'voltarMapa')
      return true
    }
    if (id === 'continuar') a.sair = null
    if (id === 'rascunhoMapa') {
      if (rascunho()) {
        sair(a.sair === 'voltarMapa')
        toast('Rascunho guardado no Diário.')
        return true
      }
      a.sair = null
    }
    if (id === 'estrearMapa') publicar()
    if (id === 'maisMapa') {
      a.mais = !a.mais
      trilhas.scrollTop = 0
    }
    if (id === 'monoMapa') a.mono = !a.mono
    if (id === 'vistaMapa') a.visor = (a.visor + 1) % 3
    if (id === 'dicaMapa') a.dica = !a.dica
    if (id === 'fotoMapa' && animal(a.id)) foto(ordem[a.id - 12]!)
    if (id === 'versaoMapa' || id === 'refazerMapa' || id === 'familia' || id === 'quadro') {
      if (a.mudou && !a.visitante && !rascunho()) {
        desenhar()
        return true
      }
      const alvo = id === 'quadro' ? a.exposicao : a.id
      if (alvo == null) return true
      if (a.visitante) {
        if (id !== 'familia') return true
        // A dupla usa uma cópia. Devolver o controle restaura até a seleção e o ensaio.
        if (!a.original) return true
        devolver(a.original)
        trilhas.scrollTop = 0
      } else if (id === 'familia') abrir(alvo, 'atual', a)
      else abrir(alvo, id === 'refazerMapa' ? 'novo' : v)
    }
    if (id === 'oficina') {
      if (v.startsWith('pad')) a.rastro = []
      const antes = JSON.stringify(a.d)
      if (!a.mudou) a.recado = ''
      a.acoes.get(v)?.()
      if (v === 'testar' && a === atual() && a.concluido) trilhas.scrollTop = 0
      if (a.id === 10 && v === 'testar') vitrine.tocar(a)
      if (atual() !== a) return true
      if (antes !== JSON.stringify(a.d) || a.concluido) a.mudou = true
      if (!a.rodar) {
        a.travessia = null
        a.chegou = false
        a.revendo = false
      }
      if (a.visitante && a.concluido)
        a.recado = 'Você conseguiu! Devolva o controle. A criação original continua guardada.'
    }
    desenhar()
    return true
  }
}
