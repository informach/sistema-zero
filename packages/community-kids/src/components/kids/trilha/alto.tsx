import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import { Desenho, Estrelas, Progresso } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Route } from 'lucide-react'
import { estrelasDoCurso } from '@/lib/faisca-stars'

// A frase curta pertence à edição do objetivo. Quando o texto publicado muda, o
// texto novo entra por inteiro, sem reaproveitar a chamada de outra edição.
const chamadas = new Map([
  [
    'Aprender os fundamentos em vídeo, praticar com dificuldade progressiva e revisar as decisões.',
    'Aprenda em vídeo, pratique e reveja suas decisões.',
  ],
  [
    'Criar os primeiros jogos com blocos de figura, sem precisar ler: o personagem anda, reage ao toque, repete, acende a luz e junta estrelas, no palco e na mesa 3D.',
    'Fazer o gato andar, pular e brincar.',
  ],
  [
    'Criar jogos curtos com uma regra e um final: planejar caminhos, repetir grupos de passos, contar pontos, decidir com uma pergunta, fazer personagens conversarem e usar a altura na mesa 3D.',
    'Jogos curtos, com uma regra e um final.',
  ],
  [
    'Programe um veículo lunar, teste uma rede e crie um jogo para sua turma.',
    'Programe uma missão, ligue a equipe e teste cada parte.',
  ],
  [
    'Organize uma feira de ciência, teste os sistemas da estação e crie um jogo de rotas.',
    'Organize dados, teste sistemas e compare soluções.',
  ],
  [
    'Programe um robô, investigue dados da horta e crie um painel de rega para a escola.',
    'Do sensor ao painel, teste e apresente sua solução.',
  ],
  [
    'Organize as inscrições de uma oficina, proteja os dados e teste uma agenda de atendimento.',
    'Organize inscrições, teste regras e crie uma agenda.',
  ],
])

function Objetivo({ texto }: { texto: string }) {
  const chamada = chamadas.get(texto)
  if (!chamada) return <p>{texto}</p>
  return (
    <details className="kz-trilha-objetivo">
      <summary>{chamada}</summary>
      <p>{texto}</p>
    </details>
  )
}

/** O bloco verde da trilha: de quem ela é, o nome (o título da página), o objetivo e o andamento. */
export function AltoDaTrilha({
  track,
  nome,
  rotulo,
  faixa,
}: {
  track: LearnerTrackView
  nome: string
  /** "Sua trilha" ou "Faixa Construtor". */
  rotulo: string
  faixa: AgeBand
}) {
  const conta = `${track.done} de ${track.total} ${track.total === 1 ? 'feito' : 'feitos'}`
  return (
    <section aria-label={`Trilha ${nome}`} className="kz-trilha-alto">
      <div className="kz-trilha-alto__texto">
        <span className="kz-trilha-alto__rotulo">
          <Desenho icone={Route} />
          {rotulo}
        </span>
        <div className="kz-trilha-alto__nome">
          <h1 className="kz-titulo">{nome}</h1>
          <ZappyOuvirButton textos={[`${nome}.`, track.objective ?? '']} />
        </div>
        {track.objective ? <Objetivo texto={track.objective} /> : null}
      </div>
      {track.total === 0 ? null : faixa === 'faisca' ? (
        <div className="kz-trilha-alto__conta" data-estrelas>
          <Estrelas acesas={estrelasDoCurso(track.done, track.total)} />
          <b>{conta}</b>
        </div>
      ) : (
        <div className="kz-trilha-alto__conta">
          <b aria-hidden>{conta}</b>
          <Progresso feito={track.done} total={track.total} rotulo={conta} cor="amarelo" />
        </div>
      )}
    </section>
  )
}
