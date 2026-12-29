import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  studioPythonCspOrigins,
  withStudioPublishedProCsp,
  withStudioPythonCsp,
} from '@sistemazero/core/studio/runtime-csp'
import type { NextConfig } from 'next'

// Raiz do MONOREPO: o file tracing do standalone precisa enxergar o workspace
// (@sistemazero/ui, sharp hasteado) — sem isso o server.js sai sem dependências.
const monorepoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

const isDev = process.env.NODE_ENV !== 'production'
const pythonFrameOrigins = studioPythonCspOrigins(process.env.STUDIO_PYTHON_FRAME_ORIGINS, isDev)

/**
 * CSP do painel (defesa em profundidade — não há sink de HTML cru no app). Sem
 * nonce: o Next 16 injeta scripts inline de bootstrap e o Tailwind/libs injetam
 * estilos inline → `'unsafe-inline'` é necessário (e em dev o Turbopack/HMR usa
 * `eval`). Fontes externas reais:
 *  - `connect-src` libera os hosts de UPLOAD TUS do Vimeo (o vídeo sobe DIRETO do
 *    browser p/ o `uploadLink` — `*.cloud.vimeo.com`/`*.vimeo.com`). ⚠️ Se o Vimeo
 *    trocar de host de upload, re-extraia daí (sintoma: upload some com erro de CSP).
 *  - `connect-src` também libera `*.r2.cloudflarestorage.com`: anexo/e-book (PDF até
 *    200MB) sobe DIRETO do browser p/ o R2 via URL PUT pré-assinada — sem isso o teto
 *    de 100MB do Cloudflare Free (que fica na frente do admin) cortaria o upload.
 *  - `img-src https:` p/ as capas (R2 público + URL externa colada na autoria).
 *  - `frame-src player.vimeo.com` p/ o preview de vídeo no editor.
 *  - **Preview do Estúdio (autoria + ENTREGAS do aluno):** `script-src data:` (o script.js do
 *    aluno é um `data:text/javascript` no srcdoc — sem ele o preview da entrega abre os blocos mas
 *    fica EM BRANCO) + `https:` (CDN pinado de extensão, ex.: Three.js do Jogo 3D) +
 *    `media/font/style/img https:` (subrecursos passivos). Ver o bloco `script-src` abaixo. Espelha
 *    o community-kids; o sandbox sem `allow-same-origin` + a meta-CSP do srcdoc são a fronteira.
 *  - Cloudflare Insights: o admin fica atrás do Cloudflare (Free), que INJETA o beacon
 *    `beacon.min.js` e o reporta em `cloudflareinsights.com/cdn-cgi/rum`. O script é coberto por
 *    `script-src https:`; o report fica explícito no `connect-src`. (Desligável no dashboard.)
 */
const pythonCsp = withStudioPythonCsp(
  [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    // `blob:` p/ o preview/iframe do editor embarcável @sistemazero/studio (autoria + entregas).
    "frame-src 'self' blob: https://player.vimeo.com",
    "img-src 'self' data: blob: https:",
    // `https:` p/ subrecursos PASSIVOS do preview do Estúdio (web fonts, áudio/vídeo, CSS externo).
    "font-src 'self' data: https:",
    "media-src 'self' blob: data: https:",
    "style-src 'self' 'unsafe-inline' https:",
    // `data:` é o que faz o PREVIEW do Estúdio renderizar nas ENTREGAS: o script.js do aluno é
    // injetado como `<script src="data:text/javascript;base64,…">` num iframe `srcdoc`, que HERDA
    // esta CSP do pai (só pode RESTRINGIR). Sem `data:` aqui, a entrega abre os blocos certinhos mas
    // o preview fica EM BRANCO (o professor não vê o resultado). `https:` libera o CDN pinado de
    // extensão (ex.: Three.js do Jogo 3D). A fronteira REAL do preview é o sandbox SEM
    // `allow-same-origin` + a meta-CSP tight do próprio srcdoc (sem connect/worker —
    // `studio/preview/csp.ts`); o painel não tem sink de HTML cru. Espelha o community-kids (mesmo
    // código de aluno, mesma fronteira). `https:` também cobre o beacon do Cloudflare Insights.
    // The shared ediSVG layout engine uses bundled Yoga WASM; this does not enable JS eval.
    `script-src 'self' 'unsafe-inline' data: https: 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
    "connect-src 'self' https://*.vimeo.com https://*.cloud.vimeo.com https://*.r2.cloudflarestorage.com https://cloudflareinsights.com",
    "worker-src 'self' blob:",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; '),
  pythonFrameOrigins,
)
// Next client navigation keeps the original document policy for every Pro consumer.
const csp = withStudioPublishedProCsp(pythonCsp, process.env.STUDIO_PRO_RUNTIME_URL, isDev)

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // ⚠️ Câmera, microfone e compartilhamento de tela valem no painel INTEIRO (14/10/2026), não só
  // na sala `/admin/professor/ao-vivo/:id`. O navegador aplica a Permissions-Policy do PRIMEIRO
  // documento carregado, e a navegação do Next (`<Link>`) troca de página sem carregar outro:
  // quem chegava à sala pelo menu ficava com `camera=()` e dava a aula muda (C1 do review das
  // oficinas). O painel é só da equipe e nenhum código fora da sala pede esses aparelhos; por
  // isso a política geral libera `(self)`. O `frame-src` com o R2 da prévia continua POR ROTA
  // (abaixo), então todo link para a sala segue sendo `<a href>` (navegação completa).
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=()',
  },
  // Espelha community/community-kids: COOP isola o browsing-context group (um
  // popup cross-origin não retém window.opener) e CORP impede outros sites de
  // carregarem respostas autenticadas do painel como subrecurso (sondagem por
  // timing). `same-site` preserva os subdomínios *.sistemazero.com.br. COEP
  // fica OFF de propósito — só seria preciso p/ SharedArrayBuffer e quebraria
  // iframes/imagens cross-origin (player do Vimeo na autoria).
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  // Painel administrativo: nunca indexável por buscadores.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  // HSTS só em produção (TLS termina na borda do Railway; dev local é http).
  ...(isDev
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
]

const nextConfig: NextConfig = {
  // The same release identity in HTML, RSC and static assets prevents mixed versions.
  deploymentId: process.env.RAILWAY_GIT_COMMIT_SHA || undefined,
  reactStrictMode: true,
  // Deploy em container (Railway): `.next/standalone` com server.js mínimo.
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  // Painel administrativo não anuncia o framework na borda.
  poweredByHeader: false,
  // O painel é um BFF: nunca exponha segredos ao bundle do cliente.
  // Variáveis sem prefixo NEXT_PUBLIC_ ficam só no servidor.
  // sharp é binário nativo (.node) — não deixe o bundler tentar empacotá-lo.
  // (O Sentry NÃO usa SDK aqui — fala o protocolo de ingestão via fetch, sem dep
  // externa, justamente p/ não depender do tracing de externos do standalone.)
  serverExternalPackages: ['sharp', 'pdfjs-dist', '@napi-rs/canvas'],
  // ⚠️ NÃO tente resolver o worker do PDF.js aqui com `outputFileTracingIncludes`:
  // o build com Turbopack IGNORA essa opção (testado — o arquivo não entra no
  // standalone). O que funciona é a aresta de import ESTÁTICA no código, como já
  // é feito com o @napi-rs/canvas — ver `extractPdfText` em server/zappy-knowledge.ts.
  // Pacotes workspace com TS cru (componentes compartilhados + editor embarcável) — transpilar junto.
  transpilePackages: [
    '@sistemazero/ai-contracts',
    '@sistemazero/arquipelago-admin',
    '@sistemazero/ui',
    '@sistemazero/studio',
    '@sistemazero/pinta',
    // Só o subpath puro `scene-document` (o resumo da entrega do bloco de Molda).
    '@sistemazero/molda',
    '@sistemazero/member-shell',
    '@sistemazero/avatar-quarto',
  ],
  // Security headers em TODAS as respostas (inclui `/api/media/*`, que fica fora
  // do matcher do `proxy.ts`). Fonte única — não duplicar no proxy.
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      ...['/admin/professor/ao-vivo/:id', '/ao-vivo/demonstracao/:id'].map((source) => ({
        source,
        headers: [
          {
            key: 'Content-Security-Policy',
            value: csp.replace(
              "frame-src 'self' blob:",
              "frame-src 'self' blob: https://*.r2.cloudflarestorage.com",
            ),
          },
        ],
      })),
      {
        // Every generated artwork URL includes its content hash.
        source: '/edisvg/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
  // Trilhas por faixa (U4): os editores da Jornada e a fila das Maestrias saíram; os endereços
  // guardados da equipe levam a Faixas e trilhas.
  async redirects() {
    return [
      ...ADMIN_RETIRED_JOURNEY_SOURCES.map((source) => ({
        source,
        destination: '/admin/faixas',
        permanent: true,
      })),
      // Lote FE: a tela antiga das trilhas (Cursos e trilhas › Trilhas) saiu; as trilhas, inclusive
      // as livres, as dos pais e as "outras", estão na Matriz de Faixas e trilhas.
      { source: '/admin/membros/trilhas', destination: '/admin/faixas/matriz', permanent: true },
    ]
  },
}

const ADMIN_RETIRED_JOURNEY_SOURCES = [
  '/admin/professor/jornada',
  '/admin/professor/jornada-kids',
  '/admin/professor/jornada-adulta',
  '/admin/professor/maestrias',
] as const

export default nextConfig
