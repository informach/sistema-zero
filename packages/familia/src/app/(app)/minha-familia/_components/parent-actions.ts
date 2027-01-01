/**
 * As classes dos botões da área dos pais no Família: os botões da casa (`sz-btn`, a ação amarela, e
 * `sz-btn-outline`), com o alvo de 44 px.
 *
 * ⚠️ Moram FORA do `parent-ui.tsx` de propósito: aquele módulo é `'use client'`, e num Server
 * Component todo export dele vira uma referência de cliente, ou seja, uma função. A string chegaria
 * ao `className` como o código dessa função e o botão perderia o desenho.
 */
export const PRIMARY_ACTION =
  'sz-btn min-h-11 gap-2 px-5 text-sm max-sm:whitespace-normal max-sm:py-2'
export const SECONDARY_ACTION =
  'sz-btn-outline min-h-11 gap-2 px-5 text-sm max-sm:whitespace-normal max-sm:py-2'
