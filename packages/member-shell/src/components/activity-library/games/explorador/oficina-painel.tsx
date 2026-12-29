'use client'
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CalendarDays,
  CircleDashed,
  TriangleAlert,
  Wrench,
} from 'lucide-react'
import { Documento } from './oficina-documentos'
import { Fila } from './oficina-fila'
import { Agenda } from './oficina-projeto'
import { type Cenario, emFila, type Plano, type Quadro } from './oficina-simulador'

import { VagasPorTurno } from './quadros-da-aula'

function Grafico({ c, q, retorno }: { c: Cenario; q: Quadro; retorno: boolean }) {
  if (c.cena === 'saldo') return <VagasPorTurno saldos={q.saldos} />
  if (q.robo !== undefined) {
    const pista = c.cena === 'sensor'
    return (
      <div
        className="of-grade"
        data-pista={pista}
        role="img"
        aria-label={
          pista
            ? 'Carrinho na posição ' + q.robo + '. Caixa na posição 4.'
            : 'Carrinho na linha ' +
              (1 + Math.floor(q.robo / 3)) +
              ', coluna ' +
              ((q.robo % 3) + 1) +
              '. Obstáculo no meio da segunda linha. Bancada no canto superior direito.'
        }
      >
        {Array.from({ length: pista ? 5 : 6 }, (_, i) => (
          <span
            key={'pos' + String(i)}
            data-ativo-oficina={i === q.robo}
            data-trilha={q.caminho?.includes(i)}
          >
            {i === q.robo ? (
              <Bot />
            ) : i === 4 ? (
              <TriangleAlert />
            ) : !pista && i === 2 ? (
              <Wrench />
            ) : q.caminho?.includes(i) ? (
              q.caminho[0] === i ? (
                'Base'
              ) : (
                q.caminho.indexOf(i)
              )
            ) : (
              <CircleDashed />
            )}
          </span>
        ))}
      </div>
    )
  }
  if (q.barras) {
    const escala =
      (
        {
          ocupacao: 7,
          pico: 6,

          custo: 64,
          parada: 6,
          turno: 52,
          agenda: 7,
          acordo: 5,
        } as Record<string, number>
      )[c.cena] ?? 10
    return (
      <div className="of-grafico">
        {q.itens.map((x, i) => (
          <div key={String(i) + x.split('•')[0]} data-ativo-oficina={q.foco === i}>
            <span>{x}</span>
            <div>
              <i style={{ width: ((q.barras?.[i] ?? 0) * 100) / escala + '%' }} />
            </div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="ea-dados">
      {q.itens.map((x, i) => (
        <div key={String(i) + x} data-agora={q.foco === i}>
          <small>0{i + 1}</small>
          <b>{x}</b>
          {emFila(c) && i < 3 && (
            <ArrowRight style={{ transform: retorno ? 'rotate(180deg)' : undefined }} />
          )}
        </div>
      ))}
    </div>
  )
}
type Props = {
  c: Cenario
  p: Plano
  q: Quadro
  passo: number
  contador: number
  total: number
  demo: boolean
  fim: boolean
  erro: boolean
}
export function PainelOficina({ c, p, q, passo, contador, total, demo, fim, erro }: Props) {
  const projeto = fim && c.cena === 'agenda'
  return (
    <div className="ea-painel" data-cena={c.cena}>
      <div className="ea-led">
        {fim ? <BadgeCheck /> : <CalendarDays />}
        {demo
          ? 'Demonstração'
          : projeto
            ? 'Agenda editável'
            : fim
              ? 'Teste concluído'
              : erro
                ? 'Revise seu teste'
                : contador
                  ? 'Em execução'
                  : 'Oficina do Bairro'}
        {!!contador && !projeto && (
          <span>
            {contador} / {total}
          </span>
        )}
      </div>
      {projeto ? (
        <Agenda inicio={p[0]! + 4} />
      ) : (
        <>
          {q.intervalos ? (
            <Fila intervalos={q.intervalos} explorar={fim} />
          ) : ['arquivo', 'versao', 'minimo', 'apoio', 'ia', 'boletim'].includes(c.cena) ? (
            <Documento c={c} q={q} p={p} passo={passo} />
          ) : (
            <Grafico q={q} c={c} retorno={c.cena === 'rede' && passo > 4} />
          )}
          {q.comparacao && (
            <div className="of-pares" role="group" aria-label="Resultados preservados">
              {q.comparacao.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          )}
          {q.codigo && q.codigo.length > 0 && (
            <code className="of-codigo">
              {q.codigo.map((op, i) => (
                <span key={String(i) + op}>
                  {i > 0 ? ' → ' : ''}
                  {q.foco === i ? <mark>{op}</mark> : op}
                </span>
              ))}
            </code>
          )}
          <div
            className="ea-leitura"
            role="status"
            tabIndex={-1}
            aria-atomic="true"
            data-erro={erro}
          >
            <strong>
              {fim && q.intervalos ? 'Evento original • ' : ''}
              {q.texto}
            </strong>
            {q.nota && <small>{q.nota}</small>}
          </div>
        </>
      )}
    </div>
  )
}
