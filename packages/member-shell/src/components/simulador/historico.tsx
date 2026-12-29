import {
  type Command,
  casos,
  eixos,
  lerRede,
  percorrer,
  rotulosFluxo,
  segundaSeta,
  testar,
  usaNumero,
} from '@sistemazero/core/activity-games/simulador'
import { Comando } from '@sistemazero/ui/kids/computador'
import { BookmarkPlus, History, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Tela } from './comum'
import { observar } from './observacoes'

export function Registro({ tela, dados }: { tela: Tela; dados: unknown }) {
  const raw = JSON.stringify(dados)
  const v = tela.s.values
  if (!tela.c.lab) return null
  const salvo = v.laboratorio === raw
  return (
    <>
      <Comando
        icone={BookmarkPlus}
        destaque
        disabled={salvo}
        onClick={() => tela.act('investigar', raw, 'Versão registrada.')}
      >
        {salvo ? 'Versão registrada' : 'Registrar versão'}
      </Comando>
      <small role="status">
        {salvo
          ? v.comparou
            ? 'Compare as versões abaixo.'
            : (tela.historico?.filter(([op]) => op === 'investigar').length ?? 0) > 1
              ? `Esses dois testes ainda não demonstram o pedido. ${tela.c.help}`
              : tela.c.goal
          : 'Confira a prévia antes de registrar.'}
      </small>
    </>
  )
}
type RegistroVersao = { acao: Command; resumo: string; detalhes: string }
function registros(c: Tela['c'], acoes: readonly Command[]) {
  const lista: RegistroVersao[] = []
  let rede = c.flow?.inicial
  for (const acao of acoes) {
    const [op, d] = acao
    if (op === 'investigar' && c.lab) {
      const dados = JSON.parse(d)
      lista.push({
        acao,
        resumo: testar(c.lab, d) ?? '',
        detalhes: Array.isArray(dados[0])
          ? dados[0]
              .map((p: unknown, i: number) =>
                Array.isArray(p) ? `${'ABC'[i]} (${p.join(' | ')})` : String(p),
              )
              .join(' · ')
          : (casos[c.lab as keyof typeof casos]
              ?.map(([nome], i) => `${nome} ${dados[i]}`)
              .join(' · ') ?? ''),
      })
    }
    if (op === 'ensaiar' && typeof c.workshop === 'string') {
      const vetor = d.split('|')[0]!.split(',').map(Number)
      lista.push({
        acao,
        resumo: observar(c.workshop, vetor),
        detalhes: eixos(c.workshop)
          .map(([nome, op], i) => `${nome} ${op[vetor[i]!]}`)
          .join(' · '),
      })
    }
    if (op === 'fluxo') rede = lerRede(d) ?? undefined
    if (op === 'rodar' && rede && c.flow) {
      const entrada = c.flow.entradas[+d]!
      const r = percorrer(rede, entrada, c.flow.listas?.[+d])
      lista.push({
        acao: ['fluxo', JSON.stringify(rede)],
        resumo:
          'Entrada ' +
          (c.flow.listas?.[+d]?.join(', ') ?? entrada) +
          ' → ' +
          (r.erro ?? (c.flow.listas || r.saida?.length ? `[${r.saida?.join(', ')}]` : r.valor)) +
          ' · ' +
          r.passos.length +
          ' passos',
        detalhes: rede
          .map(
            ([x, n, y, z], i) =>
              `${i + 1}. ${rotulosFluxo[x]}${usaNumero(x) ? ` ${n}` : ''} → ${y || 'Fim'}${segundaSeta(x) ? ` / ${z || 'Fim'}` : ''}`,
          )
          .join(' · '),
      })
    }
  }
  return lista
}
export function Historico({ tela }: { tela: Tela }) {
  const lista = useMemo(() => registros(tela.c, tela.historico ?? []), [tela.c, tela.historico])
  const [a, esq] = useState(-1),
    [b, dir] = useState(-1),
    [motivo, mudar] = useState('')
  const fim = lista.length - 1
  if (fim < 0) return null
  const idx = (i: number, def: number) => (i < 0 || i > fim ? def : i)
  const x = idx(a, Math.max(0, fim - 1)),
    y = idx(b, fim)
  const primeiro = lista[x]!.resumo
  const segundo = lista[y]!.resumo
  const opcoes = [
    'Comparei os dados de cada versão. A diferença aparece nestes resultados.',
    'Mantive a regra e mudei a entrada.',
    'Mudei a regra depois de conferir o resultado.',
    'A segunda versão atende à nova restrição.',
    'Os testes ainda não bastam para generalizar.',
  ]
  const v = tela.s.values
  return (
    <details className="kz-historico" open={!!tela.c.lab && fim > 0}>
      <summary>Minhas versões · {fim + 1}</summary>
      <div className="kz-oficina">
        {(fim ? [x, y] : [x]).map((i, j) => {
          const item = lista[i]!
          return (
            <fieldset key={j ? 'depois' : 'antes'} disabled={tela.bloqueada}>
              <legend>{j ? 'Comparar com' : 'Minha tentativa'}</legend>
              <select
                aria-label={j ? 'Segunda versão' : 'Primeira versão'}
                value={i}
                onChange={(e) => (j ? dir : esq)(+e.target.value)}
              >
                {lista.map((_, k) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade fixa desta etapa na série.
                  <option key={k} value={k}>
                    Versão {k + 1}
                  </option>
                ))}
              </select>
              <strong>{item.resumo}</strong>
              <small>{item.detalhes}</small>
              <Comando
                icone={History}
                disabled={v.laboratorio === item.acao[1]}
                onClick={() => {
                  if (tela.act(...item.acao)) {
                    esq(-1)
                    dir(-1)
                  }
                }}
              >
                {`Recuperar versão ${i + 1}`}
              </Comando>
            </fieldset>
          )
        })}
      </div>
      {fim > 0 && (
        <fieldset disabled={tela.bloqueada}>
          <legend>O que você revisou?</legend>
          {x === y ? (
            <p>Escolha duas versões diferentes.</p>
          ) : (
            <p>
              <b>Minha evidência</b> · {primeiro} → {segundo}
            </p>
          )}
          <label>
            Escolha uma explicação ou escreva a sua.
            <select
              value={opcoes.includes(motivo) ? motivo : ''}
              onChange={(e) => mudar(e.target.value)}
            >
              <option value="">Quero explicar com minhas palavras</option>
              {opcoes.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <textarea
            maxLength={220}
            aria-label="Minha justificativa"
            placeholder="Qual dado fez você mudar de ideia?"
            value={motivo}
            onChange={(e) => mudar(e.target.value)}
          />
          <Comando
            icone={Save}
            disabled={x === y || motivo.trim().length < 8}
            onClick={() =>
              tela.act(
                'revisarLab',
                `V${x + 1} → V${y + 1} · ${motivo.trim()} · ${primeiro.slice(0, 80)} → ${segundo.slice(0, 80)}`,
                'Revisão salva.',
              )
            }
          >
            Salvar explicação
          </Comando>
        </fieldset>
      )}
      {v.revisaoLab && <p role="status">{v.revisaoLab}</p>}
    </details>
  )
}
