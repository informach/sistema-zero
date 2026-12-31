export type Setor = 'comum' | 'faisca' | 'bosque' | 'substituto'
export interface Pacote {
  arquivo: string
  setor: Setor
  dependeDe: Setor[]
  bytes: number
  integridade: string
  ids: string[]
}
export interface ManifestoDaAventura {
  versao: 1
  pacotes: Pacote[]
  worker: string
}

// Os dois compiladores usam o mesmo contrato. A ordem de publicação dos
// arquivos não pode determinar a ilha que fica pronta primeiro.
export function pacotesDaIlha(manifesto: ManifestoDaAventura, ilha: number) {
  if (manifesto.versao !== 1 || !manifesto.worker) throw Error('Manifesto de arte incompatível')
  const ordem: Setor[] = [
    'comum',
    ilha ? 'bosque' : 'faisca',
    ilha ? 'faisca' : 'bosque',
    'substituto',
  ]
  const ids = new Set<string>()
  if (manifesto.pacotes.length !== ordem.length) throw Error('Quantidade de setores inválida')
  return ordem.map((setor) => {
    const p = manifesto.pacotes.find((item) => item.setor === setor)
    if (!p || !p.ids.length || !p.arquivo || !p.integridade || !(p.bytes > 0))
      throw Error('Pacote incompleto • ' + setor)
    if (
      !Array.isArray(p.dependeDe) ||
      (setor === 'comum'
        ? p.dependeDe.length !== 0
        : p.dependeDe.length !== 1 || p.dependeDe[0] !== 'comum')
    )
      throw Error('Dependência inválida • ' + setor)
    if (setor === 'substituto' && (p.ids.length !== 1 || p.ids[0] !== 'reserva'))
      throw Error('Avatar de reserva incompatível')
    for (const id of p.ids) {
      if (ids.has(id)) throw Error('Modelo repetido • ' + id)
      ids.add(id)
    }
    return p
  })
}
