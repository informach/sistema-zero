import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

// Raiz do MONOREPO: o file tracing do standalone precisa enxergar o workspace (o member-shell e os
// pacotes que ele importa). Sem isto o server.js sai sem dependências (mesma nota do Família).
const monorepoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

const isDev = process.env.NODE_ENV !== 'production'

/**
 * CSP do app Escola (A1). O app só tem as telas da gestão e do professor: nada de aula, vídeo,
 * Estúdio ou conteúdo de autoria embutido. Por isso a régua é mais curta que a do Família: tudo da
 * própria origem, e `'unsafe-inline'` só porque o Next 16 injeta o bootstrap e os estilos inline
 * (em dev o Turbopack usa `eval`). Quando uma tela das etapas A2/A3 precisar de outra origem, ela
 * entra aqui com o motivo.
 */
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "frame-src 'none'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "connect-src 'self'",
  "worker-src 'self' blob:",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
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
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
