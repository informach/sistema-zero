export const illustrations: {
  em(x: number, y: number, s: number, art: string): string
  robo(pose: string): string
  gato(options: {
    cara: string
    num: string
    cor?: string
    som?: string
    roupa?: string
    short?: string
    tenis?: string
    grande?: number
  }): string
  coruja(pose: string): string
  LUGAR: Record<string, [string, string, string, string, string, number, number?]>
  CENARIO: Record<string, (width: number, height: number, floor: number) => string>
  OBSTACULO: Record<string, string>
}
