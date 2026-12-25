import type { Metadata, Viewport } from 'next'
import { Baloo_2, Nunito } from 'next/font/google'
// A4: a folha que o app usa é a GERADA (`bun run lesson-theme:gen` na raiz): o `globals.css` do
// Escola nas telas da escola e o tema das aulas do Kids e do Família na página da aula
// (`sz-lesson-ui`), com seletores que nunca se cruzam. O dev e o build conferem que ela está em dia.
import './globals.generated.css'

/** As letras das telas do canvas: a Baloo 2 nos títulos e a Nunito no texto (as do Família). */
const displayFont = Baloo_2({ subsets: ['latin'], variable: '--font-baloo' })
const bodyFont = Nunito({ subsets: ['latin'], variable: '--font-nunito' })

export const metadata: Metadata = {
  title: { default: 'Sistema Zero Escola', template: '%s | Sistema Zero Escola' },
  description: 'A plataforma da escola e dos professores.',
  // Ícone oficial da área. Os PNGs e o favicon.ico em src/app/ saem do mesmo SVG por
  // `bun scripts/marca/gerar-icones.ts escola`; não edite à mão.
  icons: {
    icon: [
      { url: '/marca/icon-escola.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

/** A barra do navegador acompanha a página clara do Escola (o viewport não lê variável de CSS). */
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#eff3f9' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      // A paleta azul das telas da proposta, fixa: no Escola não há escolha de cor.
      data-sz-palette="blue"
      // O público deste app: os papéis dos tokens da paleta (`@sistemazero/ui/system-escola.css`).
      data-sz-system="escola"
      // As ferramentas de criar aparecem como as originais, as do Realizador: é a medida das peças.
      data-band="realizador"
      className={`${displayFont.variable} ${bodyFont.variable}`}
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  )
}
