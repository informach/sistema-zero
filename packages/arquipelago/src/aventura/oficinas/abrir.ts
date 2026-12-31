import { pista as circuito, emblemas, novaOficina, resumo } from '../autoria'
import type { Faixa } from '../contratos'
import { locais } from '../expedicoes'
import type { Livro } from '../jornada'
import type { paginasDoDiario } from './paginas'
import type { Edicao } from './sessao'

type Pagina = ReturnType<typeof paginasDoDiario>['pagina']
// Preparar a nova versão antes de desmontar a vitrine atual.
export function prepararEdicao(
  id: number,
  versao: string | undefined,
  original: Edicao | undefined,
  faixa: Faixa,
  pagina: Pagina,
  livro: Livro,
) {
  const p = pagina(id)
  if (
    versao !== undefined &&
    versao !== 'atual' &&
    versao !== 'primeira' &&
    versao !== 'anterior' &&
    versao !== 'novo' &&
    versao !== 'rascunho'
  )
    return
  const qual = versao ?? (p.rascunho ? 'rascunho' : 'atual')
  if (qual === 'rascunho' && !p.rascunho) return
  const f = qual === 'rascunho' ? (p.rascunho?.faixa ?? faixa) : faixa
  const assinatura = qual === 'rascunho' ? p.rascunho?.pecas : qual === 'novo' ? undefined : p[qual]
  const oficinaAtual = novaOficina(
    id,
    f,
    assinatura,
    qual === 'novo' ? undefined : p.desenhos?.[qual],
    qual === 'rascunho',
  )
  const { id: projetoId, d } = oficinaAtual
  if (!assinatura && projetoId === 4) d.vento = pagina(3).desenhos?.atual?.vento ?? 1
  if (!assinatura && (projetoId === 7 || projetoId === 8)) {
    const j = livro.colheitas.findIndex(Boolean)
    if (j >= 0) {
      d.cesta = j
      d.festa = 1
    }
  }
  if (projetoId === 22 && !assinatura && pagina(9).desenhos?.atual?.etapa === 4) d.etapa = 4
  if (qual === 'rascunho' && projetoId === 0 && d.marcas & 2) oficinaAtual.etapa = 1
  if (assinatura && qual !== 'rascunho') {
    oficinaAtual.recado =
      (qual === 'primeira'
        ? 'Estreia'
        : qual === 'anterior'
          ? 'Versão anterior'
          : 'Minha criação') +
      ' · ' +
      resumo(id, d)
    oficinaAtual.rodar = true
    oficinaAtual.revendo = true
  }
  const ativo: Edicao = {
    ...oficinaAtual,
    acoes: new Map(),
    passo: -1,
    pecas: emblemas(id, d),
    solo: -1,
  }
  if (original) {
    ativo.visitante = true
    if (ativo.id === 4 || ativo.id === 21) ativo.d.ensaio = 0
    Object.assign(ativo, { original })
    ativo.recado = circuito(id)
      ? 'Passe o controle. Chegue pelo outro caminho.'
      : 'Passe o controle. Refaça a descoberta sem consultar a dica.'
  }
  if (projetoId === 10) {
    Object.assign(ativo, { arte: qual === 'novo' ? undefined : p.obras?.[qual] })
  }
  return { ativo, assinatura }
}
export function posicionarEdicao(ativo: Edicao, place: (x: number, z: number) => void) {
  const { id: projetoId, d } = ativo
  const id = projetoId
  const l = locais[id]!
  if (projetoId === 0) place(-34, 177)
  else if (projetoId === 9 && d.etapa) {
    const [x, z]: [number, number] =
      d.etapa === 2 ? [102, -103] : d.etapa === 3 ? [122, -102] : [112, -84]
    place(x, z)
  } else if (projetoId === 2) place(24, 218)
  else place(l.x, l.z + (circuito(id) ? 15 : 5))
}
