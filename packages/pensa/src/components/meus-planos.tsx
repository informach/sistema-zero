import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaProjectListItem } from '@sistemazero/core/pensa'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import {
  Botao,
  Campo,
  Cartao,
  desde,
  Filtro,
  Foto,
  Grade,
  Ladrilho,
  Lembrete,
  Linha,
  Lista,
  Progresso,
  Quando,
  Recado,
  Selo,
  Voltar,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import {
  AltoDaGaleria,
  Dizer,
  EsperaDaGaleria,
  frasesDaGaleria,
  JanelaDoZappy,
  VoltarDaPlataforma,
} from '@sistemazero/ui/kids/galeria'
import { ArrowLeft, DoorOpen, Lightbulb, Play, Plus, Users } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import { usePensaUi } from './context'
import { usePensaHostChrome } from './hostChrome'
import { CreditsChip } from './ui'

const TITULO = 'Meus planos de jogos'
const DESLIGADA = 'A conversa com o Zappy está desligada'
const NAO_VIERAM = 'Seus planos não vieram agora'
const CONTINUAM = 'Eles continuam guardados.'

/** Em que ponto o plano está, na frase da faixa. */
export function andamentoDoPlano(item: PensaProjectListItem, crianca: boolean): string {
  const { completedMissions: prontas, totalMissions: total, needsReview, lifecycle } = item
  if (item.project.paused) return 'Pausado por enquanto'
  if (lifecycle === 'defining') return 'O plano espera você conferir'
  if (lifecycle === 'completed')
    return crianca ? 'Todos os passos prontos!' : 'Todas as missões prontas'
  if (needsReview > 0) {
    if (needsReview === 1) return `${crianca ? 'Um passo' : 'Uma missão'} para conferir de novo`
    return `${needsReview} ${crianca ? 'passos' : 'missões'} para conferir de novo`
  }
  if (!total) return 'O plano está começando'
  return crianca
    ? `Passo ${Math.min(prontas + 1, total)} de ${total}`
    : `${prontas} de ${total} missões prontas`
}

/** Com quem o plano é feito. */
function equipe(amigos: number, crianca: boolean): string {
  if (!crianca) return `Em equipe, ${amigos + 1} pessoas`
  return amigos === 1 ? 'Com 1 amigo' : `Com ${amigos} amigos`
}

/** As letras e os números que se trocam ao copiar o código de um amigo. */
function dicaDoCodigo(codigo: string): string | null {
  if (/[BD]/i.test(codigo)) return 'Olhe com calma: B e D são parecidos!'
  if (/[O0]/i.test(codigo)) return 'Olhe com calma: a letra O e o zero são parecidos!'
  return null
}

export interface PropsDosPlanos {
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
}

/**
 * "Meus planos de jogos" nas faixas que planejam: os que estão sendo feitos e os guardados, começar
 * um com o Zappy e entrar no de um amigo.
 */
export function MeusPlanos({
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
}: PropsDosPlanos) {
  const { adapter, readOnly, copy } = usePensaUi()
  const chrome = usePensaHostChrome()
  const faixa: AgeBand = useCreatorPresentation()?.band ?? 'realizador'
  const crianca = !desde(faixa, 'construtor')
  const [codigo, setCodigo] = useState('')
  const [semZappy, setSemZappy] = useState(false)
  const caixa = useRef<HTMLInputElement>(null)
  const comZappy = adapter.aiAllowed !== false
  // Quem teria o Zappy pela idade vê por que ele não está.
  const planeja = comZappy || (crianca && adapter.aiOff !== undefined)

  const voltar = onOpenBoards ? (
    <Voltar
      como="button"
      rotulo={`Voltar para ${frasesDaGaleria('pensa').titulo}`}
      onClick={onOpenBoards}
    />
  ) : (
    <VoltarDaPlataforma alto={chrome} />
  )
  const pagina = (
    frases: readonly (string | null | false)[],
    miolo: ReactNode,
    outroVoltar: ReactNode = voltar,
  ) => (
    <div className="kz-galeria" data-ferramenta="pensa" data-band={faixa}>
      <AltoDaGaleria
        ferramenta="pensa"
        faixa={faixa}
        titulo={TITULO}
        frases={frases}
        voltar={outroVoltar}
        acoes={crianca ? null : <CreditsChip />}
        apoios={<CreatorPresentationControls so="apoios" />}
        focar
      />
      {miolo}
    </div>
  )

  if (semZappy) {
    const frase = `É um combinado ${adapter.aiOff === 'escola' ? 'da sua escola' : 'da sua família'}. Você continua fazendo suas ideias com desenho e escrita.`
    return pagina(
      [DESLIGADA, frase],
      <Recado
        daPagina
        titulo={DESLIGADA}
        figura={<ZappyDaCasa jeito="sleeping" />}
        ouvir={<Dizer frases={[DESLIGADA, frase]} rotulo="Ouvir o recado" />}
        acoes={
          <>
            {onOpenBoards ? (
              <Botao papel="seguir" grande icone={Lightbulb} onClick={onOpenBoards}>
                Fazer uma ideia
              </Botao>
            ) : null}
            {chrome?.back ? (
              <Botao papel="outro" grande icone={ArrowLeft} onClick={chrome.back.onNavigate}>
                {chrome.back.label}
              </Botao>
            ) : null}
          </>
        }
      >
        {frase}
      </Recado>,
      <Voltar como="button" rotulo={`Voltar para ${TITULO}`} onClick={() => setSemZappy(false)} />,
    )
  }

  if (listState === 'loading') return <EsperaDaGaleria ferramenta="pensa" faixa={faixa} />
  if (listState === 'failed')
    return pagina(
      [NAO_VIERAM, CONTINUAM],
      <Recado
        daPagina
        falha
        titulo={NAO_VIERAM}
        figura={<ZappyDaCasa jeito="thinking" />}
        ouvir={<Dizer frases={[NAO_VIERAM, CONTINUAM]} rotulo="Ouvir o recado" />}
        acoes={
          <Botao papel="denovo" grande onClick={onRetry}>
            Tentar de novo
          </Botao>
        }
      >
        {CONTINUAM}
      </Recado>,
    )

  const [semPlanos, porOnde] = archived
    ? ['Nenhum plano guardado', 'No “⋯” de um plano aberto, dá para guardar.']
    : planeja
      ? [
          crianca ? 'Você ainda não tem um plano' : 'Você ainda não tem jogos em andamento',
          'Comece um aqui embaixo!',
        ]
      : onOpenBoards && !crianca
        ? ['Você ainda não tem jogos em andamento', 'Para começar uma ideia, abra os seus quadros.']
        : ['Você ainda não tem um plano', 'Dá para entrar no jogo de um amigo.']
  const novo = crianca
    ? {
        nome: 'Um plano meu',
        frase: 'O Zappy pergunta e você responde, um passo por vez.',
        botao: 'Começar',
      }
    : {
        nome: 'Nova ideia de jogo',
        frase: 'Conte o jogo para o Zappy. Ele monta o plano das missões com você.',
        botao: 'Começar um jogo',
      }
  const naoAbriu = joinWrongCode ? 'Este código não abriu um projeto.' : joinError
  const dica = dicaDoCodigo(codigo)

  return (
    <>
      {pagina(
        [
          ...(projects.length ? [] : [semPlanos, porOnde]),
          !archived && planeja && novo.nome,
          !archived && planeja && novo.frase,
          !archived && 'Entrar no jogo de um amigo',
        ],
        <>
          <Filtro
            rotulo="Mostrar"
            opcoes={[
              { id: 'fazendo', nome: 'Fazendo' },
              { id: 'guardados', nome: 'Guardados' },
            ]}
            aberta={archived ? 'guardados' : 'fazendo'}
            onAbrir={(qual) => onArchived(qual === 'guardados')}
          />
          {projects.length ? (
            <Lista juntas>
              {projects.map((item, i) => {
                const { project, totalMissions: total, completedMissions: prontas } = item
                const botao = item.lifecycle === 'defining' ? 'Conferir o plano' : 'Continuar'
                return (
                  <Linha
                    key={project.id}
                    className="pz-plano"
                    figura={<Foto src={null} icone={Lightbulb} />}
                    nome={project.name}
                    frase={
                      crianca ? (
                        andamentoDoPlano(item, crianca)
                      ) : (
                        <>
                          {andamentoDoPlano(item, crianca)}
                          <Quando de={project.updatedAt} antes=" · mudou " />
                          {item.summary ? (
                            <span className="pz-plano__resumo">{item.summary}</span>
                          ) : null}
                        </>
                      )
                    }
                    lado={
                      <>
                        {item.memberCount > 0 ? (
                          <Selo icone={Users}>{equipe(item.memberCount, crianca)}</Selo>
                        ) : null}
                        {total ? (
                          <Progresso
                            feito={prontas}
                            total={total}
                            rotulo={`${prontas} de ${total} missões prontas`}
                            cor="laranja"
                            className="pz-plano__barra"
                          />
                        ) : null}
                        <Botao
                          papel={i || archived ? 'outro' : 'seguir'}
                          icone={Play}
                          aria-label={`${botao} ${project.name}`}
                          onClick={() => onOpen(project.id)}
                        >
                          {botao}
                        </Botao>
                      </>
                    }
                  />
                )
              })}
            </Lista>
          ) : (
            <Recado
              daPagina
              titulo={semPlanos}
              figura={<ZappyDaCasa jeito="happy" />}
              ouvir={<Dizer frases={[semPlanos, porOnde]} rotulo="Ouvir o recado" />}
              acoes={
                !archived && !planeja && !crianca && onOpenBoards ? (
                  <Botao papel="seguir" grande icone={Lightbulb} onClick={onOpenBoards}>
                    Meus quadros de ideias
                  </Botao>
                ) : undefined
              }
            >
              {porOnde}
            </Recado>
          )}
          {archived ? null : (
            <Grade colunas={planeja ? 2 : 1} noTablet={1}>
              {planeja ? (
                <li>
                  <Cartao className="pz-planejar">
                    <div className="kz-linha">
                      <Ladrilho icone={Plus} cor="laranja" />
                      <h2 className="kz-nome">{novo.nome}</h2>
                    </div>
                    <p className="kz-apoio">{novo.frase}</p>
                    <Botao
                      papel="outro"
                      icone={Lightbulb}
                      disabled={readOnly}
                      title={readOnly ? copy.readOnlyHint : undefined}
                      onClick={() => (comZappy ? onNew() : setSemZappy(true))}
                    >
                      {novo.botao}
                    </Botao>
                  </Cartao>
                </li>
              ) : null}
              <li>
                <Cartao
                  como="form"
                  className="pz-planejar"
                  onSubmit={(evento) => {
                    evento.preventDefault()
                    if (codigo.trim()) onJoin(codigo.trim())
                  }}
                >
                  <div className="kz-linha">
                    <Ladrilho icone={Users} cor="rosa" />
                    <h2 className="kz-nome">Entrar no jogo de um amigo</h2>
                  </div>
                  <Campo
                    ref={caixa}
                    rotulo={crianca ? 'Escreva o código que o amigo passou' : 'Código do jogo'}
                    placeholder={crianca ? 'ABC 123' : 'ZAP-ABC123'}
                    autoComplete="off"
                    value={codigo}
                    erro={!crianca && joinError ? naoAbriu : undefined}
                    onChange={(evento) => {
                      setCodigo(evento.target.value)
                      if (joinError) onClearJoinError()
                    }}
                    lado={
                      <Botao
                        papel="outro"
                        type="submit"
                        icone={DoorOpen}
                        ocupado={joining ? 'Entrando' : undefined}
                        disabled={readOnly || !codigo.trim()}
                      >
                        Entrar
                      </Botao>
                    }
                  />
                </Cartao>
              </li>
            </Grade>
          )}
        </>,
      )}
      {crianca && joinError ? (
        <JanelaDoZappy
          alerta
          titulo={joinWrongCode ? 'Esse código não abre nenhum jogo' : 'Não deu para entrar agora'}
          frase={joinWrongCode ? 'Confira as letras com o seu amigo e tente de novo.' : joinError}
          onFechar={onClearJoinError}
          acoes={
            <Botao
              papel="denovo"
              grande
              onClick={() => {
                onClearJoinError()
                requestAnimationFrame(() => caixa.current?.focus())
              }}
            >
              Tentar de novo
            </Botao>
          }
        >
          {joinWrongCode ? (
            <>
              <p className="pz-codigo">
                <span className="kz-apoio">O código</span>
                <strong className="kz-titulo">{codigo}</strong>
              </p>
              {dica ? (
                <Lembrete icone={Lightbulb} ouvir={<Dizer frases={[dica]} rotulo="Ouvir a dica" />}>
                  {dica}
                </Lembrete>
              ) : null}
            </>
          ) : null}
        </JanelaDoZappy>
      ) : null}
    </>
  )
}
