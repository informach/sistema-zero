'use client'
import type { LearningAnswers } from '@sistemazero/core/learning'
import { BookOpen, Download } from 'lucide-react'
import { useState } from 'react'
import { ZappyOuvirButton } from './zappy-ouvir-button'

const campos = [
  ['ideia', 'Minha primeira ideia', 'Que resultado você espera?'],
  ['teste', 'Meu teste', 'O que você mudou e o que aconteceu?'],
  ['revisao', 'Minha conclusão', 'Que evidência sustenta sua decisão? O que faria diferente?'],
  ['proximo', 'Próxima tentativa', 'Que outro caso poderia contrariar sua conclusão?'],
  ['apoio', 'Apoios e autoria', 'O que você criou, consultou ou reutilizou?'],
] as const
export function CadernoDeDecisoes({
  etapa,
  painel,
  desafio,
  apoio,
  answers,
  onAnswers,
  busy,
}: {
  etapa: 'aprofundar' | 'rever' | 'prever'
  painel:
    | {
        texto: string
        testes: {
          entrada: number
          acao: string
          codigo: string | undefined
          primeira: string | undefined
        }[]
      }
    | undefined
  desafio: string
  apoio: string
  answers: LearningAnswers
  onAnswers: (v: LearningAnswers) => void
  busy: boolean
}) {
  const [pista, ajudar] = useState(false)
  const valor = (chave: string) => {
    const v = answers[`diario_${chave}`]
    return typeof v === 'string' ? v : ''
  }
  const tecnico = valor('publico') === 'tecnico'
  const tituloPainel = tecnico
    ? 'Pulso Verde · testes da equipe'
    : 'Pulso Verde · conselho da escola'
  const linhas = painel?.testes.map(({ entrada, acao, codigo, primeira }) =>
    tecnico
      ? `${entrada}% · primeira saída ${primeira ?? 'nenhuma'} · atual ${codigo ?? 'nenhuma'} · ${acao}`
      : `${entrada}% → ${acao}`,
  )
  const fonte = 'Fonte · leituras simuladas da horta e saídas do meu fluxograma.'
  const salvar = (somentePainel: boolean) => {
    const texto = (
      somentePainel && painel && linhas
        ? [tituloPainel, painel.texto, linhas.join('\n'), fonte]
        : [
            desafio,
            valor('treino_objetivo'),
            valor('treino_historico'),
            valor('treino_pista'),
            valor('pista'),
            ...campos.map(([chave, titulo]) => `${titulo}\n${valor(chave)}`),
          ]
    ).join('\n\n')
    const link = document.createElement('a')
    const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }))
    link.href = url
    link.download = somentePainel
      ? `${tituloPainel}.txt`
      : 'Minhas decisões - ' +
        desafio
          .replace(/[^\p{L}\d ]/gu, '')
          .slice(0, 36)
          .trim() +
        '.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  }
  return (
    <>
      {painel && linhas && (
        <article className="space-y-3 rounded-2xl border border-primary/30 bg-card p-4 text-card-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-lg">{tituloPainel}</h3>
            <button
              type="button"
              disabled={busy}
              className="rounded-xl border border-primary/40 px-3 py-2 font-semibold"
              onClick={() =>
                onAnswers({ ...answers, diario_publico: tecnico ? 'conselho' : 'tecnico' })
              }
            >
              {tecnico ? 'Ver como conselho' : 'Ver testes da equipe'}
            </button>
          </div>
          <p className="break-words">{painel.texto}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {linhas.map((linha) => (
              <li key={linha} className="rounded-xl bg-primary/5 p-2">
                {linha}
              </li>
            ))}
          </ul>
          <small>{fonte}</small>
          <p>
            Alguém que não viu seu programa consegue distinguir um sensor com falha de um canteiro
            seco? Revise a recomendação no laboratório antes de entregar.
          </p>
          <button
            type="button"
            onClick={() => salvar(true)}
            className="rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground"
          >
            Baixar painel privado
          </button>
        </article>
      )}
      <details className="rounded-2xl border border-primary/20 bg-primary/5 p-3">
        <summary className="cursor-pointer font-bold">
          <BookOpen aria-hidden className="mr-2 inline size-5" />
          Caderno de decisões ·{' '}
          {etapa === 'prever'
            ? 'Antecipe ou peça uma pista'
            : etapa === 'rever'
              ? 'Reveja sua tentativa'
              : 'Teste sua ideia em outro caso'}
          {etapa !== 'rever' && <span className="mt-1 block text-sm font-normal">{desafio}</span>}
        </summary>
        <div className="mt-3 space-y-3">
          {etapa !== 'rever' && (
            <div className="flex flex-wrap items-center gap-2">
              {[false, true].map((p) => (
                <button
                  key={String(p)}
                  type="button"
                  aria-pressed={pista === p}
                  disabled={busy}
                  onClick={() => {
                    ajudar(p)
                    if (p && !valor('pista'))
                      onAnswers({ ...answers, diario_pista: 'Consultei a pista da atividade.' })
                  }}
                  className="rounded-xl border border-primary/30 px-3 py-2 font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {p ? 'Começar com uma pista' : 'Investigar por conta própria'}
                </button>
              ))}
            </div>
          )}
          <p className="font-semibold">
            {etapa === 'rever'
              ? desafio
              : etapa === 'aprofundar'
                ? 'Você já testou o primeiro caso. Que parte do seu método continua valendo?'
                : 'Se já conhece o caminho, tente o desafio antes do exemplo.'}
            <ZappyOuvirButton textos={[desafio]} compacto />
          </p>
          {(pista || etapa === 'rever') && (
            <p role="status">
              {etapa === 'rever'
                ? 'Compare o que você esperava com o resultado.'
                : 'Comece pela atividade desta etapa.'}{' '}
              {apoio} Depois, mude um dado e compare.
            </p>
          )}
          <small>
            Registro opcional. Use dados fictícios e compare sua primeira ideia com o que aconteceu.
            Vale explicar de outro jeito. Confira se há uma hipótese, um teste e uma conclusão.
          </small>
          <div className="grid gap-3 sm:grid-cols-2">
            {campos.map(([chave, titulo, pergunta]) => (
              <label key={chave} className="grid gap-1 font-semibold">
                {titulo}
                <textarea
                  className="min-h-24 w-full rounded-xl border border-primary/20 bg-background p-3 font-normal"
                  maxLength={350}
                  disabled={busy}
                  placeholder={pergunta}
                  value={valor(chave)}
                  onChange={(e) => onAnswers({ ...answers, [`diario_${chave}`]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground disabled:opacity-50"
            onClick={() => salvar(false)}
            disabled={!campos.some(([chave]) => valor(chave).trim())}
          >
            <Download className="size-4" aria-hidden />
            Baixar meu registro
          </button>
        </div>
      </details>
    </>
  )
}
