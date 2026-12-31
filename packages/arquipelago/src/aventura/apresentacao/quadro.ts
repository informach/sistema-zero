// Somente a apresentação pode pular quadros. O relógio já consumiu suas entradas.
export function cadenciaDeDesenho() {
  let ultimo = 0
  return (agora: number, alterado: boolean, estatico: boolean, ambienteAnimado: boolean) => {
    const intervalo = estatico ? 20_000 : ambienteAnimado ? 42 : 900
    if (!alterado && agora - ultimo < intervalo) return false
    ultimo = agora
    return true
  }
}
