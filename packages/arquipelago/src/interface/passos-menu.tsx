import { useEstado, useJogo } from '../estado/contexto'
import { useToque } from '../estado/preferencias'
import { lojaDosPassos, usePassos } from '../estado/primeiros-passos'
import { DICAS } from '../sistemas/dicas'
import { type Entrada, PASSOS } from '../sistemas/primeiros-passos'
import { CartaoDoZappy, ROSTO_DO_ZAPPY } from './passos-cartao'

import { useLeitura } from './passos-leitura'
import { useVoz } from './voz'
/** A fala dos passos que moram no menu (o mapa), no espaço livre do meio dele. */
export function FalaDosPassosNoMenu() {
  const { loja, plataforma } = useJogo()
  const passos = lojaDosPassos(loja, plataforma)
  const voz = useVoz()
  const toque = useToque()
  const ler = useLeitura()
  const situacao = usePassos(passos, (s) => s.situacao)
  const indice = usePassos(passos, (s) => s.indice)
  const fase = usePassos(passos, (s) => s.fase)
  const passo = PASSOS[indice]
  if (situacao !== 'andando' || !passo?.noMenu) return null
  const entrada: Entrada = toque ? 'toque' : 'teclado'
  return (
    <CartaoDoZappy
      tipo="passos"
      noMenu
      capitulo={passo.capitulo}
      texto={passo.fala({
        entrada,
        nome: plataforma.perfil.primeiroNome,
        semente: null,
        falaDoMapa: voz.passos.mapa,
      })}
      recado={null}
      fase={fase}
      entrada={entrada}
      aoFechar={() => passos.getState().fechar(ler())}
      rodape={null}
    />
  )
}

/**
 * No menu de pausa, em Início: onde a criança parou nos primeiros passos, continuar ou começar de
 * novo, e as dicas de primeira vez que ela já viu, para ler de novo.
 */
export function CartaoDosPassosNoMenu() {
  const { loja, plataforma } = useJogo()
  const passos = lojaDosPassos(loja, plataforma)
  const ler = useLeitura()
  const visita = useEstado((s) => s.visita !== null)
  const situacao = usePassos(passos, (s) => s.situacao)
  const indice = usePassos(passos, (s) => s.indice)
  const vistas = usePassos(passos, (s) => s.dicas.vistas)
  if (visita) return null
  const capitulo = PASSOS[indice]?.capitulo ?? 1
  const titulo =
    situacao === 'feito'
      ? 'Você já sabe o começo'
      : situacao === 'andando'
        ? `Capítulo ${capitulo} de 6`
        : situacao === 'pulado'
          ? `Você parou no capítulo ${capitulo}`
          : 'O Zappy mostra o começo'
  const ir = (de: 'continuar' | 'recomecar') => {
    loja.getState().abrirMenu(false)
    passos.getState().comecar(ler(), de)
  }
  return (
    <section className="arq-passos-menu" aria-labelledby="arq-passos-menu-titulo">
      <span className="arq-guia-rosto" aria-hidden="true">
        <img src={ROSTO_DO_ZAPPY} alt="" draggable={false} />
      </span>
      <div className="arq-passos-menu-texto">
        <span className="arq-pausa-rotulo">Primeiros passos</span>
        <b id="arq-passos-menu-titulo">{titulo}</b>
        <span className="arq-guia-capitulos largos" aria-hidden="true">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <i
              key={n}
              className={
                situacao === 'feito' || n < capitulo
                  ? 'feito'
                  : n === capitulo && situacao !== 'parado'
                    ? 'agora'
                    : undefined
              }
            />
          ))}
        </span>
      </div>
      <div className="arq-passos-menu-acoes">
        {situacao === 'pulado' || (situacao === 'parado' && indice > 0) ? (
          <button type="button" className="arq-botao" onClick={() => ir('continuar')}>
            Continuar
          </button>
        ) : null}
        <button
          type="button"
          className={
            situacao === 'feito' || situacao === 'andando' || indice === 0
              ? 'arq-botao'
              : 'arq-botao leve'
          }
          onClick={() => ir('recomecar')}
        >
          {situacao === 'feito'
            ? 'Rever os primeiros passos'
            : situacao === 'parado' && indice === 0
              ? 'Começar'
              : 'Começar de novo'}
        </button>
      </div>
      {vistas.length > 0 ? (
        <div className="arq-passos-menu-dicas">
          <span>Dicas que você já viu</span>
          {vistas.map((id) => (
            <button
              key={id}
              type="button"
              className="arq-botao leve"
              onClick={() => {
                loja.getState().abrirMenu(false)
                passos.getState().reverDica(id)
              }}
            >
              {DICAS[id].nome}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  )
}

/**
 * A linha do tutorial no "Agora": com a fala recolhida pelo X, a tarefa fica aqui, com o rosto do
 * Zappy, e tocar nela abre a fala de novo. Ela toma o lugar da linha do primeiro pedido.
 */
export function useLinhaDosPassos(): { texto: string; reabrir: () => void } | null | 'andando' {
  const { loja, plataforma } = useJogo()
  const passos = lojaDosPassos(loja, plataforma)
  const situacao = usePassos(passos, (s) => s.situacao)
  const aberta = usePassos(passos, (s) => s.aberta)
  const indice = usePassos(passos, (s) => s.indice)
  if (situacao !== 'andando') return null
  const passo = PASSOS[indice]
  if (aberta || !passo) return 'andando'
  const texto = passo.escolha ? 'Fazer o cômodo da geladeira' : passo.tarefa?.rotulo
  if (!texto) return 'andando'
  return { texto, reabrir: () => passos.getState().reabrir() }
}

/** No Diário, ao lado de "Rever a abertura": os primeiros passos de novo, do começo. */
export function ReverOsPrimeirosPassos() {
  const { loja, plataforma } = useJogo()
  const ler = useLeitura()
  const visita = useEstado((s) => s.visita !== null)
  if (visita) return null
  return (
    <button
      type="button"
      className="arq-botao leve arq-diario-abertura"
      onClick={() => {
        loja.getState().abrirPainel(null)
        lojaDosPassos(loja, plataforma).getState().comecar(ler(), 'recomecar')
      }}
    >
      Rever os primeiros passos
    </button>
  )
}
