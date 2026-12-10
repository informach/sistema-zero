import { permanentRedirect } from 'next/navigation'

/** Uma área de Maestria (Jornada, saiu com as trilhas por faixa): leva para as trilhas. */
export default function MaestriaAreaPage(): never {
  permanentRedirect('/trilhas')
}
