import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { acrescentarIngles } from '../core/i18n'
import * as ingles from '../core/i18n/ingles'
import { StudioI18nProvider, useT } from './i18n'
import { useSharedT } from './shared-i18n'

acrescentarIngles(ingles)

function Labels({ name }: { name: string }) {
  const t = useT()
  const shared = useSharedT()
  return (
    <output aria-label={name}>
      {shared('project.new')} / {t('pro.files')}
    </output>
  )
}

test('lista e editor compartilham o idioma da instância sem afetar vizinhos ou telas avulsas', () => {
  const content = (english: boolean) => (
    <>
      <StudioI18nProvider locale={english ? 'en' : 'pt-BR'}>
        <Labels name="instância A" />
      </StudioI18nProvider>
      <StudioI18nProvider locale="pt-BR">
        <Labels name="instância B" />
      </StudioI18nProvider>
      <Labels name="avulsa" />
    </>
  )
  const view = render(content(true))
  expect(view.getByLabelText('instância A').textContent).toBe('New project / Files')
  expect(view.getByLabelText('instância B').textContent).toBe('Novo projeto / Arquivos')
  expect(view.getByLabelText('avulsa').textContent).toBe('Novo projeto / Arquivos')
  view.rerender(content(false))
  expect(view.getByLabelText('instância A').textContent).toBe('Novo projeto / Arquivos')
  view.unmount()
})
