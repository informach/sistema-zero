/**
 * G10: os dois passos do bilhete da família, iguais no PDF (`server/print-pdf.ts`) e na prévia da
 * tela (`impressos-screen.tsx`). Puro.
 *
 * Revisão da A2: o Família ainda não tem o `/bilhete` (lote F). Até lá o bilhete sai sem QR e sem
 * endereço, e diz o caminho que existe: o app, a Conta e "Tenho um código". O caminho do QR
 * (`address`, o endereço do `/bilhete` sem o protocolo) só vale com a `FAMILIA_URL` explícita no
 * ambiente, que o F declara junto com o `/bilhete`.
 *
 * `birthDateOf` completa "a data de nascimento": "de Bruno" no PDF, "do aluno" na prévia.
 */
export function ticketSteps(address: string | null, birthDateOf: string): [string, string] {
  return [
    address
      ? `1. Entre em ${address} ou aponte a câmera para o código ao lado.`
      : '1. Abra o app Sistema Zero Família, entre em Conta e toque em "Tenho um código".',
    `2. Digite o código e a data de nascimento ${birthDateOf}.`,
  ]
}
