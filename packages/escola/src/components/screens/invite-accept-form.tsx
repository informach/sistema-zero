'use client'

import { useState } from 'react'
import { escolaFetch, resultMessage } from '@/lib/escola-api'

type Mode = 'entrar' | 'criar'

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

/**
 * G1: entrar com a conta (ou criar uma com o e-mail do convite) e aceitar numa ida só. Depois, a
 * sessão do Escola já está aberta e a pessoa vai para a primeira tela da função.
 */
export function InviteAcceptForm({ token }: { token: string }) {
  const [mode, setMode] = useState<Mode>('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [accepted, setAccepted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!looksLikeEmail(email)) return setError('Digite o e-mail em que você recebeu o convite.')
    if (!password) return setError(mode === 'criar' ? 'Crie uma senha.' : 'Digite a sua senha.')
    if (mode === 'criar' && (!first.trim() || !last.trim()))
      return setError('Digite o seu nome e o sobrenome.')
    setLoading(true)
    setError(null)
    const result = await escolaFetch<{ accepted?: boolean; session?: boolean }>(
      '/api/convite/aceitar',
      {
        body: {
          token,
          mode,
          email: email.trim(),
          password,
          ...(mode === 'criar' ? { firstName: first.trim(), lastName: last.trim() } : {}),
        },
      },
    )
    setLoading(false)
    if (result.ok && result.body?.accepted) {
      // Navegação de documento: os cookies da sessão do Escola acabaram de mudar.
      if (result.body.session) return window.location.replace('/')
      return setAccepted(true)
    }
    setError(resultMessage(result, 'Não foi possível aceitar o convite. Tente de novo.'))
  }

  if (accepted)
    return (
      <section className="escola-card" role="status">
        <h2>Convite aceito.</h2>
        <p className="escola-sub">Agora entre no Escola com o mesmo e-mail.</p>
        <a className="escola-btn" href="/login">
          Entrar no Escola
        </a>
      </section>
    )

  return (
    <section className="escola-card" aria-labelledby="convite-entrar">
      <h2 id="convite-entrar">
        {mode === 'entrar' ? 'Entre com a sua conta' : 'Crie a sua conta'}
      </h2>
      <form className="escola-form" onSubmit={submit} noValidate>
        {mode === 'criar' ? (
          <div className="escola-g2">
            <div className="escola-field">
              <label htmlFor="convite-nome">Nome</label>
              <input
                id="convite-nome"
                className="escola-input"
                autoComplete="given-name"
                value={first}
                onChange={(e) => setFirst(e.target.value)}
              />
            </div>
            <div className="escola-field">
              <label htmlFor="convite-sobrenome">Sobrenome</label>
              <input
                id="convite-sobrenome"
                className="escola-input"
                autoComplete="family-name"
                value={last}
                onChange={(e) => setLast(e.target.value)}
              />
            </div>
          </div>
        ) : null}
        <div className="escola-field">
          <label htmlFor="convite-email">E-mail</label>
          <input
            id="convite-email"
            className="escola-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="escola-field">
          <label htmlFor="convite-senha">{mode === 'criar' ? 'Crie uma senha' : 'Senha'}</label>
          <input
            id="convite-senha"
            className="escola-input"
            type="password"
            autoComplete={mode === 'criar' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === 'entrar' ? (
            <span className="escola-hint">
              <a className="escola-link" href="/senha">
                Esqueci a senha
              </a>{' '}
              Depois de criar a senha, volte a este convite pelo link do e-mail.
            </span>
          ) : null}
        </div>
        {error ? (
          <p className="escola-alert" data-tone="error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="escola-spread">
          <button
            type="button"
            className="escola-link"
            onClick={() => {
              setMode(mode === 'entrar' ? 'criar' : 'entrar')
              setError(null)
            }}
          >
            {mode === 'entrar'
              ? 'Ainda não tenho conta com este e-mail'
              : 'Já tenho conta com este e-mail'}
          </button>
          <button type="submit" className="escola-btn" data-tone="brand" disabled={loading}>
            {loading
              ? 'Aceitando o convite...'
              : mode === 'entrar'
                ? 'Entrar e aceitar o convite'
                : 'Criar a conta e aceitar o convite'}
          </button>
        </div>
      </form>
    </section>
  )
}
