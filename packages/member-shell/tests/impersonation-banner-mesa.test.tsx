import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { ImpersonationBanner } from '../src/components/impersonation-banner'

// A pele `mesa` da faixa da equipe (Família, Mesa da família lote 7). Sem ela, a faixa de sempre:
// o Kids não muda (os testes do comportamento ficam em community-kids/tests/impersonation-banner).
const faixa = (props: Partial<Parameters<typeof ImpersonationBanner>[0]> = {}) =>
  renderToStaticMarkup(
    <ImpersonationBanner studentName="Mariana Souza" actorName="Ana" mode="readonly" {...props} />,
  )

describe('ImpersonationBanner, pele mesa', () => {
  test('sem as props novas, a faixa é a de sempre', () => {
    const html = faixa()
    expect(html).toContain('Sessão de suporte somente leitura')
    expect(html).toContain('bg-amber-500/15')
    expect(html).not.toContain('data-sz-faixa-equipe')
  })

  test('olhar: tom de atenção, a frase de quem olha e os botões de 44 px', () => {
    const html = faixa({
      skin: 'mesa',
      readonlyText: <b>Você está vendo a área de Mariana só para olhar.</b>,
    })
    expect(html).toContain('data-sz-faixa-equipe="olhar"')
    expect(html).toContain('bg-(--atencao-suave)')
    expect(html).toContain('Você está vendo a área de Mariana só para olhar.')
    expect(html).not.toContain('somente leitura')
    expect(html).toContain('Ativar edição')
    expect(html).toContain('Encerrar')
    expect(html).not.toContain('min-h-9')
    expect(html.match(/min-h-11/g)?.length).toBe(2)
  })

  test('mudar: tom de erro e a frase própria; "até" só com o fim', () => {
    const html = faixa({
      skin: 'mesa',
      mode: 'write',
      writeText: 'Você pode fazer mudanças agora, como Mariana autorizou.',
    })
    expect(html).toContain('data-sz-faixa-equipe="mudar"')
    expect(html).toContain('bg-(--erro)')
    expect(html).toContain('Você pode fazer mudanças agora, como Mariana autorizou.')
    expect(html).toContain('Desativar edição')
    expect(html).not.toContain('até ')
    expect(faixa({ skin: 'mesa', until: 'até 15:42' })).toContain('até 15:42')
  })

  test('sem `allowWrite`, a pele mesa também não oferece a edição', () => {
    expect(faixa({ skin: 'mesa', allowWrite: false })).not.toContain('Ativar edição')
  })
})
