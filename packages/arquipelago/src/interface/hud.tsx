import { Agora, IlhaAgora, QuemJoga, Relogio, TempoLivre } from './hud-estado'

export { EXPLICACAO_DO_RELOGIO } from './hud-estado'

import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { PAINEL_DA_CHEGADA } from '../estado/chegada'
import { PAINEL_DE_CONSTRUIR } from '../estado/construcao'
import { useEstado, useJogo } from '../estado/contexto'
import { lojaDoFarol, useFarol } from '../estado/farol'
import { casaMoradaStore } from '../estado/morada'
import { useToque } from '../estado/preferencias'
import { lojaDosPassos, usePassos } from '../estado/primeiros-passos'
import { PAINEL_DA_ABERTURA } from '../sistemas/abertura'
import { PAINEL_DAS_ESTRELAS } from '../sistemas/constelacoes'
import { PAINEL_DO_FINAL } from '../sistemas/final-do-farol'
import { PAINEL_DA_LUNETA } from '../sistemas/luneta'
import { hudEscondido } from '../sistemas/modo-foto'
import { salvamentoPausado } from '../sistemas/pausa'
import { PERCURSO_DAS_COPAS } from '../sistemas/percurso'
import { Abertura } from './abertura'
import { Album } from './album'
import { PainelDoBarco } from './barco'
import { PainelDoBento } from './bento'
import { PainelDoBicho } from './bicho'
import { PainelDoBrinquedo } from './brinquedo-de-minijogo'
import { CadernoDosLumis } from './caderno-dos-lumis'
import { PainelDaCapi } from './capi'
import { LegendaDaChegada } from './chegada'
import { BarraDeConstruir, ModosDoJogo } from './construir'
import { PainelDosConvidados } from './convidados'
import { Diario } from './diario'
import { VisorDasEstrelas } from './estrelas'
import { CorteDoFarol, PainelDaIris, PainelDoFarol } from './farol'
import { PainelDaFeira } from './feira'
import { PainelDoFilhote } from './filhote'
import { FogueiraDaFesta } from './fogueira-da-festa'
import { AtalhoDaFoto, ModoFoto } from './foto'
import { PainelDaGaleria } from './galeria-do-farol'
import { Acao, AlturaDoBalao, BotaoDaFoto, Cochilo, Soneca } from './hud-acoes'
import { Mochila } from './hud-mochila'
import { Cronometro, Resultado } from './hud-resultado'
import { Icone } from './icones'
import { PainelDaIrie } from './irie'
import { PainelDaJade } from './jade'
import { PainelDoJardimDoCeu } from './jardim-do-ceu'
import { VisorDaLuneta } from './luneta'
import { PainelDoMapa } from './mapa'
import { PainelDaMare, PainelDoFloco, PainelDoNico } from './mare'
import { Menu } from './menu'
import { CasaMorada } from './morada'
import { PrimeirosPassos } from './primeiros-passos'
import { PainelDoObjeto } from './projeto-azul'
import { PainelDoQuadro } from './quadro-das-cores'
import { PainelDaBancada } from './receitas'
import { PAINEL_DO_RESUMO, PainelDoResumo, useFotoDoDia } from './resumo-do-dia'
import { PainelDaRotina, RotinaAndando } from './rotina'
import { ControlesDeToque } from './toque'
import { PainelDoTurno } from './turno'
import { FaixaDaVisita, PainelDasVisitas } from './visitas'
import { PainelDasVisitasAdultas } from './visitas-adultas'

/**
 * A fala do Zappy, no cartão de baixo (some depois de 7 s). Com o cartão dos primeiros passos (ou
 * de uma dica) na tela, a fala entra nele (`interface/primeiros-passos.tsx`) e este não aparece.
 */
function Dica({ oculta = false }: { oculta?: boolean }) {
  const { loja, plataforma } = useJogo()
  const cartao = usePassos(lojaDosPassos(loja, plataforma), (s) => s.tela.cartao)
  const dica = useEstado((s) => s.dica)
  const [visivel, setVisivel] = useState<number | null>(null)
  useEffect(() => {
    if (!dica) return
    const restante = dica.expiraEm - Date.now()
    if (restante <= 0) {
      setVisivel(null)
      return
    }
    setVisivel(dica.id)
    const t = setTimeout(() => setVisivel((v) => (v === dica.id ? null : v)), restante)
    return () => clearTimeout(t)
  }, [dica])
  if (oculta || !dica || visivel !== dica.id || cartao) return null
  return (
    <div className="arq-dica" role="status" aria-live="polite" key={dica.id}>
      <span className="arq-zappy" aria-hidden="true" />
      <span className="arq-dica-texto">
        <b className="arq-dica-quem">Zappy</b>
        <span>{dica.texto}</span>
      </span>
    </div>
  )
}

/** O corte suave da volta ao deque: escurece e clareia a cada número novo de `corte`. */
function Corte() {
  const corte = useEstado((s) => s.corte)
  if (corte === 0) return null
  return (
    <div
      key={corte}
      className="arq-corte"
      aria-hidden="true"
      style={{
        animationDuration: `${PERCURSO_DAS_COPAS.corteSaiMs + PERCURSO_DAS_COPAS.corteVoltaMs}ms`,
      }}
    />
  )
}

/** Quanto o HUD leva para entrar depois da abertura (ele aparece aos poucos, como no roteiro). */
const ENTRADA_DO_HUD_MS = 1400

/** Mantém o Canvas da casa no mesmo lugar durante os modos que trocam o conteúdo da HUD. */
function SuperficieHud({ children, ...props }: ComponentProps<'div'>) {
  return (
    <div {...props} className={props.className ?? 'arq-hud'}>
      <CasaMorada />
      {children}
    </div>
  )
}

export function Hud() {
  const { loja, plataforma } = useJogo()
  // O anel dos primeiros passos e das dicas: a parte da HUD que a fala mostra (`estilos.ts`).
  const anel = usePassos(lojaDosPassos(loja, plataforma), (s) => s.tela.anel)
  const anelDaDica = usePassos(lojaDosPassos(loja, plataforma), (s) => s.tela.dica)
  const noFarol = useFarol(loja, (s) => s.etapa !== 'fora' || s.corte !== null)
  const naAbertura = useEstado((s) => s.painelAberto === PAINEL_DA_ABERTURA)
  const naLuneta = useEstado((s) => s.painelAberto === PAINEL_DA_LUNETA)
  const naChegada = useEstado((s) => s.painelAberto === PAINEL_DA_CHEGADA)
  const nasEstrelas = useEstado((s) => s.painelAberto === PAINEL_DAS_ESTRELAS)
  const morada = casaMoradaStore(loja, plataforma)
  const naMorada = useStore(morada, (s) => s.open)
  const editandoMorada = useStore(morada, (s) => s.editing)
  const construindo =
    useEstado((s) => s.painelAberto === PAINEL_DE_CONSTRUIR) || (naMorada && editandoMorada)
  const naFoto = useEstado(hudEscondido)
  const visitando = useEstado((s) => s.visita !== null)
  // Na corrida e no balão o HUD fica só com o que importa para a atividade.
  const emAtividade = useEstado((s) => s.corrida !== null || s.modo === 'balao')
  const toque = useToque()
  const [entrando, setEntrando] = useState(false)
  const estavaNaAbertura = useRef(naAbertura)
  useEffect(() => {
    const saiu = estavaNaAbertura.current && !naAbertura
    estavaNaAbertura.current = naAbertura
    if (!saiu) return
    setEntrando(true)
    const t = setTimeout(() => setEntrando(false), ENTRADA_DO_HUD_MS)
    return () => clearTimeout(t)
  }, [naAbertura])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const s = loja.getState()
      if (e.code !== 'Escape') return
      if (salvamentoPausado(s.salvamentoSituacao)) return
      const final = lojaDoFarol(loja).getState()
      if (
        final.etapa !== 'fora' &&
        (s.painelAberto === null || s.painelAberto === PAINEL_DO_FINAL) &&
        !s.menuAberto &&
        !s.tempoPausado &&
        !s.tempoAcabou &&
        !s.ferramentaAberta
      ) {
        final.sair?.()
        return
      }
      // Com o resultado na tela, o Esc fecha ele (mesmo com o foco fora da janela dele).
      if (s.resultado) s.mostrarResultado(null)
      else if (s.tempoPausado || s.ferramentaAberta) return
      // Com um painel aberto (o Quadro das Cores, a conversa com a Capi, o caderno, o diário, a
      // abertura), o Esc fecha.
      else if (s.painelAberto !== null) s.abrirPainel(null)
      else s.abrirMenu(!s.menuAberto)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [loja])
  // A abertura toma a tela inteira; o HUD entra devagar quando ela termina.
  if (naAbertura)
    return (
      <SuperficieHud>
        <Abertura />
      </SuperficieHud>
    )
  if (naLuneta)
    return (
      <SuperficieHud>
        <VisorDaLuneta />
      </SuperficieHud>
    )
  // A cena da subida de posto (N02): só a legenda e o Pular.
  if (naChegada)
    return (
      <SuperficieHud>
        <LegendaDaChegada />
      </SuperficieHud>
    )
  if (nasEstrelas)
    return (
      <SuperficieHud>
        <VisorDasEstrelas />
      </SuperficieHud>
    )
  // Modo foto: o HUD, a fala do Zappy e as dicas somem; só ficam "Tirar foto" e "Voltar".
  if (naFoto)
    return (
      <SuperficieHud>
        <ModoFoto />
      </SuperficieHud>
    )
  const classes = ['arq-hud']
  if (emAtividade) classes.push('em-atividade')
  if (toque) classes.push('toque')
  if (entrando) classes.push('entrando')
  return (
    <SuperficieHud
      className={classes.join(' ')}
      data-anel={noFarol ? undefined : (anel ?? undefined)}
      data-anel-cor={!noFarol && anel && anelDaDica ? 'dica' : undefined}
    >
      <Soneca />
      <Cochilo />
      <QuemJoga />
      {/* Na casa do irmão, no lugar da ilha e do "Agora", de quem é a casa e a volta. */}
      {visitando || noFarol ? null : <IlhaAgora />}
      <div className="arq-topo-dir">
        <Relogio />
        <TempoLivre />
        <button
          type="button"
          className="arq-botao-icone arq-vidro arq-botao-menu"
          onClick={() => loja.getState().abrirMenu(true)}
          aria-label="Abrir o menu"
          title="Menu (Esc)"
        >
          <Icone nome="menu" tamanho={22} />
        </button>
      </div>
      <Cronometro />
      <AlturaDoBalao />
      {noFarol ? null : <RotinaAndando />}
      {/* No Construir o "Agora" sai: a fala do Zappy sobe para o lugar dele (os dois se cobriam). */}
      {visitando || construindo || noFarol ? null : <Agora />}
      <Dica oculta={noFarol} />
      {noFarol ? null : <PrimeirosPassos />}
      {!noFarol && visitando ? <FaixaDaVisita /> : null}
      {construindo ? (
        <BarraDeConstruir />
      ) : (
        <>
          {/* A zona de gesto fica atrás da HUD visível, sem interceptar seus botões. */}
          <ControlesDeToque />
          <div className="arq-baixo">
            <Acao />
            {noFarol ? null : <Mochila />}
          </div>
        </>
      )}
      {!noFarol && !visitando ? (
        <div className="arq-cantinho">
          <BotaoDaFoto />
          <ModosDoJogo />
        </div>
      ) : null}
      <PainelDoBarco />
      <PainelDoQuadro />
      <PainelDaFeira />
      <PainelDoBrinquedo />
      <PainelDoJardimDoCeu />
      <PainelDosConvidados />
      <PainelDaCapi />
      <PainelDoBento />
      <PainelDaMare />
      <PainelDoNico />
      <PainelDoFloco />
      <PainelDaJade />
      <PainelDaIrie />
      <PainelDaIris />
      <PainelDoFarol />
      <PainelDaGaleria />
      <PainelDaBancada />
      <FogueiraDaFesta />
      <PainelDoTurno />
      <PainelDoBicho />
      <PainelDoFilhote />
      <CadernoDosLumis />
      <PainelDaRotina />
      <PainelDoObjeto />
      <Diario />
      <PainelDasVisitas />
      <PainelDasVisitasAdultas />
      <Album />
      <PainelDoMapa />
      <ResumoAoDeitar />
      {!noFarol && <AtalhoDaFoto />}
      <CorteDoFarol />
      <Menu />
      <Resultado />
      <Corte />
    </SuperficieHud>
  )
}

/**
 * Ao deitar na cama, o resumo do dia (N06: "decora e dorme"): abre uma vez por deitada, e
 * "Continuar" volta ao jogo ainda deitada. Na visita não se deita.
 */
function ResumoAoDeitar() {
  const { loja } = useJogo()
  const foto = useFotoDoDia()
  const deitada = useEstado((s) => s.descanso === 'deitar')
  const aberto = useEstado((s) => s.painelAberto === PAINEL_DO_RESUMO)
  useEffect(() => {
    if (!deitada) return
    const s = loja.getState()
    if (s.painelAberto === null && !s.visita) s.abrirPainel(PAINEL_DO_RESUMO)
  }, [deitada, loja])
  return aberto ? <PainelDoResumo foto={foto} /> : null
}
