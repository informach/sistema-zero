import type * as C from '../contratos'
import { gravarPagina, locais } from '../expedicoes'
import { ponteAberta } from '../jornada'
export function paginasDoDiario(g: C.Estado, save: () => boolean) {
  const mapa = () => g.mapa ?? { paginas: [] }
  const pagina = (id: number) => mapa().paginas.find((s) => s.id === id) ?? { id }
  const liberado = (id: number) => locais[id] && (!locais[id].ilha || ponteAberta(g))
  const concluidas = () => mapa().paginas.filter((p) => p.atual)
  function guardar(p: C.Pagina) {
    const antes = g.mapa
    g.mapa = gravarPagina(mapa(), p)
    let salvo = false
    try {
      salvo = save()
      return salvo
    } finally {
      if (!salvo) g.mapa = antes
    }
  }
  return { mapa, pagina, liberado, concluidas, guardar }
}
