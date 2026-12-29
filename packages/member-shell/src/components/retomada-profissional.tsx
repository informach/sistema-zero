import type { LearningAnswers } from '@sistemazero/core/learning'
import { BadgeCheck, ChevronDown, FileText, Lightbulb } from 'lucide-react'
import { useState } from 'react'
import { treinoRealizador } from './pratica-realizador'
import { ZappyOuvirButton } from './zappy-ouvir-button'

const botao =
  'rounded-xl border border-primary/30 bg-card px-3 py-2 text-left font-semibold transition-colors hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 aria-pressed:bg-primary/15'
const objetivos = ['Trabalho', 'Reforçar a base', 'Preparar para a prova']
type Props = {
  id: string
  tema?: string | null
  answers?: LearningAnswers
  onAnswers?: (a: LearningAnswers) => void
  busy?: boolean
}
function EnsaioDeArquivos() {
  const [passo, mudar] = useState(0)
  const [erro, dizer] = useState('')
  const passos = [
    'Selecionar escala',
    'Copiar',
    'Abrir Este PC',
    'Colar',
    'Desligar rede',
    'Abrir cópia',
  ]
  return (
    <div className="space-y-2 rounded-xl bg-primary/5 p-3">
      <strong>Ensaio de arquivos · sem nota</strong>
      <p>
        {passo < 3
          ? 'Nuvem · Escala.txt'
          : passo < 4
            ? 'Este PC · pasta vazia'
            : 'Este PC · Escala.txt'}{' '}
        · {passo >= 5 ? 'sem rede' : 'online'}
      </p>
      <div className="flex flex-wrap gap-2">
        {passos.map((s, i) => (
          <button
            type="button"
            className={botao}
            key={s}
            disabled={i < passo}
            onClick={() => {
              if (i !== passo) {
                dizer(`Antes disso, tente a opção “${passos[passo]}”.`)
                return
              }
              mudar(i + 1)
              dizer('')
            }}
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          className={botao}
          onClick={() => {
            mudar(0)
            dizer('')
          }}
        >
          Recomeçar ensaio
        </button>
      </div>
      <p role="status">
        {erro ||
          [
            'Comece pelo arquivo da equipe.',
            'Arquivo selecionado. Preserve o original.',
            'Arquivo copiado. Escolha a pasta local.',
            'Destino aberto. Coloque a cópia aqui.',
            'Cópia criada. Teste sem internet.',
            'Confira o arquivo.',
            'Sábado às 9h · a via local abriu mesmo sem rede.',
          ][passo]}
      </p>
    </div>
  )
}
function OficinaDePreco() {
  const [preco, vender] = useState(80)
  const [frete, enviar] = useState(10)
  return (
    <fieldset className="space-y-2 rounded-xl bg-primary/5 p-3">
      <legend className="font-semibold">Encomenda · custo de produção R$ 50</legend>
      <label className="grid">
        Frete hoje · R$ {frete}
        <input
          type="range"
          min={0}
          max={40}
          value={frete}
          onChange={(e) => enviar(+e.target.value)}
        />
      </label>
      <label className="grid">
        Preço recebido amanhã · R$ {preco}
        <input
          type="range"
          min={40}
          max={120}
          value={preco}
          onChange={(e) => vender(+e.target.value)}
        />
      </label>
      <output>
        Caixa necessário hoje · R$ {50 + frete}. Resultado após receber · R$ {preco - 50 - frete}.
      </output>
    </fieldset>
  )
}
export function RetomadaRealizador({ id, tema, answers, onAnswers, busy }: Props) {
  const [local, salvar] = useState<LearningAnswers>({})
  const dados = answers ?? local
  const ler = (k: string) => String(dados[`diario_treino_${k}`] ?? '')
  const gravar = (alteracoes: Record<string, string>) => {
    const atualizar = onAnswers ?? salvar
    atualizar({
      ...dados,
      ...Object.fromEntries(Object.entries(alteracoes).map(([k, v]) => [`diario_treino_${k}`, v])),
    })
  }
  const rodada = Number(ler('rodada')) || 0
  const base = ler('base')
  const pratica =
    ler('objetivo') === objetivos[1] && ['3-54', '3-55', '3-56'].includes(base) ? base : id
  const caso = treinoRealizador(pratica, rodada, tema)
  const [curso, aula] = id.split('-')
  const objetivo = ler('objetivo')
  const pista = ler('apoio') === 'sim'
  const ultima = ler('ultima')
  const feita = ler('feita') === 'sim'
  if (!caso) return null
  return (
    <details className="group rounded-2xl border border-primary/30 bg-card text-card-foreground">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3 font-bold">
        {feita ? (
          <BadgeCheck aria-hidden className="size-5" />
        ) : (
          <FileText aria-hidden className="size-5" />
        )}
        {onAnswers ? 'Treino sem nota' : `Rever na aula ${aula} · prática sem nota`}
        {ultima ? (feita ? ' · resolvido' : ' · continuar') : ''}
        <ChevronDown aria-hidden className="ml-auto size-5 group-open:rotate-180" />
      </summary>
      <fieldset disabled={busy} className="min-w-0 space-y-3 px-4 pb-4">
        {tema && <p>Retome “{tema}” na explicação da questão e compare com o caso abaixo.</p>}
        {onAnswers && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Meu objetivo">
            {objetivos.map((s) => (
              <button
                className={botao}
                key={s}
                type="button"
                aria-pressed={objetivo === s}
                onClick={() =>
                  gravar({
                    objetivo: s,
                    ...(base ? { base: '', feita: '', apoio: '', escolha: '', ultima: '' } : {}),
                  })
                }
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {objetivo === objetivos[0] && (
          <p>
            Antes de confirmar, pense em como explicaria essa decisão a quem vai usar o resultado.
          </p>
        )}
        {objetivo === objetivos[1] && (
          <p>
            Separe o que já sabe da informação que falta.{' '}
            {curso === '3' ? 'As aulas 54, 55 e 56 retomam trocas, produtos e divisão.' : ''}
          </p>
        )}
        {objetivo === objetivos[1] && curso === '3' && (
          <div role="group" aria-label="Revisar uma operação" className="flex flex-wrap gap-2">
            {['Caso da aula', 'Trocas', 'Produtos', 'Divisão e resto'].map((titulo, i) => {
              const item = i ? `3-${53 + i}` : ''
              return (
                <button
                  key={titulo}
                  type="button"
                  className={botao}
                  aria-pressed={base === item}
                  onClick={() =>
                    gravar({ base: item, feita: '', apoio: '', escolha: '', ultima: '' })
                  }
                >
                  {titulo}
                </button>
              )
            })}
          </div>
        )}
        {objetivo === objetivos[2] && (
          <p>
            Faça uma estimativa antes de ler as opções. Depois confira o resultado por outro
            caminho.
          </p>
        )}
        {id === '1-1' && <EnsaioDeArquivos />}
        {id === '2-3' && objetivo === objetivos[0] && <OficinaDePreco />}
        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">{caso.pergunta}</p>
          <ZappyOuvirButton textos={[caso.pergunta, ...caso.opcoes]} compacto />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {caso.opcoes.map((o, i) => (
            <button
              className={botao}
              key={o}
              type="button"
              aria-pressed={o === ler('escolha')}
              disabled={feita}
              onClick={() => {
                const ok = i === caso.certa
                const modo = pista ? 'com apoio' : rodada ? 'após revisão' : 'sem apoio'
                gravar({
                  ultima: `${o} · ${ok ? 'acerto ' : 'rever '}${modo}`,
                  escolha: o!,
                  feita: ok ? 'sim' : '',
                  apoio: !ok || pista ? 'sim' : '',
                  historico: [
                    ler('historico'),
                    `${rodada + 1}. ${o} · ${ok ? 'acerto ' : 'rever '}${modo}`,
                  ]
                    .filter(Boolean)
                    .slice(-3)
                    .join('\n')
                    .split('\n')
                    .slice(-3)
                    .join('\n'),
                })
              }}
            >
              {o}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="space-y-2">
          {ultima && <p>Última escolha · {ultima}</p>}
          {(pista || feita) && <p className="rounded-xl bg-primary/10 p-3">{caso.pista}</p>}
          <p>
            {feita
              ? pista
                ? 'Confira agora em outro caso sem apoio.'
                : 'Você pode seguir para a prática da aula.'
              : pista
                ? 'Use a pista para rever a sua escolha ou tente um caso novo.'
                : 'Escolha uma resposta. A prática da aula continua disponível.'}
          </p>
        </div>
        {!feita && !pista ? (
          <button
            type="button"
            className={botao}
            onClick={() => gravar({ apoio: 'sim', pista: `Usei a pista do treino. ${caso.pista}` })}
          >
            <Lightbulb aria-hidden className="mr-2 inline size-4" />
            Ver pista
          </button>
        ) : (
          <button
            type="button"
            className={botao}
            onClick={() =>
              gravar({ rodada: String(rodada + 1), feita: '', apoio: '', escolha: '', ultima: '' })
            }
          >
            Tentar outro caso sem pista
          </button>
        )}
        {ler('historico') && (
          <details>
            <summary className="cursor-pointer font-semibold">Últimas tentativas</summary>
            <p className="whitespace-pre-line">{ler('historico')}</p>
          </details>
        )}
      </fieldset>
    </details>
  )
}
