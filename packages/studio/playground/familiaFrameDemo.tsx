import type { StudioPersistenceAdapter } from '@sistemazero/studio'
import { replaceLocalProject } from '@sistemazero/studio/local-persistence'
import { createEmptyProject } from '@sistemazero/studio/project'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import type { JSX } from 'react'
import { useEffect, useState } from 'react'
import { type StudioHostChrome, StudioHostChromeProvider } from '../src/studio/host-chrome'

/**
 * A moldura do Família de demonstração (17/12/2026): como a conta adulta do Família abre o
 * Estúdio, sem subir o app. O chrome leva o `frame` com as quatro ferramentas (a fonte de verdade
 * é `familia/src/lib/criar.ts`), a seta "Voltar para Criar" e o menu; o `<html>` ganha
 * `data-sz-system="familia"`, como no app.
 *
 * Só com `?familia=1` (lido na carga, como o `?host=1`: a navegação lista ⇄ editor é por
 * `pushState` e o parâmetro some da URL). `/editor/familia-demo?familia=1` abre direto um projeto
 * de demonstração, criado neste navegador na primeira vez.
 *
 * ⚠️ Importa o Provider pelo caminho RELATIVO, como o `hostChromeDemo.tsx` (o índice do pacote
 * arrastaria o editor para o pedaço da lista). Do `@sistemazero/ui/editor-frame` só o TIPO.
 */
export const FAMILIA_DEMO = new URLSearchParams(window.location.search).get('familia') === '1'

export const FAMILIA_DEMO_PROJECT_ID = 'familia-demo'

const FAMILIA_FRAME: EditorFrameInfo = {
  tool: 'estudio',
  tools: [
    {
      key: 'pensa',
      nome: 'Pensa',
      href: '/pensa',
      descricao: 'Ideias e planos',
      colecao: 'Meus planos',
      acao: { nome: 'Montar plano de jogo', icone: 'plano' },
    },
    {
      key: 'pinta',
      nome: 'Pinta',
      href: '/pinta',
      descricao: 'Desenhos',
      colecao: 'Meus desenhos',
      acao: { nome: 'Ver desenho', icone: 'olho' },
    },
    {
      key: 'molda',
      nome: 'Molda',
      href: '/molda',
      descricao: 'Modelos 3D',
      colecao: 'Meus modelos',
      acao: { nome: 'Ver modelo', icone: 'olho' },
    },
    {
      key: 'estudio',
      nome: 'Estúdio',
      href: '/estudio',
      descricao: 'Jogos',
      colecao: 'Meus jogos',
      acao: { nome: 'Testar jogo', icone: 'jogar' },
    },
  ],
  onNavigate: (href) => console.info('[playground] ir para', href),
}

// Fora do componente: identidade estável, como a do host de verdade (`useHostChrome`).
const FAMILIA_BACK: StudioHostChrome['back'] = {
  label: 'Voltar para Criar',
  href: '/criar',
  onNavigate: () => console.info('[playground] voltar para Criar'),
}
const FAMILIA_ACCOUNT: StudioHostChrome['account'] = { label: 'Guardado na sua conta' }

let seeding: Promise<void> | null = null

/**
 * Cria o projeto de demonstração na primeira visita a `/editor/familia-demo`. Uma vez por carga:
 * o StrictMode roda o efeito duas vezes, e duas gravações juntas brigam pela mesma revisão.
 */
export function ensureFamiliaDemoProject(
  adapter: StudioPersistenceAdapter,
  projectId: string,
): Promise<void> {
  if (!FAMILIA_DEMO || projectId !== FAMILIA_DEMO_PROJECT_ID) return Promise.resolve()
  seeding ??= (async () => {
    if (await adapter.load(projectId)) return
    // Pela gravação local com a revisão do aparelho (o `adapter.save` de um projeto que nunca
    // foi aberto é recusado como conflito de escrita).
    await replaceLocalProject(createEmptyProject(FAMILIA_DEMO_PROJECT_ID, 'Pulo do sapo'))
  })()
  return seeding
}

export function DemoFamiliaChrome({ children }: { children: JSX.Element }): JSX.Element {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const html = document.documentElement
    html.setAttribute('data-sz-system', 'familia')
    return () => html.removeAttribute('data-sz-system')
  }, [])
  const chrome: StudioHostChrome = {
    menu: {
      hidden,
      label: hidden ? 'Mostrar menu' : 'Esconder menu',
      onToggle: () => setHidden((h) => !h),
    },
    status: null,
    back: FAMILIA_BACK,
    account: FAMILIA_ACCOUNT,
    frame: FAMILIA_FRAME,
  }
  return <StudioHostChromeProvider value={chrome}>{children}</StudioHostChromeProvider>
}
