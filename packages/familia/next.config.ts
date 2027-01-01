import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  studioPythonCspOrigins,
  withStudioPublishedProCsp,
  withStudioPythonCsp,
} from '@sistemazero/core/studio/runtime-csp'
import { multiplayerConnectSrc } from '@sistemazero/member-shell/lib/multiplayer-csp'
import {
  CLASSIC_SHELL_HOST_PATH,
  classicShellHostHeaders,
} from '@sistemazero/member-shell/lib/studio-classic-shell-host'
import type { NextConfig } from 'next'
import { familiaRedirects } from './src/lib/familia-routes'

// Raiz do MONOREPO: o file tracing do standalone precisa enxergar o workspace
// (@sistemazero/ui, sharp hasteado) — sem isso o server.js sai sem dependências.
const monorepoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

const isDev = process.env.NODE_ENV !== 'production'
const pythonFrameOrigins = studioPythonCspOrigins(process.env.STUDIO_PYTHON_FRAME_ORIGINS, isDev)

/**
 * CSP da área do aluno (defesa em profundidade — não há sink de HTML cru: o
 * rich_text usa conversor markdown controlado e embeds rodam em sandbox). Sem
 * nonce: o Next 16 injeta scripts inline de bootstrap e Tailwind/libs injetam
 * estilos inline → `'unsafe-inline'` (e em dev o Turbopack/HMR usa `eval`).
 *
 * ⚠️ O bloco interativo/embed v3 é `iframe srcDoc`, e documento `srcdoc` HERDA a
 * CSP do pai: conteúdo autoral (CodeMirror do admin) pode puxar lib/fonte/CSS de
 * CDN e fazer fetch — por isso `https:` em script/style/font/connect/img/media
 * (a fronteira REAL do embed é o sandbox SEM allow-same-origin). Os ganhos duros
 * que ficam: `object-src 'none'`, `base-uri`/`form-action 'self'`,
 * `frame-ancestors 'none'` e `frame-src` em ALLOWLIST (YouTube nocookie + Vimeo
 * — iframe de vídeo nunca aponta p/ host arbitrário; srcdoc não passa por
 * frame-src). `worker-src blob:` é o pdf.js do livro 3D (worker do bundle).
 */
const pythonCsp = withStudioPythonCsp(
  [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    // `blob:` p/ o preview/iframe do bloco `studio` (editor embarcável @sistemazero/studio).
    "frame-src 'self' blob: https://www.youtube-nocookie.com https://player.vimeo.com",
    // Capas de curso são URLs externas arbitrárias da autoria + avatares do R2.
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    // Blocos de áudio (bucket R2 público) e vídeo "file" legado tocam URL externa.
    // `data:` pelo MESMO motivo do `script-src` abaixo: o som que o aluno envia ao
    // Estúdio é embutido como `data:audio/…` e tocado dentro do iframe `srcdoc`,
    // que herda esta CSP. Sem ele o som carrega e não toca, em silêncio.
    "media-src 'self' blob: data: https:",
    "style-src 'self' 'unsafe-inline' https:",
    // `data:` p/ o preview do Estúdio (bloco `studio`): o script.js do aluno é injetado
    // como `<script src="data:text/javascript;base64,…">` no iframe `srcdoc`, que HERDA
    // esta CSP (só RESTRINGE, nunca relaxa) — sem `data:`, o preview não executa o código.
    // Molda compila o Manifold em WASM neste documento. A navegação Next desde
    // /criar conserva a CSP inicial; a permissão precisa existir na política base.
    // Esta keyword permite apenas WASM, mantendo eval JavaScript restrito ao dev.
    `script-src 'self' 'unsafe-inline' data: https: 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
    multiplayerConnectSrc(process.env.MULTIPLAYER_SOCKET_URL, isDev),
    "worker-src 'self' blob:",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; '),
  pythonFrameOrigins,
)
// Next client navigation keeps the original document policy for every Pro consumer.
const csp = withStudioPublishedProCsp(pythonCsp, process.env.STUDIO_PRO_RUNTIME_URL, isDev)
const proCsp = csp
  .replace(
    /script-src[^;]+/,
    "script-src 'self' 'unsafe-inline' data: https: 'unsafe-eval' 'wasm-unsafe-eval' blob:",
  )
  .replace(
    "frame-src 'self' blob:",
    "frame-src 'self' blob: https://*.webcontainer-api.io https://stackblitz.com https://*.staticblitz.com",
  )

// Arquipélago Vagalume (A27, revisão de 31/10/2026): a regra própria da página do jogo, como no
// Kids. Sem `'unsafe-eval'` nem os quadros do WebContainer (lacunas, 01/11/2026): o modo Código
// abre a rota isolada `/estudio/pro/...` num quadro da mesma origem (`frame-src 'self'`). Os
// vídeos das aulas ficam de fora: a página não tem aula e a COEP `credentialless` os impediria.
const arquipelagoCsp = csp.replace(' https://www.youtube-nocookie.com https://player.vimeo.com', '')
// O Pro num quadro por cima do jogo: a rota isolada só aceita ser embutida pela própria origem, e
// só com `?embed=arquipelago`. Sem o parâmetro, segue `frame-ancestors 'none'`.
const proEmbutidoCsp = proCsp.replace("frame-ancestors 'none'", "frame-ancestors 'self'")

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Entrada por voz no Pensa usa o microfone desta origem; câmera continua restrita à sala.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
  // Isolamento de janela/recurso (defesa em profundidade). COOP corta a referência
  // de janela de um abridor cross-origin; CORP barra que outra origem embuta as
  // respostas autenticadas como subrecurso (sondagem por timing). COEP fica OFF de
  // propósito: quebraria os iframes cross-origin de vídeo (youtube-nocookie/vimeo) e
  // só é preciso p/ SharedArrayBuffer (terminal off).
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  // Área do aluno é privada: nunca indexável por buscadores (espelha o admin).
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  // HSTS só em produção (TLS termina na borda do Railway; dev local é http).
  ...(isDev
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
]

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_EDICAO_SONORA: isDev ? '' : process.env.RAILWAY_GIT_COMMIT_SHA || '' },
  // The same release identity in HTML, RSC and static assets prevents mixed versions.
  deploymentId: process.env.RAILWAY_GIT_COMMIT_SHA || undefined,
  reactStrictMode: true,
  // Deploy em container (Railway): `.next/standalone` com server.js mínimo.
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  // Área do aluno não anuncia o framework na borda.
  poweredByHeader: false,
  // O app é um BFF: nunca exponha segredos ao bundle do cliente.
  // Variáveis sem prefixo NEXT_PUBLIC_ ficam só no servidor.
  // sharp é binário nativo (upload de avatar + marca d'água) — fora do bundler.
  // (O Sentry NÃO usa SDK aqui — ingestão via fetch, sem dep externa, imune ao
  // tracing de externos do standalone/Turbopack; mesma decisão do admin.)
  serverExternalPackages: ['sharp'],
  // Pacotes workspace com TS cru (componentes/BFF compartilhados) — transpilar junto.
  // three: recomendação oficial do react-three-fiber p/ Next 13.1+ (livro 3D do e-book).
  transpilePackages: [
    '@sistemazero/ai-contracts',
    '@sistemazero/ui',
    '@sistemazero/member-shell',
    '@sistemazero/avatar-quarto',
    '@sistemazero/studio',
    // ⚠️ O bloco de Pinta é KIDS na prática, mas o renderizador de blocos é COMPARTILHADO: o
    // `lesson-blocks` do member-shell referencia o `PintaBlockView`, então o bundler do adulto
    // precisa compilar o pacote mesmo que nenhuma aula daqui use o bloco.
    '@sistemazero/pinta',
    '@sistemazero/molda',
    // Molda Cenários (a oficina de cenários 3D): telas, documento e motor 3D.
    '@sistemazero/molda-cenarios',
    '@sistemazero/molda-cenarios-core',
    '@sistemazero/molda-cenarios-motor',
    '@sistemazero/pensa',
    'three',
  ],
  // Endereços que mudaram de lugar com a proposta Família (03/12/2026): `src/lib/familia-routes.ts`.
  async redirects() {
    return familiaRedirects()
  },
  // Security headers em TODAS as respostas (inclui `/api/me/avatar` e estáticos,
  // fora do matcher do `proxy.ts`). Fonte única — não duplicar no proxy.
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/((?!estudio/pro/).*)',
        headers: [{ key: 'Content-Security-Policy', value: csp }],
      },
      // `:path*` também casa com `/arquipelago` sozinho.
      {
        source: '/arquipelago/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: arquipelagoCsp },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      {
        source: '/estudio/pro/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: proCsp,
          },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      // O mesmo Pro aberto pelo jogo num quadro (`?embed=arquipelago`, lacunas de 01/11/2026): a
      // regra que vem depois vence, então só aqui o quadro da própria origem é aceito.
      {
        source: '/estudio/pro/:path*',
        has: [{ type: 'query', key: 'embed', value: 'arquipelago' }],
        headers: [
          { key: 'Content-Security-Policy', value: proEmbutidoCsp },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [{ key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' }],
      },
      // ⭐ A SALA da oficina ao vivo (curso ao vivo, 14/10/2026), como no Kids: câmera e
      // tela liberadas SÓ nesta rota, além do microfone e do jogo num documento temporário do R2
      // privado (o `frame-src`). O cabeçalho vale para o documento carregado: a sala se abre e se
      // deixa por navegação COMPLETA (`<a>`), nunca por `<Link>` (a aba seguiria com a câmera
      // liberada nas outras telas). A regra vem DEPOIS da geral: a chave repetida vence.
      {
        source: '/oficinas/aulas/:id',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: csp.replace(
              "frame-src 'self' blob:",
              "frame-src 'self' blob: https://*.r2.cloudflarestorage.com",
            ),
          },
        ],
      },
      // Kill-switch do service worker fantasma (public/sw.js): o update-check do
      // navegador precisa SEMPRE buscar a versão nova — nunca servir do cache HTTP.
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
      },
      {
        // Os nomes das artes exportadas incluem o hash dos próprios bytes.
        source: '/edisvg/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      // Última regra: somente a página fixa da casca aceita a própria origem.
      // Não herdar a CSP das aulas: o jogo já traz a sua política no sandbox opaco.
      {
        source: CLASSIC_SHELL_HOST_PATH,
        headers: Object.entries(classicShellHostHeaders()).map(([key, value]) => ({ key, value })),
      },
    ]
  },
}

export default nextConfig
