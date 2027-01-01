// Metros, segundos, radianos. Rapier e a raiz da cena usam Y para cima.
// Bits altos identificam a família, bits baixos os pares aceitos.
export const camada = {
  mundo: 1,
  corpo: 2,
  casa: 4,
  apoio: 8,
  veiculo: 16,
  camera: 32,
  sensor: 64,
  agua: 128,
  animal: 256,
}
// A matriz é simétrica. Sensores só recebem consultas de proximidade,
// a esfera da câmera não colide com a cápsula, a água ou animais.
const { mundo, corpo, casa, apoio, veiculo, camera, sensor, agua, animal } = camada
export const solidos = mundo | casa | apoio | veiculo
const pares: Readonly<Record<number, number>> = {
  [mundo]: corpo | camera | veiculo | animal,
  [casa]: corpo | camera | veiculo | animal,
  [apoio]: corpo | camera | veiculo | animal,
  [veiculo]: corpo | camera | mundo | casa | apoio | agua | sensor | animal | veiculo,
  [camera]: solidos,
  [corpo]: solidos | agua | sensor,
  [sensor]: corpo | animal | veiculo,
  [agua]: corpo | animal | veiculo,
  [animal]: solidos | agua | sensor,
}
export const grupo = (familia: number, aceita = pares[familia] ?? 0xffff) =>
  (familia << 16) | aceita
