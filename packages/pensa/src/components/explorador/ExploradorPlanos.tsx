import type { PensaProjectListItem } from '@sistemazero/core/pensa'
import {
  Botao,
  corDoExplorador,
  Janela,
  Ladrilho,
  Ouvir,
  Recado,
  Secao,
  Seguimento,
  Topo,
} from '@sistemazero/ui/creator-gallery-band-explorador'
import { EsperaDaGaleria } from '@sistemazero/ui/creator-gallery-band-explorador-galeria'
import {
  DoorOpen,
  Lightbulb,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
} from '@sistemazero/ui/creator-gallery-band-icones'
import { useId, useState } from 'react'
import { usePensaUi } from '../context'
import { usePensaHostChrome } from '../hostChrome'

/** Letras e números que a criança troca ao copiar o código de um amigo. */
const PARECIDAS = /[BD]/i
const PARECIDOS = /[O0]/i

/** O que a conta diz do plano, na frase da criança. */
export function andamentoDoPlano(item: PensaProjectListItem): string {
  if (item.project.paused) return 'Pausado por enquanto'
  if (item.lifecycle === 'defining') return 'O plano espera você conferir'
  if (item.lifecycle === 'completed') return 'Todos os passos prontos!'
  if (item.needsReview > 0)
    return item.needsReview === 1
      ? 'Um passo para conferir de novo'
      : `${item.needsReview} passos para conferir de novo`
  if (!item.totalMissions) return 'O plano está começando'
  return `Passo ${Math.min(item.completedMissions + 1, item.totalMissions)} de ${item.totalMissions}`
}

const amigos = (quantos: number) => (quantos === 1 ? 'Com 1 amigo' : `Com ${quantos} amigos`)

/**
 * "Meus planos de jogos" do Explorador (24/12/2026): a lista de sempre do planejador (fazendo e
 * guardados), o plano novo com o Zappy e a entrada no jogo de um amigo. O plano aberto é a tela de
 * sempre.
 */
export function ExploradorPlanos({
  projects,
  listState,
  onRetry,
  archived,
  onArchived,
  onOpen,
  onNew,
  onJoin,
  joinError,
  joinWrongCode,
  joining,
  onClearJoinError,
  onOpenBoards,
}: {
  projects: readonly PensaProjectListItem[]
  listState: 'loading' | 'ready' | 'failed'
  onRetry: () => void
  archived: boolean
  onArchived: (archived: boolean) => void
  onOpen: (projectId: string) => void
  onNew: () => void
  onJoin: (code: string) => void
  joinError: string | null
  /** O servidor respondeu que o código não vale (e não que a rede caiu). */
  joinWrongCode: boolean
  joining: boolean
  onClearJoinError: () => void
  onOpenBoards?: (() => void) | undefined
}) {
  const { adapter, readOnly } = usePensaUi()
  const chrome = usePensaHostChrome()
  const [codigo, setCodigo] = useState('')
  const [desligado, setDesligado] = useState(false)
  const campo = useId()
  const comZappy = adapter.aiAllowed !== false
  const voltar = onOpenBoards
    ? { rotulo: 'Voltar para Minhas ideias', aoVoltar: onOpenBoards }
    : null
  const titulo = 'Meus planos de jogos'
  const estilo = { 'data-xg-galeria': 'pensa', style: corDoExplorador('laranja') }

  if (desligado) {
    const quem = adapter.aiOff === 'escola' ? 'da sua escola' : 'da sua família'
    const frase = `É um combinado ${quem}. Você continua fazendo suas ideias com desenho e escrita.`
    const criar = chrome?.back
    return (
      <div className="xg" {...estilo}>
        <Topo
          titulo={titulo}
          fala={['A conversa com o Zappy está desligada.', frase]}
          voltar={{ rotulo: `Voltar para ${titulo}`, aoVoltar: () => setDesligado(false) }}
          focar
        />
        <Recado titulo="A conversa com o Zappy está desligada." frase={frase} pose="sleeping">
          {onOpenBoards ? (
            <Botao cor="amarelo" grande icone={Lightbulb} onClick={onOpenBoards}>
              Fazer uma ideia
            </Botao>
          ) : null}
          {criar ? (
            <Botao cor="branco" grande icone={Sparkles} onClick={criar.onNavigate}>
              {criar.label}
            </Botao>
          ) : null}
        </Recado>
      </div>
    )
  }

  if (listState === 'loading') return <EsperaDaGaleria ferramenta="pensa" />
  if (listState === 'failed')
    return (
      <div className="xg" {...estilo}>
        <Topo
          titulo={titulo}
          fala={[titulo, 'Seus planos não vieram agora.', 'Eles continuam guardados.']}
          voltar={voltar}
        />
        <Recado
          titulo="Seus planos não vieram agora."
          frase="Eles continuam guardados."
          pose="thinking"
          alerta
        >
          <Botao cor="laranja" grande icone={RefreshCw} onClick={onRetry}>
            Tentar de novo
          </Botao>
        </Recado>
      </div>
    )

  const podePlanejar = comZappy || adapter.aiOff !== undefined
  const vazio = archived
    ? 'Nenhum plano guardado. No “⋯” de um plano aberto, dá para guardar.'
    : podePlanejar
      ? 'Você ainda não tem um plano. Comece um aqui embaixo!'
      : 'Você ainda não tem um plano. Dá para entrar no jogo de um amigo.'
  const dica = PARECIDAS.test(codigo)
    ? 'Olhe com calma: B e D são parecidos!'
    : PARECIDOS.test(codigo)
      ? 'Olhe com calma: a letra O e o zero são parecidos!'
      : null

  return (
    <div className="xg" {...estilo}>
      <Topo
        titulo={titulo}
        fala={[
          titulo,
          ...(projects.length ? [] : [vazio]),
          ...(podePlanejar
            ? ['Um plano meu.', 'O Zappy pergunta e você responde, um passo por vez.']
            : []),
          'Entrar no jogo de um amigo.',
        ]}
        voltar={voltar}
        direita={
          <Seguimento
            rotulo="Mostrar"
            opcoes={[
              ['fazendo', 'Fazendo'],
              ['guardados', 'Guardados'],
            ]}
            valor={archived ? 'guardados' : 'fazendo'}
            aoMudar={(valor) => onArchived(valor === 'guardados')}
          />
        }
        focar
      />
      {projects.length ? (
        <ul className="xg-lista">
          {projects.map((item) => {
            const andamento = andamentoDoPlano(item)
            return (
              <li key={item.project.id} className="fx-carta xg-plano">
                <Ladrilho icone={Lightbulb} cor="laranja" tamanho="g" />
                <div>
                  <h2 className="sz-display">{item.project.name}</h2>
                  <p className="xg-mudo">{andamento}</p>
                </div>
                {item.memberCount > 0 ? (
                  <span className="xg-pilula" data-tom="rosa">
                    {amigos(item.memberCount)}
                  </span>
                ) : null}
                <Ouvir
                  textos={[item.project.name, andamento]}
                  rotulo={`Ouvir ${item.project.name}`}
                  textoLivre
                  redondo
                />
                <Botao
                  cor="laranja"
                  icone={Play}
                  aria-label={`${item.lifecycle === 'defining' ? 'Conferir' : 'Continuar'} ${item.project.name}`}
                  onClick={() => onOpen(item.project.id)}
                >
                  {item.lifecycle === 'defining' ? 'Conferir' : 'Continuar'}
                </Botao>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="fx-carta xg-aviso-fixo">{vazio}</p>
      )}
      {archived ? null : (
        <Secao titulo="Planejar outro">
          <div className="xg-dois">
            {podePlanejar ? (
              <section className="fx-hero xg-planejar">
                <Ladrilho icone={Plus} cor="branco" />
                <h2 className="sz-display">Um plano meu</h2>
                <p>O Zappy pergunta e você responde, um passo por vez.</p>
                <Botao
                  cor="amarelo"
                  grande
                  icone={Lightbulb}
                  disabled={readOnly}
                  onClick={() => (comZappy ? onNew() : setDesligado(true))}
                >
                  Começar
                </Botao>
              </section>
            ) : null}
            <form
              className="fx-carta xg-planejar"
              onSubmit={(event) => {
                event.preventDefault()
                if (codigo.trim()) onJoin(codigo.trim())
              }}
            >
              <Ladrilho icone={Users} cor="rosa" />
              <h2 className="sz-display">Entrar no jogo de um amigo</h2>
              <label htmlFor={campo}>Escreva o código que o amigo passou</label>
              <div className="xg-linha">
                <div className="xg-campo">
                  <input
                    id={campo}
                    value={codigo}
                    placeholder="ABC 123"
                    autoComplete="off"
                    onChange={(event) => setCodigo(event.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="fx-botao"
                  style={corDoExplorador('rosa')}
                  disabled={joining || readOnly || !codigo.trim()}
                >
                  <DoorOpen className="size-6" strokeWidth={2.6} aria-hidden />
                  Entrar
                </button>
              </div>
            </form>
          </div>
        </Secao>
      )}
      {joinError ? (
        <Janela
          pose="thinking"
          titulo={
            joinWrongCode ? 'Esse código não abre nenhum jogo.' : 'Não deu para entrar agora.'
          }
          frase={joinWrongCode ? 'Confira as letras com o seu amigo e tente de novo.' : joinError}
          aoFechar={onClearJoinError}
          acoes={
            <Botao
              cor="laranja"
              cheio
              icone={RefreshCw}
              onClick={() => {
                onClearJoinError()
                requestAnimationFrame(() => document.getElementById(campo)?.focus())
              }}
            >
              Tentar de novo
            </Botao>
          }
        >
          {joinWrongCode ? (
            <div className="xg-codigo">
              <span className="xg-rotulo">O código</span>
              <strong className="sz-display">{codigo}</strong>
              {dica ? (
                <p className="xg-erro">
                  <Lightbulb className="size-7" strokeWidth={2.6} aria-hidden />
                  <span>{dica}</span>
                  <Ouvir textos={[dica]} rotulo="Ouvir a dica" redondo />
                </p>
              ) : null}
            </div>
          ) : null}
        </Janela>
      ) : null}
    </div>
  )
}
