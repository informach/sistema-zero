import { Baloo_2, Nunito } from 'next/font/google'

/**
 * As letras do Família (proposta de 03/12/2026): a Baloo 2 nos títulos e a Nunito no texto, as
 * mesmas do Kids e das aulas. Valem para o app inteiro, por isso vêm pré-carregadas. As duas são
 * variáveis: sem `weight`, todos os pesos vêm num arquivo só.
 */
export const lessonDisplayFont = Baloo_2({
  subsets: ['latin'],
  variable: '--font-baloo',
})
export const lessonBodyFont = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
})
