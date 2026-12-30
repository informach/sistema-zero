import { createRequire } from 'node:module'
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

// Raiz do MONOREPO: o file tracing do standalone precisa enxergar o workspace
// (@sistemazero/ui, sharp hasteado) — sem isso o server.js sai sem dependências.
const monorepoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
// Molda e o Estúdio usam Three.js no mesmo client bundle. Fixar ambos na cópia
// do kids evita duas instâncias da biblioteca (e classes/constantes incompatíveis).
const resolveFromKids = createRequire(
  path.join(path.dirname(fileURLToPath(import.meta.url)), 'package.json'),
)
const threePackageRoot = path.dirname(path.dirname(resolveFromKids.resolve('three')))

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
/**
 * Monta a CSP. `pro:true` = a rota ISOLADA do modo Código (`/estudio/pro`), a
 * ÚNICA que roda o WebContainer: relaxa `script-src` p/ `'unsafe-eval'`/
 * `'wasm-unsafe-eval'`/`blob:` e libera o iframe do webcontainer em `frame-src`.
 * Esse afrouxamento fica ESCOPADO nessa rota (ver `headers()`); o resto do app kids
 * mantém a CSP estrita e SEM WASM. `connect-src https:`/`worker-src blob:` já cobrem.
 */
function buildCsp({ pro }: { pro: boolean }): string {
  // The shared ediSVG layout engine uses bundled Yoga WASM; authored frames stay sandboxed.
  const scriptSrc = pro
    ? "script-src 'self' 'unsafe-inline' data: https: 'unsafe-eval' 'wasm-unsafe-eval' blob:"
    : `script-src 'self' 'unsafe-inline' data: https: 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`
  // `blob:` p/ o preview/iframe do bloco `studio`; no pro, + os iframes do WebContainer:
  // o dev-server (`*.webcontainer-api.io`) E o iframe de BOOT (`stackblitz.com`/
  // `*.staticblitz.com`) — sem este último o WebContainer nunca boota (o console
  // acusa "Framing 'https://stackblitz.com/' violates frame-src"). A doc do Studio
  // (embedding.md) listava só o webcontainer-api.io; o boot real usa o stackblitz.
  const frameSrc = pro
    ? "frame-src 'self' blob: https://www.youtube-nocookie.com https://player.vimeo.com https://*.webcontainer-api.io https://stackblitz.com https://*.staticblitz.com"
    : "frame-src 'self' blob: https://www.youtube-nocookie.com https://player.vimeo.com"
  const pythonCsp = withStudioPythonCsp(
    [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      frameSrc,
      // Capas de curso são URLs externas arbitrárias da autoria + avatares do R2.
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https:",
      // Blocos de áudio (bucket R2 público) e vídeo "file" legado tocam URL externa.
      // `data:` p/ o SOM do Estúdio: o áudio que a criança envia é embutido como
      // `data:audio/…` e tocado tanto pelo `<audio>` da prévia (nesta página) quanto
      // pelo `new Audio()` do jogo, dentro do iframe `srcdoc` — que HERDA esta CSP
      // (só pode RESTRINGIR, nunca relaxar), exatamente como o `script-src` abaixo.
      // Sem `data:` aqui, o som carrega mas NÃO TOCA, e a recusa é silenciosa: só
      // aparece no console como "Refused to load media from 'data:audio/…'".
      "media-src 'self' blob: data: https:",
      "style-src 'self' 'unsafe-inline' https:",
      // `data:` p/ o preview do Estúdio (@sistemazero/studio): o script.js do aluno é
      // injetado como `<script src="data:text/javascript;base64,…">` dentro do iframe
      // `srcdoc`, que HERDA esta CSP (só pode RESTRINGIR, nunca relaxar) — sem `data:`
      // aqui, o preview do bloco/estúdio não executa o código da criança. Risco baixo: já
      // há `'unsafe-inline'` e não existe sink de HTML cru; o sandbox SEM allow-same-origin
      // segue sendo a fronteira real.
      scriptSrc,
      multiplayerConnectSrc(process.env.MULTIPLAYER_SOCKET_URL, isDev),
      "worker-src 'self' blob:",
      ...(isDev ? [] : ['upgrade-insecure-requests']),
    ].join('; '),
    pythonFrameOrigins,
  )
  // Next client navigation keeps the original document policy for every Pro consumer.
  return withStudioPublishedProCsp(pythonCsp, process.env.STUDIO_PRO_RUNTIME_URL, isDev)
}

const strictCsp = buildCsp({ pro: false })
const proCsp = buildCsp({ pro: true })
// Arquipélago Vagalume (A27, revisão de 31/10/2026): a página do jogo tem a SUA regra, montada
// pelo que roda nela, e não a cópia da rota Pro.
// - `'wasm-unsafe-eval'`: a física (Rapier) e o Molda são WebAssembly.
// - Sem `'unsafe-eval'` nem os quadros do WebContainer (lacunas, 01/11/2026): o modo Código
//   (o projeto Pro e o desafio Pro) abre a rota isolada `/estudio/pro/...` num quadro da mesma
//   origem (`frame-src 'self'`), e é ela que roda o terminal.
// - Sem os vídeos das aulas (YouTube e Vimeo): a página do jogo não tem aula, e a COEP
//   `credentialless` daqui já os impediria de carregar.
// O executor do Python e o do Pro publicado entram pelos mesmos `withStudio*Csp` do resto.
const arquipelagoCsp = strictCsp.replace(
  ' https://www.youtube-nocookie.com https://player.vimeo.com',
  '',
)
// O Pro num quadro por cima do jogo (lacunas, 01/11/2026): a rota isolada só aceita ser embutida
// pela própria origem, e só com `?embed=arquipelago`. Sem o parâmetro, segue `frame-ancestors 'none'`.
const proEmbutidoCsp = proCsp.replace("frame-ancestors 'none'", "frame-ancestors 'self'")

// Headers de segurança comuns a TODAS as rotas — SEM a CSP (aplicada por-rota em
// `headers()`: estrita em tudo, relaxada só em `/estudio/pro`). COOP fica aqui (vale
// em toda página, inclusive a pro); a COEP é adicionada SÓ na rota pro.
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Microfone liberado para a PRÓPRIA origem (14/10/2026): a criança fala em vez de escrever
  // para a equipe. Tem que ser global: o cabeçalho vale para o PRIMEIRO documento carregado e
  // a navegação do Next o mantém, então liberar só na fase e nos Recados não funcionaria para
  // quem chega por um link. `(self)` não alcança os iframes de terceiros nem as prévias em
  // `srcdoc` sem `allow-same-origin`, e o navegador ainda pergunta antes de abrir o microfone.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
  // Isolamento de janela/recurso (defesa em profundidade numa área infantil). COOP
  // corta a referência de janela de um abridor cross-origin; CORP barra que outra
  // origem embuta as respostas autenticadas como subrecurso (sondagem por timing).
  // COEP fica OFF globalmente de propósito (quebraria os iframes cross-origin de vídeo
  // youtube-nocookie/vimeo) — só a rota `/estudio/pro` a liga (credentialless), onde não
  // há vídeo e o WebContainer precisa do cross-origin isolation p/ o SharedArrayBuffer.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  // Área do aluno é privada: nunca indexável por buscadores (espelha o admin).
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  // HSTS só em produção (TLS termina na borda do Railway; dev local é http).
  ...(isDev
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
]

// A versão já aparece nos arquivos estáticos do Next. Uma aba da versão anterior
// pode bater no servidor novo. Só marcar como imutável a edição que este servidor gera.
const revisao = process.env.RAILWAY_GIT_COMMIT_SHA
const edicaoDosMapas = !isDev && revisao && /^[0-9a-f]{40}$/.test(revisao) ? revisao : ''

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_EDICAO_MAPAS: edicaoDosMapas },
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
    '@sistemazero/arquipelago-contracts',
    '@sistemazero/avatar-quarto',
    '@sistemazero/studio',
    '@sistemazero/pensa',
    '@sistemazero/pinta',
    '@sistemazero/molda',
    // Molda Cenários (a oficina de cenários 3D): telas, documento e motor 3D.
    '@sistemazero/molda-cenarios',
    '@sistemazero/molda-cenarios-core',
    '@sistemazero/molda-cenarios-motor',
    'three',
  ],
  // O acesso direto ao Estúdio em rede de alta latência esperava dezenas de
  // arquivos em sequência. Agrupe os menores sem antecipar o editor ou os modos.
  experimental: {
    turbopackChunking: {
      // Limitar a fila na entrada a frio. Cada grupo mantém seus imports dinâmicos,
      // inclusive o desenho escolhido por faixa e os editores abertos sob demanda.
      maxChunkCountPerGroup: 8,
      requestCost: 400_000,
      minChunkSize: 220_000,
      maxMergeChunkSize: 700_000,
      // Nos links diretos do mapa, o último script pode esperar mais de 1 s na fila.
      // Dar prioridade à primeira carga só nessas entradas, mantendo a divisão por faixa.
      priorityRoutes: [
        /\/bibliotecas\/\[libraryId\](?:\/page)?$/,
        /\/trilhas\/\[id\]\/biblioteca\/\[libraryId\](?:\/page)?$/,
      ],
      priorityBoost: 3,
    },
  },
  turbopack: {
    // Turbopack no Windows ainda não aceita um caminho absoluto `C:\...` no
    // alias; esta pasta é o link do workspace para a mesma raiz calculada acima.
    resolveAlias: { three: './node_modules/three' },
  },
  webpack(config) {
    config.resolve.alias = { ...config.resolve.alias, three: threePackageRoot }
    return config
  },
  // Security headers em TODAS as respostas (inclui `/api/me/avatar` e estáticos,
  // fora do matcher do `proxy.ts`). Fonte única — não duplicar no proxy.
  //
  // ⚠️ A CSP é aplicada por-rota, NUNCA duas vezes na mesma rota: dois headers CSP =
  // o navegador enforça a INTERSEÇÃO (a estrita venceria e o WASM do WebContainer
  // seria bloqueado). Por isso a estrita usa um negative-lookahead que EXCLUI
  // `/estudio/pro`, e a rota pro recebe a sua própria CSP (relaxada) + COEP. QA em
  // navegador DEVE confirmar: `/estudio/pro` com COEP + `wasm-unsafe-eval`; todo o
  // resto com a CSP estrita e SEM COEP (os vídeos das aulas seguem tocando).
  async headers() {
    return [
      // Comuns a tudo (sem CSP; COOP/CORP/etc.).
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/oficinas/aulas/:id',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), display-capture=(self), geolocation=()',
          },
        ],
      },
      // Lote K (K1): a câmera lê o QR do crachá na entrada do tablet da escola. Só nesta página, que
      // o tablet sempre abre como documento novo (o adulto que prepara, o "Sair" e a saída sozinha
      // carregam a página inteira de novo), como a regra acima.
      {
        source: '/escola/entrar',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=()',
          },
        ],
      },
      // CSP ESTRITA em tudo, EXCETO a rota isolada do modo Código. O lookahead é
      // ancorado em `estudio/pro/` (com barra): uma rota IRMÃ futura de prefixo
      // parecido (ex.: `/estudio/professor`) recebe a CSP estrita normalmente, em
      // vez de ficar SEM CSP (não casaria nem esta regra nem a `/estudio/pro/:path*`).
      {
        source: '/((?!estudio/pro/).*)',
        headers: [{ key: 'Content-Security-Policy', value: strictCsp }],
      },
      {
        source: '/oficinas/aulas/:id',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: strictCsp.replace(
              "frame-src 'self' blob:",
              "frame-src 'self' blob: https://*.r2.cloudflarestorage.com",
            ),
          },
        ],
      },
      {
        source: '/criar/oficinas/:workspaceId',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: strictCsp.replace(
              "frame-src 'self' blob:",
              "frame-src 'self' blob: https://*.r2.cloudflarestorage.com",
            ),
          },
        ],
      },
      // `:path*` também casa com `/arquipelago` sozinho: a regra vale para a página e para o que
      // vier abaixo dela.
      {
        source: '/arquipelago/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: arquipelagoCsp },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      // Rota isolada do modo Código (PRO/WebContainer): CSP relaxada (WASM) + COEP
      // credentialless — escopados AQUI para não vazar p/ as páginas com vídeo.
      {
        source: '/estudio/pro/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: proCsp },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
          // (Um `Clear-Site-Data: "cache"` TEMPORÁRIO viveu aqui em 13/07/2026
          // para curar navegadores com o bootstrap de worker do Turbopack
          // cacheado sem COEP — ver o comentário da regra de /_next/static.)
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
      // Workers do Monaco DENTRO da rota PRO: uma página com COEP só cria um
      // dedicated worker se o SCRIPT do worker também vier com COEP (check de
      // compatibilidade de embedder policy do HTML spec). Os workers saem de
      // `/_next/static/chunks/…` — sem o header aqui, o `new Worker(...)` falha
      // com um error event e o Monaco cai no fallback de MAIN THREAD ("Could not
      // create web worker(s)…" no console; o compilador do TS ~11MB congelando a
      // UI). COEP em subrecurso que nunca é documento é INERTE nas demais
      // páginas (só documentos e worker scripts consultam o header) — os vídeos
      // das aulas seguem intactos.
      {
        source: '/_next/static/:path*',
        headers: [{ key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' }],
      },
      ...(edicaoDosMapas
        ? [
            {
              source: '/computacao-mapas/:versao(v1|v2)/:arquivo([a-z-]+).json',
              has: [{ type: 'query' as const, key: 'edicao', value: edicaoDosMapas }],
              headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
            },
          ]
        : []),
      {
        // Every generated artwork URL includes its content hash.
        source: '/edisvg/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        // Ilustrações, marca e mapas também mudam sem mudar de nome. No dia, a tela usa o que já
        // baixou; na semana seguinte, mostra a guardada e confere a nova por trás.
        source: '/:pasta(ilustra|marca|mapas|jornada|kids)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        // Áudios e moeda da pasta pública mudam
        // de conteúdo sem mudar de nome quando ela reexporta do editor — mesmo TTL.
        source: '/zappy/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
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
