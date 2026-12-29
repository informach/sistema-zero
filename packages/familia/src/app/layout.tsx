import { renderedPalette } from '@sistemazero/core/palette'
import { paletteValueOf } from '@sistemazero/member-shell/lib/palette-cookie'
import { classicShellUrlForHost } from '@sistemazero/member-shell/lib/studio-classic-shell-host'
import { GeistMono } from 'geist/font/mono'
import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import { Providers } from '@/components/providers'
import { PALETTE_COOKIE } from '@/lib/cookies'
import { lessonBodyFont, lessonDisplayFont } from '@/lib/lesson-fonts'
import './globals.generated.css'

export const metadata: Metadata = {
  title: { default: 'Sistema Zero Família', template: '%s | Sistema Zero Família' },
  description: 'Cursos, comunidade e criação de jogos para a família.',
  // Ícone oficial da área (marca de 03/12/2026). PNGs e o favicon.ico em src/app/ são gerados
  // do mesmo SVG por `bun scripts/marca/gerar-icones.ts`; não edite à mão.
  icons: {
    icon: [
      { url: '/marca/icon-familia.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

/** A cor do perfil, decidida no SERVIDOR. O proxy já deixou o espelho em dia antes do render. */
async function paletteAtual() {
  return renderedPalette(paletteValueOf((await cookies()).get(PALETTE_COOKIE)?.value))
}

/** A barra do navegador no celular acompanha a barra branca do topo do Família (Realizador; o
 *  viewport não lê variável de CSS). */
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#ffffff' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      data-sz-palette={await paletteAtual()}
      // O público deste app: os papéis dos tokens da paleta (`@sistemazero/ui/system-familia.css`).
      data-sz-system="familia"
      // O perfil pedagógico do adulto (redesenho de 12/12/2026): as regras do Realizador que moram
      // nas folhas compartilhadas (`tool-chrome.css`, `band-controls.css`) valem aqui também. Vem do
      // servidor, então a primeira pintura já é a do Realizador.
      data-band="realizador"
      className={`${GeistMono.variable} ${lessonBodyFont.variable} ${lessonDisplayFont.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-background text-foreground antialiased"
      >
        <Providers
          previewShellUrl={classicShellUrlForHost(
            process.env,
            (await headers()).get('user-agent') ?? '',
          )}
        >
          {children}
        </Providers>
      </body>
    </html>
  )
}
