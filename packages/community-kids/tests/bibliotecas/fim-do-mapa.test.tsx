import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { FimDoMapa } from '../../src/components/kids/bibliotecas/janelas-do-mapa'

test('o fim do mapa limita a figura à medida da faixa, sem empurrar as ações para fora da tela', () => {
  const el = document.createElement('div')
  el.innerHTML = renderToStaticMarkup(
    <FimDoMapa
      faixa="inventor"
      onde="Matemática"
      paradas={25}
      finais={false}
      voltar={{ href: '/trilhas', label: 'Voltar para a trilha' }}
      onFechar={() => {}}
    />,
  )
  expect(el.querySelector('.kz-festa__miolo > .kz-figura')).not.toBeNull()
  expect(el.querySelector('.kz-acoes')?.textContent).toContain('Ver o mapa')
})

test('a Faísca vê a família e dois caminhos, sem o placar das faixas seguintes', () => {
  const el = document.createElement('div')
  el.innerHTML = renderToStaticMarkup(
    <FimDoMapa
      faixa="faisca"
      onde="Matemática"
      paradas={13}
      finais={false}
      voltar={{ href: '/trilhas', label: 'Voltar para a trilha' }}
      onFechar={() => {}}
    />,
  )
  expect(el.querySelector('.kz-festa-quadro .kz-familia')).not.toBeNull()
  expect(el.querySelector('.kz-festa-quadro .kz-figura')).not.toBeNull()
  expect(el.querySelector('.kz-ganhos')).toBeNull()
  expect(el.querySelectorAll('.kz-acoes .kz-botao')).toHaveLength(2)
})
