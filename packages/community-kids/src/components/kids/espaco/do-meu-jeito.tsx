'use client'

import {
  AvisoDeFalha,
  Cartao,
  desde,
  Escolhas,
  Interruptor,
  Ladrilho,
  Lista,
  TituloDaParte,
  useInterativo,
} from '@sistemazero/member-shell/components/kids'
import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import {
  Eye,
  Layers,
  type LucideIcon,
  Maximize2,
  MessageCircle,
  Move,
  Play,
  Volume2,
} from 'lucide-react'
import { type ComponentProps, type ReactNode, useId, useState } from 'react'
import { type JaProgramouResposta, jaProgramouDe } from '../arquiteto/ja-programou-resposta'
import { useCrianca } from '../moldura/faixa'
import { usePlatformSupports } from '../platform-supports'

type Paleta = ComponentProps<typeof PalettePicker>['initial']

/** Grava uma preferência na hora, no mesmo perfil do botão Apoios. */
function useGuardar() {
  const { preferences, apoios, readOnly, save } = usePlatformSupports()
  const pronto = useInterativo()
  const [ocupado, setOcupado] = useState(false)
  const [recado, setRecado] = useState<'guardou' | 'falhou' | null>(null)
  async function mudar(patch: Parameters<typeof save>[0]) {
    if (readOnly || ocupado) return
    setOcupado(true)
    setRecado(null)
    try {
      await save(patch)
      setRecado('guardou')
    } catch {
      setRecado('falhou')
    } finally {
      setOcupado(false)
    }
  }
  return {
    preferencias: preferences,
    apoios,
    somenteLeitura: readOnly,
    travado: !pronto || readOnly || ocupado,
    recado,
    mudar,
  }
}

function Bloco({
  titulo,
  children,
}: {
  titulo: string
  children: ReactNode | ((id: string) => ReactNode)
}) {
  const id = useId()
  const crianca = useCrianca()
  return (
    <Cartao como="section" aria-labelledby={id} className="kz-jeito__bloco">
      <TituloDaParte id={id} ouvir={crianca ? [titulo] : null}>
        {titulo}
      </TituloDaParte>
      {typeof children === 'function' ? children(id) : children}
    </Cartao>
  )
}

const figura = (icone: LucideIcon, cor: ComponentProps<typeof Ladrilho>['cor']) => (
  <Ladrilho icone={icone} cor={cor} />
)

/** Se a cor ou os botões não guardaram, a escolha anterior continua valendo. */
function Aviso({ recado }: { recado: 'guardou' | 'falhou' | null }) {
  return (
    <>
      {recado === 'falhou' ? <AvisoDeFalha>Não guardou agora. Tente de novo.</AvisoDeFalha> : null}
      <p role="status" className="sr-only">
        {recado === 'guardou' ? 'Guardado.' : ''}
      </p>
    </>
  )
}

const ABRE_O_INICIO = [
  { id: 'guided', texto: 'Continuar a aula', figura: figura(Play, 'azul') },
  { id: 'explore', texto: 'Ver minhas criações', figura: figura(Layers, 'roxo') },
] as const

/**
 * Do meu jeito: o que deixa a tela mais fácil, as cores e o que abre no Início. No Inventor entra
 * "Como prefiro receber ajuda"; no Arquiteto, quem vê a posição na liga e o que a pessoa já criou.
 */
export function DoMeuJeito({ viewerId, paleta }: { viewerId: string; paleta: Paleta }) {
  const { band } = usePlatformSupports()
  const { preferencias, apoios, somenteLeitura, travado, recado, mudar } = useGuardar()
  const inventor = band !== null && desde(band, 'inventor')
  const arquiteto = band !== null && desde(band, 'arquiteto')
  const realizador = band === 'realizador'
  const jaCriou = jaProgramouDe(preferencias)
  return (
    <>
      {somenteLeitura ? <p className="kz-texto m-0">Aqui dá só para ver, sem mudar.</p> : null}
      <div className="kz-jeito">
        <div>
          <Bloco titulo="Para ficar mais fácil">
            <Lista className="kz-chaves">
              <Interruptor
                icone={Maximize2}
                cor="azul"
                nome="Botões maiores"
                frase="Tudo fica maior para tocar."
                ligado={apoios.largeControls}
                desligado={travado}
                onMudar={(largeControls) => void mudar({ largeControls })}
              />
              <Interruptor
                icone={Move}
                cor="cinza"
                nome="Menos movimento"
                frase="As coisas ficam paradas."
                ligado={apoios.reducedMotion}
                desligado={travado}
                onMudar={(reducedMotion) => void mudar({ reducedMotion })}
              />
            </Lista>
          </Bloco>
          {inventor ? (
            <Bloco titulo="Como prefiro receber ajuda">
              <Lista className="kz-chaves">
                <Interruptor
                  icone={Eye}
                  cor="verde"
                  nome="Primeiro um exemplo"
                  frase="Ver um exemplo antes da explicação."
                  ligado={preferencias?.helpExampleFirst === true}
                  desligado={travado}
                  onMudar={(helpExampleFirst) => void mudar({ helpExampleFirst })}
                />
                <Interruptor
                  icone={Volume2}
                  cor="roxo"
                  nome="Explicação falada"
                  frase="Ouvir em vez de ler textos longos."
                  ligado={preferencias?.helpSpoken === true}
                  desligado={travado}
                  onMudar={(helpSpoken) => void mudar({ helpSpoken })}
                />
                <Interruptor
                  icone={MessageCircle}
                  cor="rosa"
                  nome="Ajuda só por mensagem"
                  frase={
                    realizador
                      ? 'A resposta chega só para você, em Recados.'
                      : 'Ninguém chama você na frente da turma.'
                  }
                  ligado={preferencias?.helpPrivate === true}
                  desligado={travado}
                  onMudar={(helpPrivate) => void mudar({ helpPrivate })}
                />
              </Lista>
              <p className="kz-apoio">
                A equipe e o Zappy usam estas escolhas. Você muda quando quiser.
              </p>
            </Bloco>
          ) : null}
          {arquiteto ? (
            <Bloco titulo="Minha posição na liga">
              <p className="kz-apoio">
                {realizador
                  ? 'Quem pode ver em que lugar você está?'
                  : 'Quem da turma pode ver em que lugar você está?'}
              </p>
              <Escolhas
                ladoALado
                rotulo="Minha posição na liga"
                opcoes={[
                  { id: 'todos', texto: realizador ? 'Mostrar na lista' : 'Mostrar para a turma' },
                  { id: 'eu', texto: 'Só para mim' },
                ]}
                escolhidas={[preferencias?.leagueSelfOnly ? 'eu' : 'todos']}
                desligada={travado}
                onEscolher={(id) => void mudar({ leagueSelfOnly: id === 'eu' })}
              />
            </Bloco>
          ) : null}
        </div>
        <div>
          <Bloco titulo="As cores da plataforma">
            {(id) => (
              <PalettePicker
                viewerId={viewerId}
                initial={paleta}
                readOnly={travado}
                labelledBy={id}
                aparencia="cartoes"
              />
            )}
          </Bloco>
          <Bloco titulo="Quando eu abro o Início">
            <Escolhas
              emLinha
              rotulo="Quando eu abro o Início"
              opcoes={ABRE_O_INICIO}
              escolhidas={[preferencias?.goal ?? 'guided']}
              desligada={travado}
              onEscolher={(goal) => void mudar({ goal })}
            />
          </Bloco>
          {band === 'arquiteto' ? (
            <Bloco titulo="O que você já criou até aqui?">
              <p className="kz-apoio">A resposta ajuda a escolher por onde começar.</p>
              <Escolhas<JaProgramouResposta>
                rotulo="O que você já criou até aqui?"
                opcoes={[
                  { id: 'nunca', texto: 'Nunca programei' },
                  { id: 'blocos', texto: 'Já montei jogos com blocos' },
                  { id: 'codigo', texto: 'Já escrevi código' },
                ]}
                escolhidas={jaCriou ? [jaCriou] : []}
                desligada={travado}
                onEscolher={(valor) =>
                  void mudar({ priorBlocks: valor !== 'nunca', priorCode: valor === 'codigo' })
                }
              />
            </Bloco>
          ) : null}
        </div>
      </div>
      <Aviso recado={recado} />
    </>
  )
}

/** Na Faísca tudo cabe num cartão da página: dois apoios, o que abre primeiro e a cor. */
export function DoMeuJeitoNaFaisca({ viewerId, paleta }: { viewerId: string; paleta: Paleta }) {
  const { preferencias, apoios, travado, recado, mudar } = useGuardar()
  return (
    <Cartao como="section" aria-labelledby="do-meu-jeito" className="kz-jeito__bloco">
      <TituloDaParte
        id="do-meu-jeito"
        ouvir={['Do meu jeito', 'Escolha os botões, o que abre primeiro e a sua cor.']}
      >
        Do meu jeito
      </TituloDaParte>
      <Lista className="kz-chaves kz-chaves--lado">
        <Interruptor
          icone={Maximize2}
          cor="azul"
          nome="Botões maiores"
          ligado={apoios.largeControls}
          desligado={travado}
          onMudar={(largeControls) => void mudar({ largeControls })}
        />
        <Interruptor
          icone={Move}
          cor="cinza"
          nome="Menos movimento"
          ligado={apoios.reducedMotion}
          desligado={travado}
          onMudar={(reducedMotion) => void mudar({ reducedMotion })}
        />
      </Lista>
      <SubTitulo id="abro-o-inicio">Quando eu abro o Início</SubTitulo>
      <Escolhas
        emLinha
        rotulo="Quando eu abro o Início"
        opcoes={ABRE_O_INICIO}
        escolhidas={[preferencias?.goal ?? 'guided']}
        desligada={travado}
        onEscolher={(goal) => void mudar({ goal })}
      />
      <SubTitulo id="minha-cor">Minha cor</SubTitulo>
      <PalettePicker
        viewerId={viewerId}
        initial={paleta}
        readOnly={travado}
        labelledBy="minha-cor"
        aparencia="bolas"
      />
      <Aviso recado={recado} />
    </Cartao>
  )
}

function SubTitulo({ id, children }: { id: string; children: string }) {
  return (
    <div className="kz-jeito__sub">
      <TituloDaParte id={id} ouvir={[children]}>
        {children}
      </TituloDaParte>
    </div>
  )
}
