import { useEffect, useState } from 'react'
import { type ContextoDoJogo, useEstado } from '../estado/contexto'
import { casaMoradaStore, useCasaMorada } from '../estado/morada'
import {
  lerMarcaDosPassos,
  lojaDosPassos,
  PAINEL_DOS_PASSOS,
  usePassos,
} from '../estado/primeiros-passos'
import { DICAS } from '../sistemas/dicas'
import { deveComecarSozinho, PASSOS } from '../sistemas/primeiros-passos'
import { CartaoDoZappy, ResumoDosPassos, soltarFoco } from './passos-cartao'
import { useFluxoDosPassos } from './passos-fluxo'
import { lerJogo } from './passos-leitura'

export { CartaoDoZappy, RostoDoZappy } from './passos-cartao'
export {
  CartaoDosPassosNoMenu,
  FalaDosPassosNoMenu,
  ReverOsPrimeirosPassos,
  useLinhaDosPassos,
} from './passos-menu'
/**
 * Os primeiros passos e as dicas de primeira vez na HUD: confere o jogo, avança o tutorial,
 * dispara as dicas, manda o Zappy e o facho para o lugar e mostra o cartão do Zappy.
 */
export function PrimeirosPassos() {
  const { loja, plataforma, passos, voz, ler, vista, contextoDaDica, fecharAgora } =
    useFluxoDosPassos()
  const situacao = usePassos(passos, (s) => s.situacao)
  const indice = usePassos(passos, (s) => s.indice)
  const fase = usePassos(passos, (s) => s.fase)
  const aberta = usePassos(passos, (s) => s.aberta)
  const confirmandoPular = usePassos(passos, (s) => s.confirmandoPular)
  const atual = usePassos(passos, (s) => s.fila[0] ?? null)
  const falaDaDica = usePassos(passos, (s) => s.falaDaDica)
  const confirmandoDesligar = usePassos(passos, (s) => s.confirmandoDesligar)
  const noFim = useEstado((s) => s.painelAberto === PAINEL_DOS_PASSOS)
  const geladeiraNaObra = useEstado(
    (s) => s.salvamento.construcao.casa?.objetos.some((o) => o.id === 'geladeira') ?? false,
  )
  const geladeiraNaMorada = useCasaMorada(
    casaMoradaStore(loja, plataforma),
    (c) => c.house?.instances.some((i) => i.behavior === 'objeto:geladeira') ?? false,
  )
  const geladeiraPosta = geladeiraNaObra || geladeiraNaMorada
  const recado = useRecado(passos)

  const mostrarPasso = vista.passo && aberta && situacao === 'andando'
  const mostrarDica = !mostrarPasso && vista.dica && atual !== null
  const falasDaDica =
    mostrarDica && atual && contextoDaDica.current?.id === atual.id
      ? DICAS[atual.id].falas(contextoDaDica.current.ctx)
      : []

  if (mostrarPasso) {
    const passo = PASSOS[indice]
    if (!passo) return null
    const contexto = {
      entrada: vista.entrada,
      nome: plataforma.perfil.primeiroNome.trim() || 'você',
      semente: vista.semente,
      falaDoMapa: voz.passos.mapa,
    }
    return (
      <>
        {noFim && passo.id === 'fim' ? <ResumoDosPassos geladeiraPosta={geladeiraPosta} /> : null}
        <CartaoDoZappy
          tipo="passos"
          capitulo={passo.capitulo}
          texto={
            confirmandoPular
              ? 'Tudo bem pular. Quando quiser, me chame no menu, em Primeiros passos.'
              : passo.fala(contexto)
          }
          recado={recado}
          fase={fase}
          tarefa={confirmandoPular ? undefined : passo.tarefa}
          entrada={vista.entrada}
          escolha={
            passo.escolha && !confirmandoPular && fase === 'fala'
              ? (o) => passos.getState().escolherObra(o, ler())
              : undefined
          }
          aoFechar={fecharAgora}
          rodape={
            confirmandoPular ? (
              <div className="arq-guia-botoes">
                <button
                  type="button"
                  className="arq-botao leve"
                  onClick={(e) => {
                    soltarFoco(e)
                    passos.getState().perguntarPular(false)
                  }}
                >
                  Continuar comigo
                </button>
                <button
                  type="button"
                  className="arq-botao"
                  onClick={(e) => {
                    soltarFoco(e)
                    passos.getState().pular()
                  }}
                >
                  Pular
                </button>
              </div>
            ) : passo.id === 'fim' ? null : (
              <div className="arq-guia-rodape">
                <button
                  type="button"
                  className="arq-guia-link"
                  onClick={(e) => {
                    soltarFoco(e)
                    passos.getState().perguntarPular(true)
                  }}
                >
                  Pular o tutorial
                </button>
                {vista.entrada === 'teclado' ? <small>Enter também fecha</small> : null}
              </div>
            )
          }
        />
      </>
    )
  }

  if (mostrarDica && atual && falasDaDica.length > 0) {
    const fala = falasDaDica[Math.min(falaDaDica, falasDaDica.length - 1)]
    return (
      <CartaoDoZappy
        tipo="dica"
        texto={
          confirmandoDesligar
            ? 'As dicas ficam desligadas. Dá para ligar de novo em Conforto e controles.'
            : (fala?.texto ?? '')
        }
        recado={recado}
        fase="fala"
        entrada={vista.entrada}
        aoFechar={fecharAgora}
        rodape={
          confirmandoDesligar ? (
            <div className="arq-guia-botoes">
              <button
                type="button"
                className="arq-botao leve"
                onClick={(e) => {
                  soltarFoco(e)
                  passos.getState().perguntarDesligar(false)
                }}
              >
                Continuar com as dicas
              </button>
              <button
                type="button"
                className="arq-botao"
                onClick={(e) => {
                  soltarFoco(e)
                  passos.getState().ligarDicas(false)
                }}
              >
                Desligar
              </button>
            </div>
          ) : (
            <div className="arq-guia-rodape">
              <span className="arq-guia-conta">
                <span className="arq-guia-pontos" aria-hidden="true">
                  {falasDaDica.map((f, i) => (
                    <i
                      key={f.texto}
                      className={i === falaDaDica ? 'agora' : i < falaDaDica ? 'vista' : undefined}
                    />
                  ))}
                </span>
                {`${Math.min(falaDaDica, falasDaDica.length - 1) + 1} de ${falasDaDica.length}`}
              </span>
              {atual.rever ? null : (
                <button
                  type="button"
                  className="arq-guia-link"
                  onClick={(e) => {
                    soltarFoco(e)
                    passos.getState().perguntarDesligar(true)
                  }}
                >
                  Desligar as dicas
                </button>
              )}
            </div>
          )
        }
      />
    )
  }
  return null
}

/**
 * Uma fala solta do jogo (o "Você colheu", a mochila cheia) com o cartão do Zappy na tela: entra
 * nele por alguns segundos, para os dois cartões não se cobrirem.
 */
function useRecado(passos: ReturnType<typeof lojaDosPassos>): string | null {
  const dica = useEstado((s) => s.dica)
  const naTela = usePassos(passos, (s) => s.tela.cartao)
  const [recado, setRecado] = useState<{ id: number; texto: string } | null>(null)
  useEffect(() => {
    if (!dica || !passos.getState().tela.cartao) return
    const restante = dica.expiraEm - Date.now()
    if (restante <= 0) {
      setRecado(null)
      return
    }
    setRecado(dica)
    const t = setTimeout(() => setRecado((r) => (r?.id === dica.id ? null : r)), restante)
    return () => clearTimeout(t)
  }, [dica, passos])
  return naTela ? (recado?.texto ?? null) : null
}

/** Uma tarefa: as teclas desenhadas, o complemento e o que fazer. */
/**
 * Começa sozinho, se for a vez (`deveComecarSozinho`): ao abrir o jogo sem abertura e quando a
 * abertura da primeira vez fecha. Devolve se o tutorial está andando (aí ele faz as boas-vindas).
 */
export function comecarPassosSozinho(
  c: Pick<ContextoDoJogo, 'loja' | 'plataforma' | 'rastro' | 'controle'>,
  jogoNovo: boolean,
): boolean {
  const s = c.loja.getState()
  const passos = lojaDosPassos(c.loja, c.plataforma)
  if (passos.getState().situacao === 'andando') return true
  const vez = deveComecarSozinho({
    marca: lerMarcaDosPassos(c.plataforma.publico, c.plataforma.perfil.id),
    temGeladeira: Boolean(s.salvamento.projetos.geladeira),
    jogoNovo,
    somenteLeitura: s.acesso.somenteLeitura === true,
    visitando: s.visita !== null,
  })
  if (!vez) return false
  passos
    .getState()
    .comecar(lerJogo(s, passos.getState(), c.rastro, c.controle, false, Date.now()), 'continuar')
  return true
}
