'use client'
import {
  dinheiro as brl,
  capitalInicial,
  diaDaOficina,
  respostaOficina,
  simular,
  soma,
} from '@sistemazero/core/activity-games/oficina'
import {
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  History,
  Lightbulb,
  Recycle,
  RotateCcw,
  ShoppingBasket,
  Star,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { Botao } from '../../botao'
import { PraticaDireta, PraticaNaAula, Programa } from '../programa'
import { Fruta, Moeda } from './arte'
import { ajudas, historico, inicial, type Partida, retomar, titulos } from './partida'
import { Linha, Modal } from './pecas'
import { Projeto, perfis } from './projeto'
import { Quitanda } from './quitanda'
import { type Recursos, type Rodada, type TelaAjuda, titulosAjuda } from './tipos'
import { Explicacao, Negocio, Relatorio } from './vendas'

type Props = Recursos & {
  storage?: string
  som: (frequencia: number, conseguiu: boolean) => void
}

export function OficinaDoPc({
  direta,
  janela: moldura,
  ...props
}: Props & {
  direta?: boolean | 'aula'
  janela: Omit<ComponentProps<typeof Programa>, 'children'>
}) {
  const Moldura = direta === 'aula' ? PraticaNaAula : direta ? PraticaDireta : Programa
  const { faixa, imagens, ativo, tarefa, storage, som } = props
  const [janela, abrir] = useState<TelaAjuda | null>(null)
  const [ligado, volume] = useState(true)
  const conteudo = useRef<HTMLDivElement>(null)
  const chave = tarefa ? undefined : storage
  const comeco = () => ({ ...inicial(faixa), dia: tarefa ? diaDaOficina(tarefa) : 0 })
  const [vez, reiniciar] = useState(0)
  const [dados, salvar] = useState<Partida>(comeco)
  const [pronto, carregado] = useState(!chave)
  useEffect(() => {
    if (!chave) return
    try {
      salvar(retomar(faixa, localStorage.getItem(chave)))
    } catch {}
    carregado(true)
  }, [chave, faixa])
  useEffect(() => {
    if (chave && pronto)
      try {
        localStorage.setItem(chave, JSON.stringify(dados))
      } catch {}
  }, [dados, chave, pronto])
  useEffect(() => {
    if (!ativo) abrir(null)
  }, [ativo])
  const { etapa, dia, plano, anteriores } = dados
  const topo = () => conteudo.current?.parentElement?.scrollTo?.(0, 0)
  useEffect(() => {
    if (ativo && pronto && conteudo.current) {
      conteudo.current.parentElement?.scrollTo?.(0, 0)
    }
  }, [ativo, pronto])
  const feira = faixa === 'faisca' || faixa === 'explorador'
  const v = faixa === 'visionario'
  const negocio = v || faixa === 'construtor'
  const projeto =
    faixa === 'inventor' || faixa === 'arquiteto' || faixa === 'realizador' ? faixa : null
  const perfil = projeto ? perfis[projeto] : null
  const fim = etapa === 'fim'
  const resultado = etapa === 'resultado'
  const lista = negocio ? historico(v, anteriores) : []
  const caixa = tarefa
    ? capitalInicial(faixa, dia)
    : (lista.at(-1)?.fim ?? capitalInicial(faixa, 0))
  const conta = negocio ? simular(v, dia, plano, caixa) : null
  if (conta && (resultado || fim)) lista.push(conta)
  const estrelas = negocio ? lista.filter((x) => x.meta).length : 3
  const saldo = conta && (resultado || fim) ? conta.fim : caixa
  const bip = (f: number, ok = false) => {
    if (ativo && ligado) som(f, ok)
  }
  function atualiza(patch: Partial<Partida>) {
    if (ativo) salvar((prev) => ({ ...prev, ...patch }))
  }
  function novo() {
    reiniciar((x) => x + 1)
    salvar(comeco())
    abrir(null)
    bip(600)
    topo()
  }
  function repetir() {
    bip(480)
    atualiza({ etapa: 'plano' })
  }
  function proximo() {
    if (!resultado || !ativo) return
    if (tarefa) {
      tarefa.concluir(respostaOficina(faixa, dados))
      return
    }
    bip(680, true)
    if (dia === 2) {
      atualiza({ etapa: 'fim' })
      return
    }
    const novoDia = dia + 1
    const prox = { ...inicial(faixa), dia: novoDia, tentativas: dados.tentativas }
    if (negocio) {
      prox.anteriores = [...anteriores, plano]
      prox.plano = { ...plano }
      while (simular(v, novoDia, prox.plano, saldo).custo > saldo) {
        if (prox.plano.quantidade > (v ? 10 : 1)) prox.plano.quantidade -= v ? 10 : 1
        else if (prox.plano.divulgar) prox.plano.divulgar = false
        else break
      }
    }
    salvar(prox)
  }
  const rodada: Rodada = {
    ...props,
    dados,
    atualiza,
    proximo,
    bip,
    ouvir: (texto) => (ativo ? props.ouvir(texto) : null),
  }
  const titulo = tarefa?.titulo ?? titulos[faixa]
  const rotulo = tarefa
    ? 'Rodada'
    : feira
      ? 'Pedido'
      : v
        ? 'Evento'
        : negocio
          ? 'Dia'
          : faixa === 'inventor'
            ? 'Ideia'
            : faixa === 'arquiteto'
              ? 'Encomenda'
              : 'Proposta'
  const Icone = perfil?.icone ?? (v ? Recycle : ShoppingBasket)
  return (
    <Moldura
      {...moldura}
      className="kz-oficina"
      onFechar={() => {
        if (direta && JSON.stringify(dados) !== JSON.stringify(comeco())) abrir('sair')
        else moldura.onFechar?.()
      }}
    >
      <div ref={conteudo} className="kz-of-conteudo">
        <div className="miolo">
          <div className="topo">
            <h1>
              {faixa === 'construtor' ? (
                <Fruta />
              ) : (
                <span className="logo">
                  <Icone />
                </span>
              )}
              {titulo}
            </h1>
            <div className="dados">
              <div className="tempo">
                {feira ? <Star /> : <CalendarDays />}
                {dia < 0 ? 'Encomenda da aula' : `${rotulo} ${tarefa?.round ?? dia + 1} de 3`}
                {!tarefa && (
                  <span className="pontos">
                    {[0, 1, 2].map((i) => (
                      <i
                        key={i}
                        className={
                          i < dia || (i === dia && (resultado || fim))
                            ? 'feito'
                            : i === dia
                              ? 'atual'
                              : ''
                        }
                      />
                    ))}
                  </span>
                )}
              </div>
              {negocio && (
                <div className="saldo">
                  <Moeda size={32} />
                  Caixa <b>{brl(saldo)}</b>
                </div>
              )}
              <div className="utils">
                <button
                  type="button"
                  className="ferramenta"
                  aria-label={ligado ? 'Desligar som' : 'Ligar som'}
                  onClick={() => {
                    if (!ligado) som(620, false)
                    volume(!ligado)
                  }}
                >
                  {ligado ? <Volume2 /> : <VolumeX />}
                </button>
                <button
                  type="button"
                  className="ferramenta"
                  aria-label="Como jogar"
                  onClick={() => abrir('ajuda')}
                >
                  <CircleHelp />
                </button>
              </div>
            </div>
          </div>
          {fim ? (
            <section className="caixa fim" aria-live="polite">
              <div>
                {faixa === 'realizador' ? (
                  <Trophy className="trofeu" />
                ) : (
                  <img src={imagens.celebrating} alt="Zappy comemorando" />
                )}
                <div className="estrelas">
                  {[0, 1, 2].map((i) => (
                    <Star
                      key={i}
                      fill={i < estrelas ? 'var(--kz-amarelo)' : 'none'}
                      color={i < estrelas ? 'var(--kz-amarelo-degrau)' : 'var(--sz-line)'}
                    />
                  ))}
                </div>
                <h2>
                  {feira
                    ? 'Feirinha completa!'
                    : estrelas === 3
                      ? 'Todas as metas atingidas!'
                      : 'Simulação concluída!'}
                </h2>
                <p>
                  {perfil
                    ? perfil.fim
                    : feira
                      ? faixa === 'explorador'
                        ? 'Você montou as três cestas respeitando os preços e os pedidos!'
                        : 'Você entregou as frutas certas para os três clientes.'
                      : (v
                          ? `Você evitou ${soma(lista, 'vendas')} copos descartáveis`
                          : `Você vendeu ${soma(lista, 'vendas')} copos`) +
                        ' e atingiu ' +
                        estrelas +
                        ' de 3 metas.'}
                </p>
              </div>
              <div>
                {negocio && (
                  <>
                    <Relatorio lista={lista} v={v} />
                    <Linha nome="Receita total" valor={brl(soma(lista, 'receita'))} />
                    <Linha nome="Custos totais" valor={brl(soma(lista, 'custo'))} />
                    <Linha
                      nome="Resultado"
                      valor={brl(soma(lista, 'lucro'))}
                      destaque={soma(lista, 'lucro') < 0 ? 'total baixo' : 'total'}
                    />
                  </>
                )}
                {projeto && <Linha nome="Planos testados" valor={dados.tentativas} />}
                <Botao cheio grande papel="denovo" onClick={novo}>
                  Jogar de novo
                </Botao>
              </div>
            </section>
          ) : feira ? (
            <Quitanda key={vez * 3 + dia} {...rodada} />
          ) : projeto ? (
            <Projeto key={vez * 3 + dia} {...rodada} faixa={projeto} />
          ) : (
            <Negocio {...rodada} caixa={caixa} abrir={abrir} repetir={repetir} />
          )}
          {!fim && (
            <div className="rodape">
              {negocio && resultado ? (
                <button type="button" className="dica" onClick={repetir}>
                  <Undo2 />
                  {v ? 'Rever plano' : 'Refazer o dia'}
                </button>
              ) : negocio ? (
                <button
                  type="button"
                  className="dica"
                  onClick={() => abrir(v ? 'pesquisa' : 'dica')}
                >
                  <Lightbulb />
                  {v ? 'Consultar pesquisa' : 'Dica do Zappy'}
                  <ChevronRight />
                </button>
              ) : (
                <span />
              )}
              <div>
                {!tarefa && lista.length > 0 && (
                  <button type="button" onClick={() => abrir('historico')}>
                    <History />
                    Histórico
                  </button>
                )}
                <button type="button" onClick={() => abrir('reset')}>
                  <RotateCcw />
                  Recomeçar
                </button>
              </div>
            </div>
          )}
        </div>
        {ativo && janela && (
          <Modal titulo={titulosAjuda[janela]} fechar={() => abrir(null)}>
            {janela === 'sair' ? (
              <>
                <p>Ao voltar, você perde as escolhas desta rodada.</p>
                <div className="acoes">
                  <Botao papel="outro" onClick={() => abrir(null)}>
                    Continuar aqui
                  </Botao>
                  <Botao papel="tirar" onClick={moldura.onFechar}>
                    Voltar
                  </Botao>
                </div>
              </>
            ) : janela === 'reset' ? (
              <>
                <p>
                  {tarefa ? 'Recomeçar esta rodada?' : 'Apagar esta partida e voltar ao início?'}
                </p>
                <div className="acoes">
                  <Botao papel="outro" onClick={() => abrir(null)}>
                    Cancelar
                  </Botao>
                  <Botao papel="denovo" icone={RotateCcw} onClick={novo}>
                    Recomeçar
                  </Botao>
                </div>
              </>
            ) : (
              <>
                {janela === 'ajuda' ? (
                  <>
                    <p>{ajudas[faixa]}</p>
                    {tarefa && (
                      <p>
                        {tarefa.naAula
                          ? 'Ao atingir a meta, conclua a rodada e confira.'
                          : 'Ao atingir a meta, volte à atividade para conferir.'}
                      </p>
                    )}
                    {!feira && <small>Você está usando valores e situações de treino.</small>}
                  </>
                ) : janela === 'historico' ? (
                  <Relatorio lista={lista} v={v} />
                ) : (
                  <Explicacao {...rodada} caixa={caixa} janela={janela} />
                )}
                <Botao papel="seguir" cheio icone={Check} onClick={() => abrir(null)}>
                  Entendi
                </Botao>
              </>
            )}
          </Modal>
        )}
      </div>
    </Moldura>
  )
}
