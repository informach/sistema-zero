/**
 * G10: os dois passos do bilhete da família, iguais no PDF (`server/print-pdf.ts`) e na prévia da
 * tela (`impressos-screen.tsx`). Puro.
 *
 * Lote F: o Família tem o `/bilhete` (ele lê o código depois de `#`, que não chega ao servidor). Com
 * a `FAMILIA_URL` no ambiente (declarada no `escola`, entra na ativação), o bilhete leva o endereço
 * (`address`, sem o protocolo) e o QR. Sem ela, sai sem QR e diz o caminho que também existe: o app,
 * a Conta e "Tenho um código".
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
