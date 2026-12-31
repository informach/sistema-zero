import {
  entradaDoDocumento,
  scriptsDoDocumento,
} from '@sistemazero/member-shell/server/document-scripts'
import { createMemberProxy } from '@sistemazero/member-shell/server/proxy'
import type { NextRequest } from 'next/server'
import { ACCESS_COOKIE, PALETTE_COOKIE, REFRESH_COOKIE } from '@/lib/cookies'

/**
 * Gate de borda da plataforma kids — a LÓGICA vive no @sistemazero/member-shell
 * (`createMemberProxy`: anti-CSRF same-origin nas mutações `/api/*` + fast-path
 * de sessão + rotação do access expirado ANTES do render). Aqui ficam só a
 * config deste app e o `matcher` (literal estaticamente analisável pelo Next).
 * SEM `/compras` (não existe no kids — decisão da v1).
 */
const proteger = createMemberProxy({
  kidsAccess: true,
  cookies: { accessCookie: ACCESS_COOKIE, refreshCookie: REFRESH_COOKIE },
  paletteCookie: PALETTE_COOKIE,
  // `/perfis` (grade estilo Netflix) exige sessão (conta OU perfil), mas é a rota
  // de SELEÇÃO — isenta do gate de perfil abaixo.
  protectedPrefixes: [
    '/cursos',
    '/certificados',
    // Trilhas por faixa (U1): as trilhas da criança.
    '/trilhas',
    // Lote K (K7): Atividades (Para fazer, Minhas bibliotecas e Continuar).
    '/atividades',
    // Bibliotecas de atividades (P1-11), dentro de Cursos.
    '/bibliotecas',
    // A sondagem do Simulado do Realizador (antes de escolher a prova).
    '/simulados',
    '/oficinas',
    '/perfil',
    '/meu-avatar',
    // Hub "Criar" (tab bar mobile de 5 itens): cards p/ o trio criativo + quarto + clube.
    '/criar',
    '/comunidade',
    '/quarto',
    '/crianca',
    '/clube-dos-criadores',
    '/mural-dos-criadores',
    '/estudio',
    '/pensa',
    // Pinta não tem `/api/pinta` (dados locais ao navegador) — só a página é gateada.
    '/pinta',
    '/meu-computador',
    '/sonora',
    // Molda (oficina 3D): mesmo regime do Pinta — só a página é gateada.
    '/molda',
    // Arquipélago Vagalume (o jogo): a página exige sessão de perfil.
    '/arquipelago',
    // Recados (conversas com o professor — canal de retorno).
    '/recados',
    // O Ranking se defendia só no RSC (redirect na página). Com o menu oferecendo o
    // link direto, ele passa a ser barrado na BORDA como as irmãs da Comunidade.
    '/ranking',
    // "Como fazer" (biblioteca de ajuda): de todo perfil, mas só logado.
    '/como-fazer',
    // MP-45: a sala de jogo da criança (`/sala/<id>`). A página do convite (`/sala`) abre sem login
    // (`publicExactPaths`): sem sessão, ela oferece entrar com a conta ou como convidado.
    '/sala',
    // `/pais` e `/responsavel` saíram (proposta Família #32, fase 1): são só redirecionamentos
    // para o Sistema Zero Família e valem para qualquer pessoa, com ou sem sessão.
    // ⚠️ `/escola/*` (o tablet da escola, lote K) fica FORA de propósito: a página confere a sessão
    // do crachá nos cookies próprios do tablet e volta ao `/escola/entrar` sem ela.
  ],
  publicExactPaths: ['/sala'],
  isRootProtected: true,
  // Conta logada SEM perfil selecionado (token sem `pfl`) → escolher um perfil
  // antes de entrar na área de aprender (estilo Netflix).
})

export async function proxy(req: NextRequest) {
  const response = await proteger(req)
  if (req.method === 'GET' && response.headers.get('x-middleware-next') === '1') {
    const entrada = entradaDoDocumento(req.nextUrl.pathname, req.headers)
    const links =
      entrada &&
      (await scriptsDoDocumento('community-kids', entrada, process.env.NEXT_PUBLIC_EDICAO_MAPAS))
    if (links) response.headers.append('Link', links)
  }
  return response
}

export const config = {
  // `api/me/avatar` e o upload de imagem do hub (`api/hub/uploads/image`) ficam
  // FORA do matcher: são multipart e o proxy copiaria o corpo à toa; todas têm
  // guard próprio (sessão estrita + a MESMA checagem anti-CSRF dentro do
  // `requireUploadSession`). (A FOTO DO PERFIL morreu 24/07 — a cara da criança vem
  // só do snapshot do avatar 3D, `api/members/avatar/snapshot`.) Idem `api/studio/publish`
  // (multipart: print + projeto inteiro) e `api/studio/play/:id` (PÚBLICA: stream do
  // JSON do projeto — fora do buffer do proxy e sem gate de sessão). O prefixo
  // `api/studio/publish` no negative-lookahead também isenta `api/studio/publish-standalone`
  // (o "Compartilhar" do Estúdio Completo, multipart, com `requireUploadSession` próprio).
  // `api/studio/describe` FICA no matcher (JSON pequeno: ganha o anti-CSRF same-origin do proxy).
  // `api/studio/cleanup` fica FORA: é S2S do hub (rede interna, HMAC — não é sessão de aluno).
  // `api/internal/creation-cleanups` também fica FORA: é acionado pelo scheduler com
  // bearer próprio e chama o gateway por HMAC; o anti-CSRF de browser o bloquearia.
  // O executor interno do Studio usa segredo de serviço e não pode exigir sessão/CSRF de navegador.
  // `api/certificates` (validação PÚBLICA do certificado pelo QR — `GET /api/certificates/:id/validate`)
  // fica FORA do matcher: é anônima (sem gate de sessão), igual a `api/studio/play`.
  // `api/arquipelago/cliente` (o jogo compilado: manifesto e módulos com hash) também fica FORA:
  // o navegador importa o módulo sem a prova da sessão (`x-sz-session`) e o arquivo é público.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/me/avatar|api/members/avatar/snapshot|api/hub/uploads/image|api/hub/showcase|api/studio/publish|api/studio/play|api/studio/cleanup|api/studio/reservation-cleanup|api/internal/studio-play|api/internal/studio-publication-cleanup|api/internal/creation-cleanups|api/internal/studio-builder/execute|api/certificates|api/arquipelago/cliente).*)',
  ],
}
