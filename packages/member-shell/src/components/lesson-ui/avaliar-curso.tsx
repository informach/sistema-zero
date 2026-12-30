'use client'

import {
  AvisoDeFalha,
  Botao,
  Campo,
  type CorDeFuncao,
  desde,
  Escolhas,
  Estrelas,
  FamiliaDaCasa,
  Foto,
  Janela,
  NotaEmEstrelas,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Frown,
  Gamepad2,
  Laugh,
  Lightbulb,
  Link as LinkIcon,
  type LucideIcon,
  Meh,
  Play,
  Puzzle,
  Route,
  Send,
  Share2,
  Smile,
} from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { copiar } from '../../lib/copiar'
import type {
  CourseFeedbackAnswer,
  CourseFeedbackAnswers,
  CourseFeedbackQuestionKey,
} from '../../lib/types'
import { useLessonPlayer } from '../lesson-player-context'
import { UserAvatar } from '../user-avatar'
import { VoiceInputButton } from '../voice-input/voice-input-button'
import { ZappyOuvirButton } from '../zappy-ouvir-button'

/** As seis perguntas do fim. As chaves são as do members (`domain/rating`). */
export const PERGUNTAS_DO_CURSO: readonly { key: CourseFeedbackQuestionKey; label: string }[] = [
  { key: 'importantInfo', label: 'Você está aprendendo coisas importantes?' },
  { key: 'clearExplanations', label: 'As explicações são fáceis de entender?' },
  { key: 'engagingInstructor', label: 'Os vídeos são divertidos de assistir?' },
  { key: 'enoughPractice', label: 'Dá para praticar bastante o que você aprende?' },
  { key: 'meetsExpectations', label: 'O curso é do jeito que você esperava?' },
  { key: 'knowledgeable', label: 'Quem ensina entende do assunto?' },
]

export const RESPOSTAS_DO_CURSO: readonly { value: CourseFeedbackAnswer; label: string }[] = [
  { value: 'yes', label: 'Sim' },
  { value: 'no', label: 'Não' },
  { value: 'unsure', label: 'Não sei' },
]

/** O que a nota quer dizer, do Construtor em diante. */
export function fraseDaNota(nota: number): string {
  if (nota <= 1.5) return 'Poxa, não curti'
  if (nota <= 2.5) return 'Podia ser melhor'
  if (nota <= 3.5) return 'Foi ok'
  if (nota <= 4.5) return 'Gostei bastante!'
  return 'Amei demais!'
}

/** A palavra de cada estrela no Explorador: a criança lê o que a nota quer dizer. */
const PALAVRAS = ['Não gostei', 'Mais ou menos', 'Legal', 'Muito legal!', 'Adorei!'] as const

/** Os três rostos da Faísca, e a nota que cada um guarda. */
const ROSTOS: readonly { nota: number; texto: string; icone: LucideIcon; cor: CorDeFuncao }[] = [
  { nota: 5, texto: 'Gostei muito', icone: Laugh, cor: 'verde' },
  { nota: 3, texto: 'Gostei um pouco', icone: Meh, cor: 'amarelo' },
  { nota: 1, texto: 'Não gostei', icone: Frown, cor: 'cinza' },
]

const PORQUES: readonly { texto: string; icone: LucideIcon; cor: CorDeFuncao }[] = [
  { texto: 'Foi divertido', icone: Smile, cor: 'laranja' },
  { texto: 'Aprendi uma coisa nova', icone: Lightbulb, cor: 'azul' },
  { texto: 'Gostei do meu jogo', icone: Gamepad2, cor: 'verde' },
  { texto: 'Teve uma parte difícil', icone: Puzzle, cor: 'roxo' },
]

/** O comentário que a equipe lê: as respostas tocadas e o que a criança contou. */
export function comentarioDaAvaliacao(porques: readonly string[], livre: string): string {
  const tocadas = porques.length ? `${porques.join('. ')}.` : ''
  return [tocadas, livre.trim()].filter(Boolean).join(' ')
}

const TITULO = 'O que você achou deste curso?'
const POR_QUE = 'Por que você deu essas estrelas?'
const MAIS = 'Conte mais pra gente (se quiser)'
const VALEU = 'Valeu por ajudar a gente!'
const OPINIAO = 'Sua opinião deixa os cursos mais legais.'

type Passo = 'nota' | 'porque' | 'perguntas' | 'valeu' | 'link'

/** O que muda na avaliação, passo a passo. O que não vem continua como estava. */
export interface RespostaDaAvaliacao {
  rating?: number
  comment?: string
  answers?: CourseFeedbackAnswers
}

/**
 * A avaliação do curso nas sete faixas. A Faísca responde uma pergunta com um rosto; o Explorador dá
 * as estrelas e toca nos porquês; do Construtor em diante há o texto, seis perguntas e o caminho para
 * compartilhar. Cada passo já fica guardado: fechar no meio não perde nada.
 */
export function AvaliarCurso({
  curso,
  capa,
  nota,
  comentario,
  respostas,
  guardando,
  falha,
  quem,
  link,
  guardar,
  onFechar,
}: {
  curso: string
  capa: string | null
  /** 0: ainda sem nota. */
  nota: number
  comentario: string
  respostas: CourseFeedbackAnswers
  guardando: boolean
  /** Por que não guardou, em português. */
  falha: string | null
  quem: { name: string | null; age: number | null; avatarUrl: string | null }
  /** A página do curso, para compartilhar. `null` esconde o botão. */
  link: string | null
  /** Guarda o que já se sabe. `false`: não guardou, e a pessoa continua no passo. */
  guardar: (resposta: RespostaDaAvaliacao) => Promise<boolean>
  onFechar: () => void
}) {
  const player = useLessonPlayer()
  const faixa = player?.creatorBand ?? 'construtor'
  const [passo, setPasso] = useState<Passo>('nota')
  const id = useId()
  const [escolhida, setEscolhida] = useState(nota)
  const [porques, setPorques] = useState<readonly string[]>([])
  const [texto, setTexto] = useState(comentario)
  const [marcadas, setMarcadas] = useState(respostas)
  const [ouvindo, setOuvindo] = useState(false)
  const [copiado, setCopiado] = useState<boolean | null>(null)
  const avancar = async (resposta: RespostaDaAvaliacao, proximo: Passo) => {
    if (await guardar(resposta)) setPasso(proximo)
  }
  const presa = guardando || ouvindo
  const aviso = falha ? <AvisoDeFalha>{falha}</AvisoDeFalha> : null
  const caixa = (rotulo: ReactNode, linhas = 3) => (
    <Campo
      className="w-full text-start"
      id={`${id}-texto`}
      rotulo={rotulo}
      linhas={linhas}
      value={texto}
      maxLength={2000}
      disabled={guardando}
      onChange={(evento) => setTexto(evento.target.value)}
    />
  )
  const falar = (destaque = false) =>
    player?.voiceInput === true ? (
      <VoiceInputButton
        viewerId={player.viewerId}
        context={curso}
        value={texto}
        maxLength={2000}
        onChange={setTexto}
        onSpoken={() => {}}
        onBusyChange={setOuvindo}
        textareaId={`${id}-texto`}
        disabled={guardando}
        {...(destaque ? { label: 'Quero contar falando', destaque } : {})}
      />
    ) : null
  const doCurso = (
    <p className="kz-linha">
      <Foto src={capa} className="aspect-video w-2/5 max-w-40 flex-none" />
      <b className="kz-nome">{curso}</b>
    </p>
  )

  if (passo === 'nota' && faixa === 'faisca')
    return (
      <Janela
        key="rostos"
        largura="larga"
        aEsquerda={false}
        titulo="Você gostou deste curso?"
        figura={<ZappyDaCasa jeito="happy" />}
        ouvir={
          <ZappyOuvirButton
            compacto
            textos={['Você gostou deste curso?', ...ROSTOS.map((rosto) => `${rosto.texto}.`)]}
          />
        }
        presa={guardando}
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            <Botao
              papel="terminar"
              icone={Check}
              grande
              ocupado={guardando && 'Guardando'}
              disabled={presa || !escolhida}
              onClick={() => avancar({ rating: escolhida, comment: texto }, 'valeu')}
            >
              Pronto!
            </Botao>
            <Botao papel="outro" grande disabled={guardando} onClick={fechar}>
              Agora não
            </Botao>
          </>
        )}
      >
        <Escolhas
          rotulo="Você gostou deste curso"
          className="w-full"
          opcoes={ROSTOS.map(({ nota: valor, texto: nome, icone, cor }) => ({
            id: String(valor),
            texto: nome,
            figura: { icone, cor },
          }))}
          escolhidas={[String(escolhida)]}
          onEscolher={(valor) => setEscolhida(Number(valor))}
          desligada={guardando}
        />
        {/* A Faísca ainda não escreve: o que ela falou aparece escrito, para um adulto conferir. */}
        {texto ? caixa('O que você contou') : null}
        {falar(true)}
        {aviso}
      </Janela>
    )

  if (passo === 'nota') {
    const explorador = faixa === 'explorador'
    const palavra = PALAVRAS[Math.round(escolhida) - 1]
    return (
      <Janela
        key="nota"
        titulo={TITULO}
        ouvir={
          <ZappyOuvirButton
            compacto
            textos={[TITULO, ...(explorador && palavra ? [palavra] : [])]}
          />
        }
        presa={guardando}
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            {explorador ? (
              <Botao
                papel="seguir"
                icone={Play}
                grande
                ocupado={guardando && 'Guardando'}
                disabled={!escolhida}
                onClick={() => avancar({ rating: escolhida }, 'porque')}
              >
                Continuar
              </Botao>
            ) : null}
            <Botao papel="outro" grande disabled={guardando} onClick={fechar}>
              Agora não
            </Botao>
          </>
        )}
      >
        {doCurso}
        <NotaEmEstrelas
          nota={escolhida}
          palavras={explorador ? PALAVRAS : undefined}
          desligada={guardando}
          onEscolher={(valor) => {
            setEscolhida(valor)
            if (!explorador) void avancar({ rating: valor }, 'porque')
          }}
        />
        <p role="status" className="kz-nome">
          {explorador
            ? (palavra ?? 'Toque nas estrelas')
            : guardando
              ? 'Guardando…'
              : 'Toque nas estrelas para avaliar'}
        </p>
        {aviso}
      </Janela>
    )
  }

  if (passo === 'porque' && faixa === 'explorador') {
    const contado = comentarioDaAvaliacao(porques, texto)
    return (
      <Janela
        key="porques"
        largura="larga"
        titulo={POR_QUE}
        frase="Pode escolher mais de uma."
        ouvir={
          <ZappyOuvirButton
            compacto
            textos={[POR_QUE, 'Pode escolher mais de uma.', ...PORQUES.map((um) => um.texto)]}
          />
        }
        presa={guardando}
        onFechar={onFechar}
        acoes={
          <>
            <Botao papel="outro" grande disabled={presa} onClick={() => setPasso('valeu')}>
              Pular
            </Botao>
            <Botao
              papel="seguir"
              icone={Send}
              grande
              ocupado={guardando && 'Enviando'}
              disabled={presa || !contado}
              onClick={() => avancar({ comment: contado }, 'valeu')}
            >
              Enviar
            </Botao>
          </>
        }
      >
        <Escolhas
          rotulo="Por que você deu essas estrelas"
          emLinha
          opcoes={PORQUES.map(({ texto: nome, icone, cor }) => ({
            id: nome,
            texto: nome,
            figura: { icone, cor },
          }))}
          escolhidas={porques}
          onEscolher={(nome) =>
            setPorques((antes) =>
              antes.includes(nome) ? antes.filter((um) => um !== nome) : [...antes, nome],
            )
          }
          desligada={guardando}
        />
        {caixa('Quer contar mais? (opcional)', 2)}
        {falar()}
        {aviso}
      </Janela>
    )
  }

  if (passo === 'porque') {
    const frase = fraseDaNota(escolhida)
    return (
      <Janela
        key="porque"
        titulo={POR_QUE}
        ouvir={<ZappyOuvirButton compacto textos={[POR_QUE, 'Conte como foi este curso.']} />}
        presa={guardando}
        onFechar={onFechar}
        acoes={
          <>
            <Botao
              grande
              papel="seguir"
              icone={ArrowRight}
              iconeNoFim
              ocupado={guardando && 'Guardando'}
              onClick={() => avancar({ rating: escolhida, comment: texto }, 'perguntas')}
            >
              Guardar e continuar
            </Botao>
            <Botao
              grande
              papel="outro"
              icone={ArrowLeft}
              disabled={guardando}
              onClick={() => setPasso('nota')}
            >
              Voltar
            </Botao>
          </>
        }
      >
        <p role="status" className="kz-nome">
          {desde(faixa, 'arquiteto') ? frase.replace('!', '') : frase}
        </p>
        <NotaEmEstrelas nota={escolhida} desligada={guardando} onEscolher={setEscolhida} />
        {caixa('Conte como foi este curso')}
        {falar()}
        {aviso}
      </Janela>
    )
  }

  if (passo === 'perguntas')
    return (
      <Janela
        key="perguntas"
        largura="larga"
        titulo={MAIS}
        frase="São seis perguntas rápidas. Responda só as que quiser."
        ouvir={
          <ZappyOuvirButton
            compacto
            textos={['Conte mais pra gente, se quiser.', ...PERGUNTAS_DO_CURSO.map((p) => p.label)]}
          />
        }
        presa={guardando}
        onFechar={onFechar}
        acoes={
          <>
            <Botao grande papel="outro" disabled={guardando} onClick={() => setPasso('valeu')}>
              Pular
            </Botao>
            <Botao
              grande
              papel="seguir"
              icone={ArrowRight}
              iconeNoFim
              ocupado={guardando && 'Guardando'}
              onClick={() => avancar({ answers: marcadas }, 'valeu')}
            >
              Guardar e continuar
            </Botao>
          </>
        }
      >
        <ul className="kz-perguntas-rapidas">
          {PERGUNTAS_DO_CURSO.map(({ key, label }) => (
            <li key={key}>
              <span id={`${id}-${key}`}>{label}</span>
              <fieldset aria-labelledby={`${id}-${key}`}>
                {RESPOSTAS_DO_CURSO.map(({ value, label: resposta }) => (
                  <Botao
                    key={value}
                    papel="outro"
                    aria-pressed={marcadas[key] === value}
                    disabled={guardando}
                    onClick={() =>
                      setMarcadas((antes) => {
                        const { [key]: atual, ...outras } = antes
                        return atual === value ? outras : { ...outras, [key]: value }
                      })
                    }
                  >
                    {resposta}
                  </Botao>
                ))}
              </fieldset>
            </li>
          ))}
        </ul>
        {aviso}
      </Janela>
    )

  if (passo === 'link')
    return (
      <Janela
        key="link"
        titulo="Compartilhar este curso"
        ouvir={<ZappyOuvirButton compacto textos={['Compartilhar este curso.']} />}
        onFechar={onFechar}
      >
        {doCurso}
        <Campo
          readOnly
          className="w-full"
          rotulo={<span className="sr-only">Link da página do curso</span>}
          value={link ?? ''}
          onFocus={(evento) => evento.currentTarget.select()}
          lado={
            <Botao
              papel="seguir"
              icone={copiado ? Check : LinkIcon}
              onClick={async () => setCopiado(await copiar(link ?? ''))}
            >
              {copiado ? 'Copiado' : 'Copiar'}
            </Botao>
          }
        />
        <p role="status" className="kz-apoio empty:hidden">
          {copiado
            ? 'Link copiado!'
            : copiado === false
              ? 'Não foi possível copiar. Selecione o link e copie.'
              : null}
        </p>
      </Janela>
    )

  const pequenas = faixa === 'faisca' || faixa === 'explorador'
  return (
    <Janela
      key="valeu"
      titulo={VALEU}
      frase={pequenas ? OPINIAO : undefined}
      figura={pequenas ? <ZappyDaCasa jeito="celebrating" /> : <FamiliaDaCasa cena="premio" />}
      figuraEhZappy={pequenas}
      ouvir={<ZappyOuvirButton compacto textos={[VALEU, OPINIAO]} />}
      onFechar={onFechar}
      acoes={(fechar) =>
        faixa === 'faisca' ? (
          <Botao papel="seguir" icone={Play} grande onClick={fechar}>
            Continuar
          </Botao>
        ) : faixa === 'explorador' ? (
          <>
            <Botao papel="outro" grande onClick={fechar}>
              Fechar
            </Botao>
            <Botao como="a" papel="seguir" icone={Route} grande href="/trilhas">
              Voltar à trilha
            </Botao>
          </>
        ) : (
          <>
            {link ? (
              <Botao grande papel="outro" icone={Share2} onClick={() => setPasso('link')}>
                Compartilhar
              </Botao>
            ) : null}
            <Botao grande papel="terminar" icone={Check} onClick={fechar}>
              Guardar e sair
            </Botao>
          </>
        )
      }
    >
      {pequenas ? null : (
        <div className="kz-linha kz-avaliacao-resumo">
          <UserAvatar
            avatarUrl={quem.avatarUrl}
            firstName={quem.name}
            lastName={null}
            email={null}
            size="lg"
          />
          <div className="min-w-0">
            <p className="kz-linha flex-wrap">
              <b className="kz-nome">
                {quem.name ?? 'Criador'}
                {/* A pessoa adulta não vê a idade ao lado do nome. */}
                {quem.age != null && faixa !== 'realizador'
                  ? ` · ${quem.age} ${quem.age === 1 ? 'ano' : 'anos'}`
                  : null}
              </b>
              <Estrelas acesas={Math.round(escolhida)} total={5} />
            </p>
            {texto.trim() ? <p className="kz-apoio">{texto.trim()}</p> : null}
          </div>
        </div>
      )}
    </Janela>
  )
}
