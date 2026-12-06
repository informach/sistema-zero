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

/**
 * Revisão final: o bilhete vai para casa antes da primeira aula no tablet. Depois que o aluno já fez
 * atividades no perfil da escola, o Família não liga outro perfil (o trabalho ficaria preso), e a
 * família usa o perfil da escola. Antes disso, o perfil de casa segue sem perder nada.
 * `TICKET_USE_ONCE` vai no papel e na prévia; `TICKET_BEFORE_TABLET` é para a escola (G2 e G10).
 */
export const TICKET_USE_ONCE = 'Use uma vez só, de preferência antes da primeira aula no tablet.'
export const TICKET_BEFORE_TABLET =
  'Entregue os bilhetes às famílias antes da primeira aula no tablet. Assim, a família que já tem um perfil do aluno em casa pode ligar esse perfil sem perder nada.'
