// Escala em metros. O eixo Y aponta para cima, XZ é o plano de deslocamento.
// O mundo macro fornece o ritmo, a gravidade e o salto. Estes ajustes são
// exclusivos das ilhas. A revisão identifica ensaios, sem mudar o salvamento.
export const parametrosDasIlhas = {
  revisao: 2,
  recuperacao: { quedaM: 0.34, folgaM: 0.08 },
  locomocao: { nadoMS: 3.65, corrida: 1.68, subidaMS: 1.85 },
  consultaCamera: {
    raioM: 0.2,
    folgaM: 0.025,
    distanciaMinimaM: 0.32,
    margemM: 0.035,
    retornoPorS: 9,
  },
  mundo: 'macro',
  relogio: { maximoDePassos: 5, intervaloMaximoS: 0.125 },
  corpo: { alturaM: 1.62, recuoM: 0.08, larguraMinimaDegrauM: 0.16, aderenciaM: 0.26 },
  camera: { campoVerticalGraus: 47, pertoM: 0.09, longeM: 480 },
  qualidade: { inicial: 1, reduzirAposS: 2, recuperarAposS: 4, dprMinimo: 0.85 },
} as const
