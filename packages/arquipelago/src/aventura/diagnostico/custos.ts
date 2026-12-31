// Somente o painel de diagnóstico cria estes acumuladores. As coordenadas
// identificam uma célula compartilhada pelos lotes de vários modelos.
export function custosDaCena() {
  const setores = new Map<string, { examinados: number; visiveis: number }>()
  const quadro = {
    pisos: 0,
    consultas: 0,
    projetos: 0,
    culling: 0,
    examinados: 0,
    visiveis: 0,
    matrizes: 0,
  }
  const campos = Object.keys(quadro) as (keyof typeof quadro)[]
  const sombras: Record<string, number> = {}
  let atualizacoes = 0
  return {
    quadro,
    iniciar() {
      for (const chave of campos) quadro[chave] = 0
    },
    setor(x: number, z: number, examinados: number, visiveis: number) {
      const id = x + '/' + z
      let celula = setores.get(id)
      if (!celula) {
        celula = { examinados: 0, visiveis: 0 }
        setores.set(id, celula)
      }
      celula.examinados += examinados
      celula.visiveis += visiveis
      quadro.examinados += examinados
      quadro.visiveis += visiveis
    },
    sombra(motivo: string, executada: boolean) {
      if (motivo) sombras[motivo] = (sombras[motivo] ?? 0) + 1
      if (executada) atualizacoes++
    },
    resumo: () => ({ setores: Object.fromEntries(setores), sombras, atualizacoes }),
  }
}
export type CustosDaCena = ReturnType<typeof custosDaCena>
