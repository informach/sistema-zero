'use client'

import { treinos } from '@sistemazero/core/activity-games/simulador'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import {
  cabeNoTecladoDaFaixa,
  lerHistoricoDaDigitacao,
  Programa,
} from '@sistemazero/ui/kids/computador'
import { ArrowRight, BookOpen, Keyboard, Play, RotateCcw, Star, TrendingUp } from 'lucide-react'
import { Activity, type ComponentProps, useEffect, useId, useMemo, useState } from 'react'
import { tocarNotas } from '../../../../lib/scene-sons'
import { Abas, Balao, Botao, Cartao, Estrelas, Ladrilho, Progresso } from '../../../kids'
import { Treinar } from '../treinar'
import {
  concluir,
  datasDePratica,
  hoje,
  ler,
  type Medida,
  proximaVisita,
  salvar,
  teclasParaRever,
  vazio,
} from './historico'
import { licao, minutos, semanas, totalDeVisitas, visitasPorSemana } from './licoes'
import { RodadaPessoal } from './rodada-pessoal'

const abas = [
  { id: 'treino', nome: 'Treino', icone: Keyboard },
  { id: 'missoes', nome: 'Missões', icone: Star },
  { id: 'evolucao', nome: 'Evolução', icone: TrendingUp },
  { id: 'livre', nome: 'Livre', icone: Keyboard },
] as const
type Aba = (typeof abas)[number]['id']

const som = (f: number) => tocarNotas([{ f, em: 0, dura: 0.1, vol: 0.035, tipo: 'sine' }])
const tipoDeEntrada = {
  teclado: 'Teclado físico',
  tela: 'Teclas na tela',
  mista: 'Teclado físico e tela',
  campo: 'Campo de texto',
}

type Rodada =
  | { id: string; tipo: 'licao'; visita: number; etapa: 0 | 1 | 2; aquecimento: string }
  | { id: string; tipo: 'classica'; missao: number; etapa: number }
  | { id: string; tipo: 'revisao'; texto: string }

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
  const [historico, atualizar] = useState(vazio)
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
  const dias = datasDePratica(historico).size
  const paraRever = teclasParaRever(historico)
  const feitas = Object.keys(historico.visitas).length
  const ultimasMedidas = useMemo(
    () =>
      new Map<string, Medida>(historico.registros.map((registro) => [registro.entrada, registro])),
    [historico.registros],
  )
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
  }

  function iniciar(nova: Rodada) {
    definirRodada(nova)
    retorno(aba)
    abrir('treino')
    praticar(true)
  }

  function iniciarLicao(indice: number) {
    const atual = licao(faixa, indice)
    const revisar = paraRever.find(
      (tecla) =>
        [...atual.texto, ...(atual.aquecer ?? '')].includes(tecla) &&
        (faixa !== 'faisca' || /^[aeiou123]$/.test(tecla)) &&
        cabeNoTecladoDaFaixa(faixa, tecla),
    )
    const aquecimento = revisar
      ? faixa === 'faisca'
        ? revisar.repeat(2)
        : `${revisar}${revisar} ${revisar}`
      : atual.aquecer
    iniciar({
      id: crypto.randomUUID(),
      tipo: 'licao',
      visita: indice,
      etapa: historico.sessao?.visita === indice ? historico.sessao.etapa : 0,
      aquecimento,
    })
  }

  function voltar() {
    praticar(false)
    abrir(voltarPara)
  }

  function registrar(medida: Medida) {
    if (!rodada) return
    const atual = (guardado ? ler(chaveDoTreino) : null) ?? historico
    const data = hoje()
    marcarDia(data)
    const registro = concluir(atual, {
      medida,
      id: `${rodada.id}:${rodada.tipo === 'revisao' ? 0 : rodada.etapa}`,
      dia: data,
      ...(rodada.tipo === 'licao' && rodada.etapa === 2 ? { visita: rodada.visita } : {}),
      ...(rodada.tipo === 'classica' ? { classica: `${rodada.missao}-${rodada.etapa}` } : {}),
    })
    const continuar =
      rodada.tipo === 'licao' && rodada.etapa !== 2 && !atual.visitas[rodada.visita]
        ? { visita: rodada.visita, etapa: rodada.etapa === 0 ? (1 as const) : (2 as const) }
        : registro.sessao
    guardar({ ...registro, sessao: continuar })
  }

  function avancar() {
    if (rodada?.tipo === 'licao' && rodada.etapa < 2) {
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
  const outroPasso = rodada && rodada.tipo !== 'revisao' && rodada.etapa < 2
  const texto =
    rodada?.tipo === 'licao'
      ? aquecendo
        ? rodada.aquecimento
        : aplicando
          ? atual!.texto
          : atual!.praticar
      : rodada?.tipo === 'classica'
        ? (classica?.lines[rodada.etapa] ?? '')
        : (rodada?.texto ?? '')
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
      {!carregado ? (
        <p role="status">Abrindo seu treino…</p>
      ) : (
        <>
          {rodada && (
            <Activity mode={verTreino ? 'visible' : 'hidden'}>
              <RodadaPessoal
                key={`${rodada.id}-${rodada.tipo === 'revisao' ? 0 : rodada.etapa}`}
                ativo={ativo && verTreino}
                faixa={faixa}
                titulo={
                  aquecendo ? 'Aquecimento' : (atual?.nome ?? classica?.name ?? 'Revisar teclas')
                }
                texto={texto}
                dica={
                  atual?.dica ??
                  classica?.skill ??
                  'Observe onde fica a tecla e tente mais uma vez.'
                }
                nivel={
                  classica && rodada.tipo === 'classica'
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
              <Balao
                largo
                ouvir={[dias ? 'Veja como seu treino está indo.' : 'Seu treino vai aparecer aqui.']}
              >
                {dias ? 'Veja como seu treino está indo.' : 'Seu treino vai aparecer aqui.'}
              </Balao>
              <div className="kz-dig-evolucao">
                <Cartao como="section">
                  <h2>Seu percurso</h2>
                  <dl>
                    <div>
                      <dt>Dias de prática</dt>
                      <dd>{dias}</dd>
                    </div>
                    <div>
                      <dt>Lições concluídas</dt>
                      <dd>
                        {feitas} de {totalDeVisitas}
                      </dd>
                    </div>
                    <div>
                      <dt>Estrelas das primeiras missões</dt>
                      <dd>{campeas.size} de 12</dd>
                    </div>
                  </dl>
                </Cartao>
                <Cartao como="section">
                  <h2>Teclas para revisar</h2>
                  {paraRever.length ? (
                    <>
                      <p className="kz-dig-teclas">
                        {paraRever.map((tecla) => (
                          <kbd key={tecla}>{tecla}</kbd>
                        ))}
                      </p>
                      <Botao
                        papel="outro"
                        icone={Keyboard}
                        onClick={() =>
                          iniciar({
                            id: crypto.randomUUID(),
                            tipo: 'revisao',
                            texto:
                              faixa === 'faisca'
                                ? paraRever[0]!.repeat(2)
                                : paraRever.map((t) => `${t}${t}`).join(' '),
                          })
                        }
                      >
                        Revisar agora
                      </Botao>
                    </>
                  ) : (
                    <p>As teclas que pedem mais prática aparecem depois de algumas visitas.</p>
                  )}
                </Cartao>
                {!pequena &&
                  Object.entries(tipoDeEntrada).map(([entrada, rotulo]) => {
                    const ultimo = ultimasMedidas.get(entrada)
                    if (!ultimo) return null
                    return (
                      <Cartao como="section" key={entrada}>
                        <h2>{rotulo}</h2>
                        <dl>
                          <div>
                            <dt>Acertos de primeira</dt>
                            <dd>
                              {ultimo.dePrimeira === null
                                ? 'Texto revisado'
                                : `${ultimo.dePrimeira} de ${ultimo.alvos}`}
                            </dd>
                          </div>
                          {ultimo.ritmo ? (
                            <div>
                              <dt>Ritmo</dt>
                              <dd>{ultimo.ritmo} palavras por minuto</dd>
                            </div>
                          ) : null}
                          <div>
                            <dt>Dica solicitada</dt>
                            <dd>{ultimo.comDica ? 'Sim' : 'Não'}</dd>
                          </div>
                        </dl>
                      </Cartao>
                    )
                  })}
              </div>
            </>
          )}
          <Activity mode={aba === 'livre' ? 'visible' : 'hidden'}>
            <Treinar
              faixa={faixa}
              n={n}
              chave={chave}
              som={som}
              ativo={ativo && aba === 'livre'}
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
