import node from '@astrojs/node'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

const staging = process.env.RAILWAY_ENVIRONMENT_NAME === 'staging'
const site = process.env.FUNNEL_PUBLIC_URL ?? 'http://localhost:4321'

const commercialPages = [
  '/',
  '/familia',
  '/kids/familia',
  '/familia/cursos/vilao-em-aliado',
  '/familia/cursos/como-ajudar-seu-filho-autista-nas-frustracoes',
  '/termos',
  '/privacidade',
  '/kids/vilao-em-aliado/termos',
  '/kids/como-ajudar-seu-filho-autista-nas-frustracoes/termos',
].map((path) => new URL(path, site).href)

// Páginas de marketing são pré-renderizadas (estáticas, prontas p/ CDN); as rotas
// dinâmicas (resultado, checkout, admin, /api/*) optam por SSR via
// `export const prerender = false`. Por isso `output: 'server'` + adapter Node
// standalone (roda no Bun via `bun ./dist/server/entry.mjs`).
export default defineConfig({
  output: 'server',
  // bodySizeLimit: o default do adapter é 1GB (!) — um POST JSON gigante seria
  // bufferizado em memória. 64KB cobre com folga o maior corpo legítimo
  // (checkout de cartão ≈ 2KB); excedente falha no parse → 400 BAD_REQUEST.
  adapter: node({ mode: 'standalone', bodySizeLimit: 64 * 1024 }),
  site,
  // Redireciona as URLs planas antigas (pré-multifunil) para o funil default em
  // /pro/comunidade-dos-criadores/* (301). Cortesia — não havia tráfego nelas; mantém
  // qualquer link/anúncio antigo funcionando. Novos funis vivem em /<audience>/<produto>/*.
  redirects: {
    // No novo funil, as rotas curtas passam pela middleware para manter a atribuição.
    ...(staging
      ? {}
      : {
          '/quiz': '/pro/comunidade-dos-criadores/quiz',
          '/oferta': '/pro/comunidade-dos-criadores/oferta',
          '/resultado': '/pro/comunidade-dos-criadores/resultado',
          '/checkout': '/pro/comunidade-dos-criadores/checkout',
          '/obrigado': '/pro/comunidade-dos-criadores/obrigado',
        }),
    // Endereços legais antigos (301): o índice dos Termos (um por oferta) e a Política única.
    '/termos-de-uso': '/termos',
    '/politica-de-privacidade': '/privacidade',
  },
  integrations: [
    react(),
    sitemap({
      // As ofertas vivem em rotas dinâmicas SSR (`/[audience]/[produto]/oferta`),
      // que o sitemap não enumera sozinho → listamos explicitamente. Ao adicionar
      // um funil indexável, inclua a URL da sua oferta aqui.
      customPages: staging
        ? commercialPages
        : [
            `${site}/pro/comunidade-dos-criadores/oferta`,
            `${site}/pro/comunidade-dos-criadores/oferta/continuar`,
            `${site}/pro/desafio-primeiro-jogo/oferta`,
            `${site}/pro/cade-todo-mundo/oferta`,
            `${site}/kids/cade-todo-mundo/oferta`,
            `${site}/kids/desafio-primeiro-jogo/oferta`,
            `${site}/kids/comunidade-dos-criadores/oferta`,
            `${site}/kids/comunidade-dos-criadores/oferta/continuar`,
            // Guia para pais: a página pública do funil `kids/vilao-em-aliado` (o `/oferta` aponta para
            // ela no canonical).
            `${site}/kids/vilao-em-aliado`,
            // Curso para pais com a psicóloga Vivianne Lima (o `/oferta` aponta para ela no canonical).
            `${site}/kids/como-ajudar-seu-filho-autista-nas-frustracoes`,
            // Páginas legais (SSR, não enumeradas sozinhas): o índice dos Termos, a Política única e
            // o Termo de cada oferta.
            `${site}/termos`,
            `${site}/privacidade`,
            `${site}/pro/comunidade-dos-criadores/termos`,
            `${site}/kids/desafio-primeiro-jogo/termos`,
            `${site}/kids/comunidade-dos-criadores/termos`,
            `${site}/pro/desafio-primeiro-jogo/termos`,
            `${site}/kids/cade-todo-mundo/termos`,
            `${site}/pro/cade-todo-mundo/termos`,
            `${site}/kids/vilao-em-aliado/termos`,
            `${site}/kids/como-ajudar-seu-filho-autista-nas-frustracoes/termos`,
          ],
      // Mantém no sitemap só as páginas indexáveis (exclui as noindex/privadas).
      filter: (page) =>
        staging
          ? commercialPages.includes(page)
          : !/\/(admin|checkout|resultado|quiz|obrigado|upsell|downsell|api)(\/|$)/.test(
              new URL(page).pathname,
            ),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Pré-bundla deps que só são alcançadas por ilhas lazy (client:idle) ou import
    // dinâmico — senão o Vite as descobre "tarde", re-otimiza no meio da sessão e
    // devolve 504 "Outdated Optimize Dep" no chunk em voo (a ilha não hidrata).
    // Ver o gotcha "504 (Outdated Optimize Dep)" no CLAUDE.md.
    optimizeDeps: {
      include: [
        'zod',
        'motion/react',
        'payment-token-efi',
        // Deps de terceiros do @sistemazero/ui (consumido pelas ilhas do /admin):
        // pré-bundla p/ não disparar o churn de "504 Outdated Optimize Dep".
        'lucide-react',
        'class-variance-authority',
        'clsx',
        'tailwind-merge',
        'qrcode',
      ],
    },
  },
  server: { port: 4321, host: true },
})
