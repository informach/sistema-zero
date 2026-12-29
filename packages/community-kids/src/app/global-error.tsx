'use client'

import { reportClientError } from '@/lib/report-error'

/**
 * Error boundary RAIZ: pega um throw no PRÓPRIO root layout (onde `(app)/error.tsx`
 * não alcança). Substitui o layout, então traz o seu `<html>`/`<body>` e NÃO recebe
 * o globals.css/fontes do app — daí os estilos inline (cores da marca, tom kids).
 * Último recurso para não cair na tela branca crua do Next numa plataforma infantil.
 *
 * ⚠️ Sem `useEffect`: Next.js pré-renderiza `/_global-error` estaticamente em um
 * contexto sem dispatcher React (sem `useContext`), o que derruba o build. Como
 * `reportClientError` já tem a guarda `typeof window === 'undefined'`, chamá-la
 * direto é seguro: no-op no servidor, beacon no cliente.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  // Espelha p/ o Sentry pelo beacon (keepalive sobrevive ao reset/navegação).
  console.error(error)
  reportClientError(error)

  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '1.5rem',
          textAlign: 'center',
          // O tema Padrão do Pen (sem tokens aqui): o chão, a tinta e a tinta suave.
          background: '#E9EEF6',
          color: '#0F1A33',
          fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        }}
      >
        <div>
          {/* O Zappy pensando, no lugar do emoji (estados da Faísca, 16/12/2026): a frase curta e um
              botão grande servem a todas as faixas, e aqui não se sabe a faixa. */}
          <img
            src="/zappy/thinking.webp"
            alt=""
            width={144}
            height={144}
            style={{ width: 144, height: 144 }}
          />
          <h1 style={{ fontSize: '2.25rem', margin: '0.75rem 0 0.5rem' }}>Esta tela não abriu</h1>
          <p
            style={{ color: '#46536E', fontSize: '1.25rem', fontWeight: 700, margin: '0 0 1.5rem' }}
          >
            Vamos tentar de novo?
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              // A cor de ação do Pen com o degrau do 3D embaixo (espelhos de --pen-acao e
              // --pen-acao-degrau; sem tokens aqui).
              background: '#1B5CF3',
              color: '#ffffff',
              border: 0,
              borderRadius: '1.375rem',
              boxShadow: '0 6px 0 #1343B8',
              minHeight: '4.25rem',
              padding: '0.75rem 2.25rem',
              fontWeight: 900,
              fontSize: '1.4rem',
              cursor: 'pointer',
            }}
          >
            Tentar de novo
          </button>
        </div>
      </body>
    </html>
  )
}
