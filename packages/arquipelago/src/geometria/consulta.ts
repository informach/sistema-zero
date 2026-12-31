import { Box3 } from 'three'

// Reutilizada somente durante uma consulta síncrona dos setores vizinhos.
export function caixaDeConsulta(lado: number) {
  const caixa = new Box3()
  return (sx: number, sz: number) => {
    caixa.min.set(sx * lado, -1e9, sz * lado)
    caixa.max.set((sx + 1) * lado, 1e9, (sz + 1) * lado)
    return caixa
  }
}
