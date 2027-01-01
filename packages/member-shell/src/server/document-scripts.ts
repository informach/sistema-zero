import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { isDocumentNavigation } from '../lib/document-navigation'

const entradas = {
  sonora: '/(app)/sonora/page',
  direta: '/(app)/bibliotecas/[libraryId]/page',
  trilha: '/(app)/trilhas/[id]/biblioteca/[libraryId]/page',
}
type Entrada = keyof typeof entradas

// Só os caminhos fixos do build chegam ao disco. O cabeçalho não contém ids nem dados da sessão.
export function entradaDoDocumento(path: string, headers: Headers): Entrada | undefined {
  if (!isDocumentNavigation(headers)) return
  if (path === '/sonora' || path === '/sonora/') return 'sonora'
  if (/^\/bibliotecas\/[a-f0-9-]{36}\/?$/i.test(path)) return 'direta'
  if (/^\/trilhas\/[a-f0-9-]{36}\/biblioteca\/[a-f0-9-]{36}\/?$/i.test(path)) return 'trilha'
}

// O manifesto do Turbopack associa cada layout e página aos scripts que o Next inclui
// no HTML. Ler como dados, sem executar o JS e sem antecipar imports dinâmicos de jogos.
export function linksDoDocumento(build: string, pagina: string, edicao: string, entrada: Entrada) {
  if (!/^[a-f0-9]{40}$/.test(edicao)) return
  const chave = `globalThis.__RSC_MANIFEST["${entradas[entrada]}"]`
  const pos = pagina.indexOf(chave)
  if (pos < 0) return
  const json = pagina
    .slice(pos + chave.length)
    .trim()
    .replace(/^=\s*/, '')
    .replace(/;$/, '')
  const { entryJSFiles } = JSON.parse(json)
  const { rootMainFiles } = JSON.parse(build)
  if (!Array.isArray(rootMainFiles) || !entryJSFiles) return
  const arquivos = new Set<string>(rootMainFiles)
  for (const [modulo, lista] of Object.entries(entryJSFiles)) {
    // O HTML também inclui a espera da área Kids e o erro global. Sem prioridade
    // eles aguardavam uma segunda rodada de rede, mesmo nas aberturas sem erro.
    if (
      !modulo.endsWith('/app' + entradas[entrada]) &&
      !modulo.endsWith('/layout') &&
      !modulo.endsWith('/app/(app)/loading') &&
      !modulo.endsWith('/app/global-error')
    )
      continue
    if (!Array.isArray(lista)) return
    for (const arquivo of lista) arquivos.add(arquivo)
  }
  if (!arquivos.size || arquivos.size > 20) return
  const links = []
  for (const arquivo of arquivos) {
    if (typeof arquivo !== 'string' || !/^static\/chunks\/[a-zA-Z0-9_-]{1,96}\.js$/.test(arquivo))
      return
    links.push(`</_next/${arquivo}?dpl=${edicao}>; rel=preload; as=script; fetchpriority=high`)
  }
  return links.join(', ')
}

const cache = new Map<string, Promise<string | undefined>>()
export function scriptsDoDocumento(
  appName: 'community-kids' | 'familia',
  entrada: Entrada,
  edicao?: string,
) {
  if (appName === 'familia' && entrada !== 'sonora') return
  if (!edicao) return
  const key = appName + ':' + entrada + ':' + edicao
  let links = cache.get(key)
  if (!links) {
    const cwd = process.cwd()
    const app = basename(cwd) === appName ? cwd : join(cwd, 'packages', appName)
    const build = join(app, '.next', 'build-manifest.json')
    const pagina = join(
      app,
      '.next/server/app',
      entradas[entrada] + '_client-reference-manifest.js',
    )
    links = Promise.all([
      readFile(/* turbopackIgnore: true */ build, 'utf8'),
      readFile(/* turbopackIgnore: true */ pagina, 'utf8'),
    ])
      .then(([geral, rota]) => linksDoDocumento(geral, rota, edicao, entrada))
      // Se o formato do Next mudar, continuar com o carregamento normal.
      .catch(() => undefined)
    cache.set(key, links)
  }
  return links
}
