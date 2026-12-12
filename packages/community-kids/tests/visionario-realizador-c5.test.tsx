import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { KidsMascot } from '../src/components/kids/mascot'

/** Marco C (C5, pranchas VI-* e RE-*): o que o Visionário e o Realizador ganharam neste lote. */
const raiz = join(import.meta.dir, '..', 'src')
const ler = (arquivo: string) => readFileSync(join(raiz, arquivo), 'utf8')

describe('Visionário e Realizador', () => {
  test('Realizador sem mascote nas páginas: a figura do Zappy é marcada e o CSS a esconde', () => {
    expect(renderToStaticMarkup(<KidsMascot />)).toContain('data-zappy=""')
    const css = ler('app/realizador.css')
    expect(css).toContain('html[data-band="realizador"] main[data-sz-pagina] img[data-zappy]')
    expect(css).toMatch(/img\[data-zappy\][^{]*\{\s*display: none;/)
    // O Início comum não põe o ladrilho do Zappy no Realizador.
    expect(ler('app/(app)/page.tsx')).toContain("band === 'realizador' ? null : (")
  })

  test('a trilha do Visionário e do Realizador: voltar ao Aprender, objetivo e etapas concluídas', () => {
    const fonte = ler('app/(app)/trilhas/[id]/page.tsx')
    expect(fonte).toContain('const tema = bandTheme(platform.presentationBand)')
    expect(fonte).toContain("'etapas concluídas'")
    expect(fonte).toContain('{tema ? null : <LearningOrientation')
  })
})
