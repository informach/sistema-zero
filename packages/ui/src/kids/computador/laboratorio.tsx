'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useSetasDaGrade } from './folhas'

/** A malha de medir: tocar num quadrado leva o canto do canteiro até ele. */
export function MalhaDoPc({
  rotulo,
  colunas,
  linhas,
  largura,
  altura,
  ilustracao,
  onMarcar,
}: {
  rotulo: string
  colunas: number
  linhas: number
  largura: number
  altura: number
  ilustracao?: 'banco' | 'volta'
  /** A coluna e a linha do canto, contadas do zero. */
  onMarcar: (coluna: number, linha: number) => void
}) {
  const casa = useSetasDaGrade(colunas, colunas * linhas)
  return (
    <div
      className="kz-malha-do-pc"
      style={
        {
          '--kz-colunas': colunas,
          '--kz-linhas': linhas,
          '--kz-largura': largura,
          '--kz-altura': altura,
        } as CSSProperties
      }
    >
      <b aria-hidden data-medida="largura">
        {largura}
      </b>
      <b aria-hidden data-medida="altura">
        {altura}
      </b>
      <div role="group" aria-label={`${rotulo}. Toque para levar o canto até um quadrado.`}>
        {Array.from({ length: colunas * linhas }, (_, i) => {
          const coluna = i % colunas
          const linha = Math.floor(i / colunas)
          const dentro = coluna < largura && linha < altura
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o quadrado.
              key={i}
              type="button"
              {...casa(i)}
              data-dentro={dentro || undefined}
              aria-label={`${coluna + 1} de largura e ${linha + 1} de altura`}
              aria-pressed={coluna === largura - 1 && linha === altura - 1}
              onClick={() => onMarcar(coluna, linha)}
            />
          )
        })}
        <i aria-hidden />
        {ilustracao === 'banco' && largura >= 2 && (
          <svg className="kz-banco-do-jardim" viewBox="0 0 80 40" aria-hidden="true">
            <path
              d="M10 10v26m60-26v26M15 26l-3 10m53-10 3 10"
              stroke="var(--sz-ink)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <g stroke="#823e1f" strokeWidth="2">
              <rect x="4" y="3" width="72" height="12" rx="3" fill="#ffbc65" />
              <path d="M7 19h66l4 8H3Z" fill="#ffc77f" strokeLinejoin="round" />
              <path d="M4 28h72" strokeWidth="4" />
            </g>
            <path d="M40 2v35" stroke="var(--sz-ink)" strokeDasharray="3 3" opacity=".55" />
          </svg>
        )}
        {ilustracao === 'volta' && (
          <span className="kz-volta-do-jardim" aria-hidden="true">
            <svg viewBox="0 0 40 32" fill="var(--sz-ink)">
              <g fill="none" stroke="var(--sz-ink)" strokeWidth="2.2" strokeLinecap="round">
                <path d="M16 14 10 6H5m13 8V4m3 10 5-8M16 18l-6 8H5m13-8v10m3-10 5 8M30 13l5-9h3m-8 15 5 9h3" />
              </g>
              <ellipse cx="9" cy="16" rx="8" ry="6" />
              <circle cx="19" cy="16" r="5" />
              <circle cx="29" cy="16" r="7" />
              <circle cx="31" cy="14" r="2" fill="white" />
            </svg>
          </span>
        )}
      </div>
    </div>
  )
}

/** O termômetro: a altura da cor é a temperatura. Dos quentes em vermelho, dos frios em azul. */
export function TermometroDoPc({
  valor,
  min,
  max,
  rotulo,
}: {
  valor: number
  min: number
  max: number
  rotulo?: string
}) {
  const parte = Math.min(1, Math.max(0, (valor - min) / (max - min)))
  const alto = 8 + parte * 164
  const cor = parte > 0.55 ? 'var(--kz-vermelho)' : 'var(--kz-azul)'
  return (
    <svg
      className="kz-termometro-do-pc"
      viewBox="0 0 110 260"
      {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}
    >
      <rect x="36" y="8" width="38" height="186" rx="19" fill="#e9eef6" />
      <rect x="44" y={194 - alto} width="22" height={alto + 14} rx="8" fill={cor} />
      <circle cx="55" cy="216" r="32" fill="#e9eef6" />
      <circle cx="55" cy="216" r="24" fill={cor} />
      <path d="M78 50h12M78 84h12M78 118h12M78 152h12" stroke="#8ea0be" strokeWidth="4" />
    </svg>
  )
}

/** Uma cédula de treino, com a cor de cada valor. */
export const NotaDoPc = ({ valor }: { valor: number }) => (
  <span
    className="kz-nota-do-pc"
    data-valor={valor}
    role="img"
    aria-label={`Nota de ${valor} reais`}
  >
    {valor} reais
  </span>
)

/** Uma tabela para ler: os testes feitos, o preço dos materiais. */
export function TabelaDoPc({
  rotulo,
  colunas,
  linhas,
}: {
  rotulo: string
  colunas: readonly string[]
  linhas: readonly { id: string; celulas: readonly ReactNode[]; destaque?: boolean }[]
}) {
  return (
    <div className="kz-tabela-do-pc">
      <table aria-label={rotulo}>
        <thead>
          <tr>
            {colunas.map((nome) => (
              <th key={nome} scope="col">
                {nome}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id} data-destaque={l.destaque || undefined}>
              {l.celulas.map((x, i) =>
                i ? (
                  <td key={colunas[i]}>{x}</td>
                ) : (
                  <th key={colunas[i]} scope="row">
                    {x}
                  </th>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
