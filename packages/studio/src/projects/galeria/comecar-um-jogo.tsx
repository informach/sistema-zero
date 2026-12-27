import { isStudioCreationRefusal } from '@sistemazero/core/studio/creation-refusal'
import {
  Balao,
  Botao,
  Escolhas,
  Foto,
  Janela,
  Linha,
  Lista,
  type OpcaoDaEscolha,
  useChamarAdulto,
  ZappyDaCasa,
} from '@sistemazero/ui/kids'
import { Dizer, EsperaCheia, JanelaDoNome, JanelaDoZappy } from '@sistemazero/ui/kids/galeria'
import { useExploradorHost } from '@sistemazero/ui/kids/galeria/host'
import type { TemaDeNome } from '@sistemazero/ui/kids/galeria/nomes'
import { ArrowLeft, ArrowRight, BookOpen, Check, Play, Plus, RefreshCw } from 'lucide-react'
import { type JSX, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ArteDoEstudio, arteDoEstudio } from './figuras'
import { type JogoPronto, jogosProntos } from './jogos-prontos'
import { NOME_DO_JOGO_NOVO, nomeLivre } from './nomes'

const VerRodando = lazy(async () => ({ default: (await import('./jogar')).VerRodando }))

type Palco = '2d' | '3d'
type JogoNovo =
  | { tipo: 'cena'; palco: Palco }
  | { tipo: 'motor'; extensao: string }
  | { tipo: 'pronto'; jogo: JogoPronto }

/** A janela em que a criança está: o lugar do jogo, os prontos para mudar ou os outros tipos. */
export type PassoDeComecar = 'onde' | 'prontos' | 'tipos'

const ONDE = 'Onde vai ser o seu jogo?'
const LUGARES = [
  ['2d', 'No palco', 'v-palco', 'Os personagens andam na tela'],
  ['3d', 'Na mesa 3D', 'm-mesa3d', 'Eles sobem, descem e voam'],
  ['outro', 'Outro jogo', 'd-fase', 'Pular, correr e juntar'],
] as const
type Lugar = (typeof LUGARES)[number][0]

const TIPOS = [
  ['game-2d', 'Jogo 2D', 'd-fase', 'Pular, correr e juntar moedas.', 'do Jogo 2D'],
  ['game-3d', 'Jogo 3D', 'm-carro', 'Correr, dirigir e voar em 3D.', 'do 3D'],
  ['world-3d', 'Mundo 3D', 'm-castelo', 'Um mundo inteiro para andar.', 'do mundo'],
] as const

const arteDoNovo = (novo: JogoNovo) =>
  novo.tipo === 'pronto'
    ? novo.jogo.arte
    : novo.tipo === 'motor'
      ? 'd-fase'
      : novo.palco === '3d'
        ? 'm-mesa3d'
        : 'v-palco'
const temaDoNovo = (novo: JogoNovo): TemaDeNome =>
  novo.tipo === 'motor' ? 'jogo' : novo.tipo === 'cena' && novo.palco === '3d' ? 'mesa' : 'palco'

export interface CriarUmJogo {
  /** A Cena Viva pode nascer aqui: o palco, a mesa 3D e os prontos. */
  cenaViva: boolean
  grantedBlockIds: readonly string[] | undefined
  /** Os motores que o Explorador já pode escolher em "Outros tipos de jogo". */
  motores: readonly string[]
  /** Os outros jogos da Faísca e o que o Explorador já ganhou nos cursos: a janela "Novo projeto". */
  outros: (() => void) | null
  /** `false` quando a conta ou o direito mudou no meio: a janela fecha sem dizer nada. */
  naCena: (palco: Palco, nome: string) => Promise<boolean>
  noMotor: (extensao: string, nome: string) => Promise<boolean>
  deUmPronto: (jogo: JogoPronto, nome: string) => Promise<boolean>
}

/**
 * Começar um jogo na Faísca e no Explorador, em janelas: onde vai ser, um pronto para mudar ou outro
 * tipo de jogo. Na Faísca ele nasce com o nome da escolha; no Explorador a criança dá o nome. A
 * gravação é de quem hospeda.
 */
export function ComecarUmJogo({
  faixa,
  passo,
  aoTrocar,
  criar,
  nomesEmUso,
  onFechar,
}: {
  faixa: 'faisca' | 'explorador'
  passo: PassoDeComecar
  aoTrocar: (passo: PassoDeComecar) => void
  criar: CriarUmJogo
  nomesEmUso: ReadonlySet<string>
  onFechar: () => void
}): JSX.Element {
  const faisca = faixa === 'faisca'
  const { cursos } = useExploradorHost()
  const chamarAdulto = useChamarAdulto()
  const [lugar, setLugar] = useState<Lugar>('2d')
  const prontos = useMemo(
    () => (criar.cenaViva ? jogosProntos(faixa, criar.grantedBlockIds) : []),
    [faixa, criar.cenaViva, criar.grantedBlockIds],
  )
  const [escolhido, setEscolhido] = useState(prontos[0]?.nome ?? '')
  const pronto = prontos.find(({ nome }) => nome === escolhido) ?? prontos[0]
  const [rodando, setRodando] = useState<JogoPronto | null>(null)
  const [novo, setNovo] = useState<JogoNovo | null>(null)
  const [estado, setEstado] = useState<'criando' | { nome: string; recusado: boolean } | null>(null)
  const montada = useRef(true)
  useEffect(() => {
    montada.current = true
    return () => {
      montada.current = false
    }
  }, [])

  const gravar = async (jogo: JogoNovo, nome: string) => {
    setNovo(jogo)
    setEstado('criando')
    try {
      const abriu =
        jogo.tipo === 'cena'
          ? await criar.naCena(jogo.palco, nome)
          : jogo.tipo === 'motor'
            ? await criar.noMotor(jogo.extensao, nome)
            : await criar.deUmPronto(jogo.jogo, nome)
      // O jogo criado abre: a espera fica na tela até o editor entrar no lugar da galeria.
      if (!abriu && montada.current) onFechar()
    } catch (erro) {
      if (montada.current) setEstado({ nome, recusado: isStudioCreationRefusal(erro) })
    }
  }
  /** Na Faísca o nome vem da escolha; no Explorador, a janela do nome. */
  const escolher = (jogo: JogoNovo) => {
    if (!faisca) setNovo(jogo)
    else {
      const nome =
        jogo.tipo === 'pronto' ? jogo.jogo.nome : NOME_DO_JOGO_NOVO[lugar === '3d' ? '3d' : '2d']
      void gravar(jogo, nomeLivre(nome, nomesEmUso))
    }
  }

  if (novo && estado)
    return estado === 'criando' ? (
      <EsperaCheia
        titulo="Criando o seu jogo"
        cor="azul"
        figura={<ArteDoEstudio nome={arteDoNovo(novo)} />}
        aoVoltar={onFechar}
      />
    ) : estado.recusado ? (
      <JanelaDoZappy
        titulo="Este jogo ainda não está liberado para você"
        frase="Chame um adulto para ajudar."
        alerta
        onFechar={onFechar}
        acoes={
          <>
            {chamarAdulto?.({})}
            <Botao
              papel="outro"
              grande
              onClick={() => {
                setEstado(null)
                setNovo(null)
              }}
            >
              Escolher outro
            </Botao>
          </>
        }
      />
    ) : (
      <JanelaDoZappy
        titulo="Não deu para criar o jogo agora"
        frase={`Confira a internet e tente de novo.${faisca ? '' : ' O nome que você escolheu ficou guardado.'}`}
        alerta
        onFechar={onFechar}
        acoes={(fechar) => (
          <>
            <Botao papel="denovo" grande onClick={() => void gravar(novo, estado.nome)}>
              Tentar de novo
            </Botao>
            <Botao papel="outro" grande onClick={fechar}>
              Agora não
            </Botao>
          </>
        )}
      />
    )
  if (novo)
    return (
      <JanelaDoNome
        ferramenta="estudio"
        comSugestoes
        titulo="Seu jogo novo"
        figura={<ArteDoEstudio nome={arteDoNovo(novo)} />}
        tema={temaDoNovo(novo)}
        primeiros={novo.tipo === 'pronto' ? [novo.jogo.nome] : undefined}
        usados={nomesEmUso}
        rotulo="Nome do jogo"
        botao="Criar e abrir"
        icone={Check}
        onFechar={() => setNovo(null)}
        onGuardar={(nome) => void gravar(novo, nome)}
      >
        {novo.tipo === 'cena' ? (
          <div className="kz-linha kz-no-meio">
            <b>Onde vai ser: {novo.palco === '2d' ? 'No palco' : 'Na mesa 3D'}</b>
            <Botao
              papel="outro"
              icone={RefreshCw}
              onClick={() => setNovo({ tipo: 'cena', palco: novo.palco === '2d' ? '3d' : '2d' })}
            >
              Trocar
            </Botao>
          </div>
        ) : null}
      </JanelaDoNome>
    )
  if (rodando)
    return (
      <Suspense fallback={null}>
        <VerRodando
          jogo={rodando}
          arte={arteDoEstudio(rodando.arte)}
          aoUsar={() => {
            setRodando(null)
            escolher({ tipo: 'pronto', jogo: rodando })
          }}
          aoVerOutro={
            prontos.length > 1
              ? () => setRodando(prontos[(prontos.indexOf(rodando) + 1) % prontos.length] ?? null)
              : null
          }
          onFechar={() => setRodando(null)}
        />
      </Suspense>
    )

  if (passo === 'prontos') {
    const titulo = faisca ? 'Começar de um modelo' : 'Qual você quer mudar?'
    const fala = 'Escolha um jogo pronto. Depois você muda uma coisa!'
    const opcoes = prontos.map(
      (jogo): OpcaoDaEscolha<string> => ({
        id: jogo.nome,
        texto: jogo.nome,
        frase: (faisca && jogo.faisca?.frase) || `${jogo.frase} ${jogo.mudanca}`,
        foto: <Foto src={arteDoEstudio(jogo.arte)} />,
        acao: faisca ? undefined : (
          <Botao
            papel="outro"
            icone={Play}
            cheio
            aria-label={`Ver rodando: ${jogo.nome}`}
            onClick={() => setRodando(jogo)}
          >
            Ver rodando
          </Botao>
        ),
      }),
    )
    if (!pronto)
      return (
        <JanelaDoZappy
          titulo="Os jogos prontos chegam com os seus blocos"
          frase="Quando você ganhar blocos novos nos cursos, eles aparecem aqui."
          jeito="happy"
          onFechar={onFechar}
          acoes={
            <Botao papel="seguir" grande icone={Plus} onClick={() => aoTrocar('onde')}>
              {faisca ? 'Criar um jogo' : 'Começar do zero'}
            </Botao>
          }
        />
      )
    return (
      <Janela
        titulo={titulo}
        largura={faisca ? 'comum' : 'larga'}
        className={faisca ? 'kz-modelos-do-jogo' : 'kz-modelos-do-explorador'}
        aEsquerda={faisca}
        ouvir={
          <Dizer
            frases={[
              titulo,
              ...prontos.map((jogo) => jogo.faisca?.fala ?? `${jogo.nome}. ${jogo.frase}`),
            ]}
          />
        }
        onFechar={onFechar}
        acoes={
          <Botao
            papel="seguir"
            grande
            icone={Play}
            onClick={() => escolher({ tipo: 'pronto', jogo: pronto })}
          >
            {faisca ? 'Começar' : 'Usar este'}
          </Botao>
        }
      >
        {faisca ? (
          <Balao
            quem={<ZappyDaCasa jeito="happy" />}
            ouvir={<Dizer frases={[fala]} rotulo="Ouvir o Zappy" />}
          >
            {fala}
          </Balao>
        ) : null}
        <Escolhas
          rotulo={titulo}
          opcoes={opcoes}
          escolhidas={[pronto.nome]}
          onEscolher={setEscolhido}
          colunas={faisca ? 2 : 3}
        />
      </Janela>
    )
  }

  if (passo === 'tipos') {
    const tipos = TIPOS.map(([id, nome, arte, frase, blocos]) => {
      const aberto = criar.motores.includes(id)
      return {
        id,
        nome,
        arte,
        aberto,
        frase: aberto ? frase : `Abre quando você ganhar os blocos ${blocos}.`,
      }
    })
    const titulo = 'Outros tipos de jogo'
    return (
      <Janela
        titulo={titulo}
        largura="larga"
        aEsquerda={false}
        ouvir={
          <Dizer frases={[titulo, ...tipos.flatMap(({ nome, frase }) => [`${nome}.`, frase])]} />
        }
        onFechar={onFechar}
        acoes={
          <>
            {cursos && tipos.some(({ aberto }) => !aberto) ? (
              <Botao como="a" papel="outro" grande icone={BookOpen} href={cursos.href}>
                Ver os cursos
              </Botao>
            ) : null}
            {criar.cenaViva ? (
              <Botao papel="outro" grande icone={ArrowLeft} onClick={() => aoTrocar('onde')}>
                Voltar
              </Botao>
            ) : null}
          </>
        }
      >
        <Lista>
          {tipos.map(({ id, nome, frase, arte, aberto }) => (
            <Linha
              key={id}
              figura={
                <Foto
                  src={arteDoEstudio(arte)}
                  className={aberto ? 'kz-foto--da-linha' : 'kz-foto--da-linha kz-foto--fechada'}
                />
              }
              nome={nome}
              frase={frase}
              lado={
                aberto ? (
                  <Botao
                    papel="denovo"
                    icone={Plus}
                    aria-label={`Escolher ${nome}`}
                    onClick={() => setNovo({ tipo: 'motor', extensao: id })}
                  >
                    Escolher
                  </Botao>
                ) : null
              }
            />
          ))}
          {criar.outros ? (
            <Linha
              como="button"
              icone={Plus}
              cor="cinza"
              nome="Tem mais jeitos de fazer"
              frase="O que você já ganhou nos cursos"
              onClick={criar.outros}
            />
          ) : null}
        </Lista>
      </Janela>
    )
  }

  const lugares = LUGARES.filter(([id]) => id !== 'outro' || !faisca || criar.outros)
  return (
    <Janela
      titulo={ONDE}
      largura="larga"
      aEsquerda={false}
      ouvir={
        <Dizer
          frases={[
            ONDE,
            ...lugares.flatMap(([, nome, , frase]) => [`${nome}.`, faisca ? null : frase]),
          ]}
        />
      }
      onFechar={onFechar}
      acoes={
        <Botao
          papel="seguir"
          grande
          icone={faisca ? Play : ArrowRight}
          onClick={() => {
            if (lugar !== 'outro') escolher({ tipo: 'cena', palco: lugar })
            else if (faisca) criar.outros?.()
            else aoTrocar('tipos')
          }}
        >
          {faisca ? 'Começar' : 'Continuar'}
        </Botao>
      }
    >
      <Escolhas
        rotulo={ONDE}
        opcoes={lugares.map(([id, nome, arte, frase]) => ({
          id,
          texto: nome,
          frase: faisca ? undefined : frase,
          foto: <Foto src={arteDoEstudio(arte)} />,
        }))}
        escolhidas={[lugar]}
        onEscolher={setLugar}
      />
    </Janela>
  )
}
