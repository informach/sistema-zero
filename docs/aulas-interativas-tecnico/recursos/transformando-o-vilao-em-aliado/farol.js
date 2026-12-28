// A janela e o feixe indicam a mesma saída. O barco se alinha à casa numerada.
function farol(pos, acesa) {
  const luz = acesa ? 'acesa' : 'apagada'
  const marcas = Array.from(
    { length: 5 },
    (_, i) => `<g transform="translate(${44 + 92 * i} 199)">
   <circle r="17" fill="${pos === i ? '#ffda70' : '#123767'}" stroke="#b6e4ff" stroke-width="2"/>
   <text y="7" fill="${pos === i ? '#102c55' : 'white'}" font-size="21" font-weight="bold" text-anchor="middle">${i}</text></g>`,
  ).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 456 225" aria-label="Barco no ${pos}. Luz ${luz}." style="display:block;width:100%;max-width:100%;border-radius:16px" font-family="Segoe UI, sans-serif">
  <rect width="456" height="225" fill="#102754"/>
  <g fill="#bde2ff"><circle cx="193" cy="25" r="2.4"/><circle cx="330" cy="17" r="2"/><circle cx="264" cy="55" r="2"/><circle cx="225" cy="87" r="2"/><circle cx="51" cy="69" r="2.5"/><path d="M321 78l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM103 34l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></g>
  <path d="M39 18a23 23 0 1 0 26 32A26 26 0 0 1 39 18" fill="#fff2be"/>
  <path d="M0 128Q75 73 145 116T269 115Q331 94 456 123V155H0" fill="#264886"/>
  ${acesa ? '<path d="M396 44L141 4V113L396 62Z" fill="#ffde6d" opacity=".46"/><path d="M398 50L211 36V81L398 58Z" fill="#fff8c4" opacity=".7"/>' : ''}
  <g stroke="#0c2349" stroke-width="3" stroke-linejoin="round"><path d="M369 143l17-72h52l13 72" fill="#fff6df"/>
  <path d="M381 91h60l4 22h-69" fill="#f85f54" stroke="none"/><path d="M395 122v-14q17-19 30 0v14" fill="#153769"/>
  <rect x="390" y="39" width="41" height="31" rx="5" fill="${acesa ? '#ffea65' : '#9eafcb'}"/>
  <path d="M381 39l29-26 30 26zM377 65h67v10h-67z" fill="#ff694d"/></g>
  <path d="M0 137q33-11 64 0t64 0t64 0t64 0t64 0t64 0t72 0v88H0" fill="#186baf"/>
  <path d="M0 171q33-11 64 0t64 0t64 0t64 0t64 0t64 0t72 0v54H0" fill="#114783"/>
  <path d="M14 121v28M73 121v28M0 127h79" stroke="#ca8f68" stroke-width="8"/>
  <g transform="translate(${44 + 92 * pos} 143)" stroke="#0b2447" stroke-width="3.8" stroke-linejoin="round">
    <path d="M-37 0h74L20 21h-39z" fill="#ff984b"/><path d="M-32 0L-8-29 6 0z" fill="#fff8d8"/><path d="M-9-39L31 0H-9z" fill="#ffd562"/>
  </g>
  ${marcas}</svg>`
}
