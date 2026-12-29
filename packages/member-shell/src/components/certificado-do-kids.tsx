'use client'

import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Diploma,
  desde,
  FamiliaDaCasa,
  Figura,
  Ladrilho,
  Recado,
  useChamarAdulto,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Download, Lock } from 'lucide-react'
import { useLessonPlayer } from './lesson-player-context'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/** Em que pé está o certificado: quem decide é o bloco, que lê o servidor. */
export type SituacaoDoCertificado =
  | 'pronto'
  | 'trancado'
  | 'sem-nome'
  | 'cancelado'
  | 'falhou'
  | 'previa'

const PRONTO = 'Seu certificado está pronto!'
const QUANTAS = 'Pode baixar quantas vezes quiser.'

/**
 * O certificado dentro da aula, nas sete faixas. A Faísca vê a festa e o botão; as outras veem o
 * diploma com o nome e o curso. Sem o nome confirmado, quem resolve é um adulto: até o Explorador a
 * própria tela chama, e o Realizador confirma sozinho.
 */
export function CertificadoDoKids({
  situacao,
  titulo,
  numero,
  falha,
  baixando,
  parado = false,
  onBaixar,
  onDeNovo,
}: {
  situacao: SituacaoDoCertificado
  /** O nome que a autoria deu ao certificado. */
  titulo?: string
  numero: string | null
  /** Por que não deu, em português. */
  falha: string | null
  baixando: boolean
  /** A sessão mudou: só a página nova resolve. */
  parado?: boolean
  onBaixar: () => void
  /** Pede de novo, depois da falha ou do nome confirmado. */
  onDeNovo: () => void
}) {
  const player = useLessonPlayer()
  const chamarAdulto = useChamarAdulto()
  const faixa = player?.creatorBand ?? 'construtor'
  const crianca = !desde(faixa, 'construtor')
  const ouvir = (...textos: string[]) => <ZappyOuvirButton compacto textos={textos} />
  const deNovo = (
    <Botao papel="denovo" ocupado={baixando && 'Conferindo'} disabled={parado} onClick={onDeNovo}>
      Tentar de novo
    </Botao>
  )
  const diploma = (apagado = false) => (
    <Diploma
      titulo={titulo}
      nome={player?.doCurso?.aluno}
      curso={player?.doCurso?.titulo}
      numero={numero}
      apagado={apagado}
    />
  )

  if (situacao === 'previa')
    return (
      <Recado
        titulo={titulo ?? 'Certificado de conclusão'}
        figura={diploma()}
        figuraEhZappy={false}
      >
        Prévia do certificado. A equipe não emite certificados como aluno nesta consulta.
      </Recado>
    )
  if (situacao === 'falhou') {
    const nome = 'Não deu para ver o certificado'
    return (
      <Recado
        falha
        titulo={nome}
        figura={<ZappyDaCasa jeito="thinking" />}
        ouvir={ouvir(`${nome}.`)}
        acoes={parado ? null : deNovo}
      >
        {falha}
      </Recado>
    )
  }
  if (situacao === 'cancelado')
    return (
      <Recado
        titulo="Este certificado não vale mais"
        figura={diploma(true)}
        figuraEhZappy={false}
        ouvir={ouvir('Este certificado não vale mais.')}
      >
        Ele foi cancelado e não dá para baixar. Se tiver dúvida, fale com a equipe.
      </Recado>
    )
  if (situacao === 'sem-nome') {
    const nome = 'Falta confirmar o seu nome'
    const frase = crianca
      ? 'Um adulto confere o seu nome e o certificado fica pronto.'
      : faixa === 'realizador'
        ? 'Abra Família e confirme o seu nome completo e o apelido público. Depois, o certificado fica pronto.'
        : 'Peça ao responsável para abrir Família e confirmar o seu nome completo e o apelido público. Depois, o certificado fica pronto.'
    return (
      <Recado
        titulo={nome}
        figura={<FamiliaDaCasa cena="premio" />}
        figuraEhZappy={false}
        ouvir={ouvir(`${nome}.`, frase)}
        acoes={
          <>
            {crianca ? chamarAdulto?.({}) : null}
            {deNovo}
          </>
        }
      >
        {frase}
      </Recado>
    )
  }
  if (situacao === 'trancado') {
    const nome = 'O certificado ainda não abriu'
    const frase = 'Conclua as aulas de antes e seu certificado aparece aqui!'
    return (
      <Recado
        titulo={nome}
        figura={
          <div className="relative">
            {diploma(true)}
            <Ladrilho
              icone={Lock}
              cor="noite"
              className="absolute -right-3 -bottom-3 [--kz-lado:var(--fx-toque-g)]"
            />
          </div>
        }
        figuraEhZappy={false}
        ouvir={ouvir(`${nome}.`, frase)}
      >
        {frase}
      </Recado>
    )
  }
  const naFaisca = faixa === 'faisca'
  return (
    <Cartao
      como="section"
      className="flex flex-col items-center gap-[calc(var(--fx-vao)*0.7)] p-[calc(var(--fx-vao)*1.1)] text-center"
    >
      {naFaisca ? <FamiliaDaCasa cena="premio" /> : null}
      <div className="kz-linha flex-wrap justify-center">
        {naFaisca ? null : (
          <Figura>
            <ZappyDaCasa jeito="celebrating" />
          </Figura>
        )}
        <div className={naFaisca ? undefined : 'min-w-0 text-start max-sm:text-center'}>
          <h2 className="kz-secao m-0">{PRONTO}</h2>
          <p className="kz-apoio m-0">{QUANTAS}</p>
        </div>
        {ouvir(PRONTO, QUANTAS)}
      </div>
      {naFaisca ? null : diploma()}
      <Botao
        papel="seguir"
        icone={Download}
        grande={crianca}
        ocupado={baixando && 'Baixando'}
        onClick={onBaixar}
      >
        Baixar certificado (PDF)
      </Botao>
      {falha ? <AvisoDeFalha>{falha}</AvisoDeFalha> : null}
    </Cartao>
  )
}
