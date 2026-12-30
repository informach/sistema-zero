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

// Raiz do MONOREPO: o file tracing do standalone precisa enxergar o workspace (o member-shell e os
// pacotes que ele importa). Sem isto o server.js sai sem dependências (mesma nota do Família).
const monorepoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

const isDev = process.env.NODE_ENV !== 'production'
const pythonFrameOrigins = studioPythonCspOrigins(process.env.STUDIO_PYTHON_FRAME_ORIGINS, isDev)

/**
 * CSP do app Escola. Na A1 era curta (tudo da própria origem). Desde a A4 a professora faz a aula
 * no Escola (os cursos das trilhas e os da formação), com as MESMAS peças de aula do
 * Família: vídeo do YouTube (nocookie) e do Vimeo, áudio e imagens da autoria, o bloco interativo
 * em `iframe srcdoc` (que herda esta CSP) e o Estúdio, o Pinta e o Molda embutidos. Por isso a régua
 * é a da aula do Família (`familia/next.config.ts`, a `csp`), com os mesmos motivos:
 * - `frame-src` em lista fechada (o preview do Estúdio em `blob:`, YouTube nocookie e Vimeo, mais as
 *   origens do Python e do runtime publicado do Pro);
 * - `https:` em imagem, fonte, mídia, estilo, script e conexão porque o documento `srcdoc` do bloco
 *   interativo herda a CSP (a fronteira real dele é o sandbox sem `allow-same-origin`);
 * - `data:` no script e na mídia para o preview do Estúdio e o som que o aluno envia;
 * - `'wasm-unsafe-eval'` para o Molda (Manifold em WASM).
 * Vale para o app inteiro: a navegação do Next conserva a CSP do primeiro documento, então a
 * política base já precisa ter o que a aula usa. Ficam os ganhos duros: `object-src 'none'`,
 * `base-uri` e `form-action 'self'` e `frame-ancestors 'none'`.
 */
const csp = withStudioPublishedProCsp(
  withStudioPythonCsp(
    [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "frame-src 'self' blob: https://www.youtube-nocookie.com https://player.vimeo.com",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https:",
      "media-src 'self' blob: data: https:",
      "style-src 'self' 'unsafe-inline' https:",
      `script-src 'self' 'unsafe-inline' data: https: 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
      multiplayerConnectSrc(process.env.MULTIPLAYER_SOCKET_URL, isDev),
      "worker-src 'self' blob:",
      ...(isDev ? [] : ['upgrade-insecure-requests']),
    ].join('; '),
    pythonFrameOrigins,
  ),
  process.env.STUDIO_PRO_RUNTIME_URL,
  isDev,
)

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Revisão da A4: o microfone fica fechado. A fala (voz para texto) não funciona no Escola: o
  // player não liga `voiceInput`, e o app não tem `VOICE_INPUT_ENABLED` nem `OPENROUTER_API_KEY`.
  // Ligar a fala na aula pede essas variáveis, a rota `voice/transcribe` e `microphone=(self)`.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  // A área da escola é privada: nunca indexável.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  // HSTS só fora do dev (o TLS termina na borda do Railway).
  ...(isDev
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
]

const nextConfig: NextConfig = {
  // A mesma versão no HTML, no RSC e nos estáticos impede versões misturadas.
  deploymentId: process.env.RAILWAY_GIT_COMMIT_SHA || undefined,
  reactStrictMode: true,
  // Deploy em container (Railway): `.next/standalone` com server.js mínimo.
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  poweredByHeader: false,
  // O app é um BFF: variáveis sem prefixo NEXT_PUBLIC_ ficam só no servidor. O sharp (marca d'água
  // do member-shell) é binário nativo e fica fora do bundler.
  serverExternalPackages: ['sharp'],
  // O `createShell` do member-shell monta TODAS as rotas do BFF compartilhado, e elas importam os
  // pacotes de TS cru abaixo. A lista é a do Família, para o Escola compilar o mesmo grafo.
  transpilePackages: [
    '@sistemazero/ai-contracts',
    '@sistemazero/ui',
    '@sistemazero/member-shell',
    '@sistemazero/avatar-quarto',
    '@sistemazero/studio',
    '@sistemazero/pinta',
    '@sistemazero/molda',
    '@sistemazero/molda-cenarios',
    '@sistemazero/molda-cenarios-core',
    '@sistemazero/molda-cenarios-motor',
    '@sistemazero/pensa',
    'three',
  ],
  // Trilhas por faixa (U3): a Jornada do Criador saiu; os endereços antigos levam às Trilhas (os
  // cursos e as aulas com o mesmo slug e o mesmo id). 308: o link salvo segue valendo.
  async redirects() {
    return [
      { source: '/jornada', destination: '/trilhas', permanent: true },
      { source: '/jornada/:path*', destination: '/trilhas/:path*', permanent: true },
    ]
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        // Os nomes das artes do Zappy (ediSVG) incluem o hash dos próprios bytes.
        source: '/edisvg/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      // Última regra (a chave repetida vence): só a página fixa da casca da prévia do Clássico
      // aceita a própria origem, com a política dela, como no Família.
      {
        source: CLASSIC_SHELL_HOST_PATH,
        headers: Object.entries(classicShellHostHeaders()).map(([key, value]) => ({ key, value })),
      },
    ]
  },
}

export default nextConfig
