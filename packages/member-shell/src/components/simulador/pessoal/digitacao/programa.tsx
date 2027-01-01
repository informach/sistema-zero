'use client'

import { treinos } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  cabeNoTecladoDaFaixa,
  lerHistoricoDaDigitacao,
  Programa,
} from '@sistemazero/ui/kids/computador'
import { ArrowRight, BookOpen, Keyboard, Play, RotateCcw, Star, TrendingUp } from 'lucide-react'
import { Activity, type ComponentProps, useEffect, useId, useMemo, useRef, useState } from 'react'
import { tocarNotas } from '../../../../lib/scene-sons'
import { Abas, Balao, Botao, Cartao, Estrelas, Ladrilho, Progresso } from '../../../kids'
import { Treinar } from '../treinar'
import { EvolucaoPessoal } from './evolucao'
import {
  concluir,
  hoje,
  ler,
  type Medida,
  proximaVisita,
  salvar,
  teclasParaRever,
  vazio,
} from './historico'
import { licao, minutos, semanas, totalDeVisitas, visitasPorSemana } from './licoes'
import { abrirFaixa } from './percurso'
import { blocosDeReferencia, resumirReferencia, toquesPorMinuto } from './ritmo'
import { RodadaPessoal } from './rodada-pessoal'
import { usePercurso } from './use-percurso'

const abas = [
  { id: 'treino', nome: 'Treino', icone: Keyboard },
  { id: 'missoes', nome: 'Missões', icone: Star },
  { id: 'evolucao', nome: 'Evolução', icone: TrendingUp },
  { id: 'livre', nome: 'Livre', icone: Keyboard },
] as const
type Aba = (typeof abas)[number]['id']

const som = (f: number) => tocarNotas([{ f, em: 0, dura: 0.1, vol: 0.035, tipo: 'sine' }])
type Rodada =
  | { id: string; tipo: 'licao'; visita: number; etapa: 0 | 1 | 2; revisao: string[] }
  | { id: string; tipo: 'classica'; missao: number; etapa: number }
  | { id: string; tipo: 'revisao'; revisao: string[] }
  | { id: string; tipo: 'referencia'; modo: 'abnt2' | 'tela'; forma: 0 | 1; etapa: number }

function blocosDeRevisao(faixa: AgeBand, teclas: string[]) {
  const disponiveis = teclas.filter((tecla) => cabeNoTecladoDaFaixa(faixa, tecla))
  if (!disponiveis.length) return []
  if (faixa !== 'faisca') return [disponiveis.map((t) => t.repeat(2)).join(' ')]

  // A Faísca troca de teclado entre vogais e números, sem barra de espaço.
  const vogais = disponiveis.filter((t) => /^[aeiou]$/.test(t))
  const numeros = disponiveis.filter((t) => /^[123]$/.test(t))
  return [vogais, numeros]
    .filter((grupo) => grupo.length)
    .map((grupo) => grupo.map((t) => t.repeat(2)).join(''))
}

export function DigitacaoPessoal({
  ativo,
  faixa,
  n,
  perfil,
  chave,
  janela,
}: {
  ativo: boolean
  faixa: AgeBand
  n: number
  perfil: string
  chave: string
  janela: Omit<ComponentProps<typeof Programa>, 'children'>
}) {
  const chaveDoTreino = `${chave}:digitacao:2`
  const [local, atualizar] = useState(vazio)
  const {
    percurso,
    registrar: registrarPercurso,
    situacao,
    invalida,
  } = usePercurso(perfil, faixa, chaveDoTreino)
  const historico = useMemo(() => abrirFaixa(percurso, faixa, local), [percurso, faixa, local])
  const partesDaReferencia = useRef<Medida[]>([])
  const [resultadoDaReferencia, mostrarResultadoDaReferencia] = useState<string | null>(null)
  const [classicasAntigas, antigas] = useState<string[]>([])
  const [carregado, pronto] = useState(false)
  const [aba, abrir] = useState<Aba>('treino')
  const [emPratica, praticar] = useState(false)
  const [rodada, definirRodada] = useState<Rodada | null>(null)
  const [voltarPara, retorno] = useState<Aba>('treino')
  const [mostrarClassicas, alternarClassicas] = useState(false)
  const [semanaAberta, expandir] = useState<number | null>(null)
  const [dia, marcarDia] = useState(hoje)
  const [guardado, confirmar] = useState(true)
  const id = useId()
  const antigasDaFaixa = treinos[faixa]
  const paraRever = useMemo(() => teclasParaRever(historico), [historico])
  const feitas = Object.keys(historico.visitas).length
  const campeas = new Set([...classicasAntigas, ...historico.classicas])
  const pequena = n < 2

  useEffect(() => {
    const carregar = () => {
      atualizar(ler(chaveDoTreino) ?? vazio)
      antigas(
        Object.keys(
          lerHistoricoDaDigitacao(`sz:digitacao:1:${faixa}:${perfil}`, antigasDaFaixa) ?? {},
        ),
      )
      pronto(true)
    }
    carregar()
    const mudou = (evento: StorageEvent) => {
      if (evento.key === chaveDoTreino || evento.key === null) carregar()
    }
    window.addEventListener('storage', mudou)
    return () => window.removeEventListener('storage', mudou)
  }, [chaveDoTreino, faixa, perfil, antigasDaFaixa])

  useEffect(() => {
    if (!ativo) return
    const acordar = () => marcarDia(hoje())
    acordar()
    const relogio = window.setInterval(acordar, 60_000)
    window.addEventListener('focus', acordar)
    return () => {
      window.clearInterval(relogio)
      window.removeEventListener('focus', acordar)
    }
  }, [ativo])

  const visita = historico.sessao?.visita ?? proximaVisita(historico)
  const plano = visita === null ? null : licao(faixa, visita)
  const fezHoje = Object.values(historico.visitas).includes(dia)
  const voltou = !!historico.sessao || (!!rodada && voltarPara === 'treino')

  function guardar(dados: typeof historico) {
    atualizar(dados)
    confirmar(salvar(chaveDoTreino, dados))
    registrarPercurso(dados)
  }

  function iniciar(nova: Rodada) {
    partesDaReferencia.current = []
    mostrarResultadoDaReferencia(null)
    definirRodada(nova)
    retorno(aba)
    abrir('treino')
    praticar(true)
  }

  function iniciarLicao(indice: number) {
    iniciar({
      id: crypto.randomUUID(),
      tipo: 'licao',
      visita: indice,
      etapa: historico.sessao?.visita === indice ? historico.sessao.etapa : 0,
      revisao: blocosDeRevisao(faixa, paraRever),
    })
  }

  function voltar() {
    praticar(false)
    abrir(voltarPara)
  }

  const maisRevisao =
    (rodada?.tipo === 'revisao' || (rodada?.tipo === 'licao' && rodada.etapa === 0)) &&
    rodada.revisao.length > 1

  function registrar(medida: Medida) {
    if (!rodada || invalida) return
    if (rodada.tipo === 'referencia') {
      partesDaReferencia.current[rodada.etapa] = medida
      if (rodada.etapa !== blocosDeReferencia(faixa, rodada.forma).length - 1) return
    }
    const atual = abrirFaixa(percurso, faixa, (guardado ? ler(chaveDoTreino) : null) ?? local)
    const data = hoje()
    marcarDia(data)
    if (rodada.tipo === 'referencia') {
      const resumo = resumirReferencia(partesDaReferencia.current, rodada.modo)
      guardar(
        concluir(atual, {
          id: rodada.id,
          medida: resumo,
          dia: data,
          instante: new Date().toISOString(),
        }),
      )
      mostrarResultadoDaReferencia(
        toquesPorMinuto(resumo) === null
          ? 'Tempo registrado. Para comparar o ritmo, use o teclado escolhido e faça a amostra completa sem pausa.'
          : 'Medição guardada. Você pode comparar as amostras em Evolução.',
      )
      return
    }
    const registro = concluir(atual, {
      medida,
      id: `${rodada.id}:${rodada.tipo === 'revisao' ? 0 : rodada.etapa}`,
      dia: data,
      instante: new Date().toISOString(),
      ...(rodada.tipo === 'licao' && rodada.etapa === 2 ? { visita: rodada.visita } : {}),
      ...(rodada.tipo === 'classica' ? { classica: `${rodada.missao}-${rodada.etapa}` } : {}),
    })
    const continuar =
      rodada.tipo === 'licao' && !maisRevisao && rodada.etapa !== 2 && !atual.visitas[rodada.visita]
        ? { visita: rodada.visita, etapa: rodada.etapa === 0 ? (1 as const) : (2 as const) }
        : registro.sessao
    guardar({ ...registro, sessao: continuar })
  }

  function avancar() {
    if (maisRevisao && rodada && 'revisao' in rodada) {
      definirRodada({ ...rodada, id: crypto.randomUUID(), revisao: rodada.revisao.slice(1) })
      return
    }
    if (
      rodada?.tipo === 'referencia' &&
      rodada.etapa + 1 < blocosDeReferencia(faixa, rodada.forma).length
    ) {
      definirRodada({ ...rodada, etapa: rodada.etapa + 1 })
    } else if (rodada?.tipo === 'licao' && rodada.etapa < 2) {
      definirRodada({ ...rodada, etapa: rodada.etapa === 0 ? 1 : 2 })
    } else if (rodada?.tipo === 'classica' && rodada.etapa < 2) {
      definirRodada({ ...rodada, etapa: rodada.etapa + 1 })
    } else {
      definirRodada(null)
      voltar()
    }
  }

  const atual = rodada?.tipo === 'licao' ? licao(faixa, rodada.visita) : null
  const classica = rodada?.tipo === 'classica' ? antigasDaFaixa[rodada.missao] : null
  const aquecendo = rodada?.tipo === 'licao' && rodada.etapa === 0
  const aplicando = rodada?.tipo === 'licao' && rodada.etapa === 2
  const referencia = rodada?.tipo === 'referencia' ? blocosDeReferencia(faixa, rodada.forma) : null
  const outroPasso =
    rodada?.tipo === 'referencia'
      ? rodada.etapa + 1 < (referencia?.length ?? 0)
      : maisRevisao || (rodada && rodada.tipo !== 'revisao' && rodada.etapa < 2)
  const texto =
    rodada?.tipo === 'licao'
      ? aquecendo
        ? (rodada.revisao[0] ?? atual!.aquecer)
        : aplicando
          ? atual!.texto
          : atual!.praticar
      : rodada?.tipo === 'classica'
        ? (classica?.lines[rodada.etapa] ?? '')
        : rodada?.tipo === 'referencia'
          ? referencia![rodada.etapa]!
          : (rodada?.revisao[0] ?? '')
  const verTreino = aba === 'treino' && emPratica

  return (
    <Programa
      {...janela}
      comandos={
        <Abas
          rotulo="Digitação"
          className="kz-abas-do-programa"
          abas={abas}
          aberta={aba}
          onAbrir={abrir}
        />
      }
    >
      {invalida ? (
        <p role="status">A sessão mudou. Reabra Meu Computador para ver seu treino.</p>
      ) : !carregado ? (
        <p role="status">Abrindo seu treino…</p>
      ) : (
        <>
          {rodada && (
            <Activity mode={verTreino ? 'visible' : 'hidden'}>
              <RodadaPessoal
                onInicio={() => registrarPercurso(historico, hoje())}
                key={`${rodada.id}-${rodada.tipo === 'revisao' ? 0 : rodada.etapa}`}
                ativo={ativo && verTreino && !invalida}
                faixa={faixa}
                titulo={
                  referencia
                    ? 'Medição de ritmo'
                    : aquecendo
                      ? 'Aquecimento'
                      : (atual?.nome ?? classica?.name ?? 'Revisar teclas')
                }
                texto={texto}
                dica={
                  (rodada.tipo === 'referencia'
                    ? rodada.modo === 'abnt2'
                      ? 'Use o teclado físico e digite com calma.'
                      : 'Toque nas teclas da tela com calma.'
                    : atual?.dica) ??
                  classica?.skill ??
                  'Observe onde fica a tecla e tente mais uma vez.'
                }
                nivel={
                  referencia
                    ? 4
                    : classica && rodada.tipo === 'classica'
                      ? rodada.missao + 1
                      : atual?.aplicar && aplicando
                        ? 4
                        : 1
                }
                editar={
                  !!atual?.aplicar &&
                  aplicando &&
                  n >= 3 &&
                  texto.length >= 18 &&
                  Math.floor((rodada.tipo === 'licao' ? rodada.visita : 0) / visitasPorSemana) >= 3
                }
                som={som}
                onFim={registrar}
                onVoltar={voltar}
                onAvancar={avancar}
                avancar={outroPasso ? 'Próxima rodada' : 'Terminar treino'}
              />
            </Activity>
          )}
          {aba === 'treino' && !emPratica && (
            <>
              <Balao
                largo
                ouvir={[fezHoje ? 'Você já treinou hoje.' : 'Vamos fazer o treino de hoje?']}
                apoio={pequena ? undefined : 'Pratique no seu ritmo. Você pode pausar e continuar.'}
              >
                {fezHoje ? 'Você já treinou hoje.' : 'Vamos fazer o treino de hoje?'}
              </Balao>
              <div className="kz-dig-evolucao">
                <Cartao como="section" aria-labelledby={id}>
                  <h2 id={id}>Treino de hoje</h2>
                  <div className="kz-pc-projeto">
                    <p>{plano?.nome ?? 'Você completou o percurso de digitação.'}</p>
                    {!pequena && plano && (
                      <p>
                        Separe {minutos[faixa]} minutos. {plano.dica}
                      </p>
                    )}
                    {pequena && plano && <p>{plano.dica}</p>}
                    <div className="kz-pc-linha">
                      {rodada || visita !== null ? (
                        <Botao
                          papel="seguir"
                          icone={Play}
                          onClick={() => {
                            if (rodada) praticar(true)
                            else if (visita !== null) iniciarLicao(visita)
                          }}
                        >
                          {voltou || rodada
                            ? 'Retomar treino'
                            : fezHoje
                              ? 'Praticar mais'
                              : 'Começar treino'}
                        </Botao>
                      ) : null}
                      <Botao papel="outro" icone={BookOpen} onClick={() => abrir('missoes')}>
                        Escolher missão
                      </Botao>
                    </div>
                  </div>
                </Cartao>
                {!pequena && (
                  <Cartao como="section">
                    <h2>Seu percurso</h2>
                    <Progresso feito={feitas} total={totalDeVisitas} rotulo="Lições concluídas" />
                    <Botao papel="outro" icone={TrendingUp} onClick={() => abrir('evolucao')}>
                      Ver evolução
                    </Botao>
                  </Cartao>
                )}
              </div>
            </>
          )}
          {aba === 'missoes' && (
            <>
              <Balao largo ouvir={['Escolha o que você quer treinar.']}>
                Escolha o que você quer treinar.
              </Balao>
              <ul className="kz-dig-missoes">
                {semanas[faixa].map((grupo, indice) => {
                  const inicio = indice * visitasPorSemana
                  const visitas = grupo.praticas.map((_, diaDaSemana) => inicio + diaDaSemana)
                  const total = visitas.filter((i) => historico.visitas[i]).length
                  return (
                    <li className="kz-carta kz-carta--branca" key={grupo.nome}>
                      <Ladrilho
                        icone={Keyboard}
                        cor={visita !== null && visitas.includes(visita) ? 'amarelo' : 'azul'}
                      />
                      <div>
                        <b className="kz-nome">{grupo.nome}</b>
                        {!pequena && (
                          <span className="kz-apoio">
                            {total} de {visitasPorSemana} lições
                          </span>
                        )}
                      </div>
                      {pequena && <Estrelas acesas={total} total={visitasPorSemana} />}
                      <Botao
                        papel="outro"
                        icone={ArrowRight}
                        aria-expanded={semanaAberta === indice}
                        onClick={() => expandir((aberta) => (aberta === indice ? null : indice))}
                      >
                        {semanaAberta === indice ? 'Recolher' : 'Ver lições'}
                      </Botao>
                      {semanaAberta === indice && (
                        <div className="kz-pc-projeto">
                          {visitas.map((i, j) => (
                            <Botao
                              key={i}
                              papel={i === visita ? 'seguir' : 'outro'}
                              icone={historico.visitas[i] ? RotateCcw : Play}
                              onClick={() => iniciarLicao(i)}
                            >
                              {historico.visitas[i] ? `Repetir lição ${j + 1}` : `Lição ${j + 1}`}
                            </Botao>
                          ))}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              <div className="kz-pc-linha">
                <Botao
                  papel="outro"
                  icone={Star}
                  aria-expanded={mostrarClassicas}
                  onClick={() => alternarClassicas(!mostrarClassicas)}
                >
                  Primeiras missões
                </Botao>
              </div>
              {mostrarClassicas && (
                <ul className="kz-dig-missoes">
                  {antigasDaFaixa.map((grupo, missao) => {
                    const acesas = [0, 1, 2].filter((r) => campeas.has(`${missao}-${r}`))
                    return (
                      <li className="kz-carta kz-carta--branca" key={grupo.name}>
                        <Ladrilho icone={Star} cor="amarelo" />
                        <div>
                          <b className="kz-nome">{grupo.name}</b>
                        </div>
                        <Estrelas acesas={acesas.length} lado="calc(var(--fx-ladrilho) * 0.7)" />
                        <Botao
                          papel="outro"
                          icone={Play}
                          onClick={() =>
                            iniciar({
                              id: crypto.randomUUID(),
                              tipo: 'classica',
                              missao,
                              etapa: [0, 1, 2].find((r) => !acesas.includes(r)) ?? 0,
                            })
                          }
                        >
                          {acesas.length === 3
                            ? 'Fazer de novo'
                            : acesas.length
                              ? 'Continuar'
                              : 'Começar'}
                        </Botao>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}
          {aba === 'evolucao' && (
            <>
              {resultadoDaReferencia && (
                <p className="kz-apoio" role="status">
                  {resultadoDaReferencia}
                </p>
              )}
              <EvolucaoPessoal
                faixa={faixa}
                percurso={percurso}
                historico={historico}
                paraRever={paraRever}
                estrelas={campeas.size}
                situacao={situacao}
                medir={(modo) => {
                  const feitas = percurso.faixas[faixa]?.referencias[modo]?.length ?? 0
                  iniciar({
                    id: crypto.randomUUID(),
                    tipo: 'referencia',
                    modo,
                    forma: feitas % 2 === 0 ? 0 : 1,
                    etapa: 0,
                  })
                }}
                revisar={() => {
                  const revisao = blocosDeRevisao(faixa, paraRever)
                  if (revisao.length) iniciar({ id: crypto.randomUUID(), tipo: 'revisao', revisao })
                }}
              />
            </>
          )}
          <Activity mode={aba === 'livre' ? 'visible' : 'hidden'}>
            <Treinar
              faixa={faixa}
              n={n}
              chave={chave}
              som={som}
              ativo={ativo && aba === 'livre' && !invalida}
              onInicio={() => registrarPercurso(historico, hoje())}
              onResultado={(medida) =>
                guardar(
                  concluir(historico, {
                    medida,
                    id: crypto.randomUUID(),
                    dia: hoje(),
                    instante: new Date().toISOString(),
                  }),
                )
              }
              voltar={() => abrir('treino')}
            />
          </Activity>
          {!guardado && (
            <p role="status">O navegador não conseguiu guardar o progresso desta vez.</p>
          )}
        </>
      )}
    </Programa>
  )
}
