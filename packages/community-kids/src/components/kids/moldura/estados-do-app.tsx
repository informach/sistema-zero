'use client'

import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { Botao, Janela, Ladrilho, Recado, Voltar } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { House, Layers, RefreshCw, WifiOff } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from 'react'
import { isFocusRoutePath } from '@/lib/focus-route'
import { KidsBand } from '../kids-band'
import { voltarPara } from '../nav'
import { ChamarAdulto } from './chamar-adulto'
import { useFaixa, useJovem } from './faixa'
import { altoDoCaminho, aulaDoCaminho, lugarDoCaminho } from './lugares'
import { menuDoLadoDesde } from './use-menu-da-pagina'

function Pagina({ children }: { children: ReactNode }) {
  return (
    <KidsBand
      tone="creme"
      innerClassName="flex min-h-[70dvh] flex-col justify-center gap-(--fx-vao)"
    >
      {children}
    </KidsBand>
  )
}

const IrParaOInicio = ({ papel }: { papel: 'seguir' | 'outro' }) => (
  <Botao como={Link} papel={papel} icone={House} href="/">
    Ir para o Início
  </Botao>
)

/**
 * A saída de onde o celular fica sem o menu: a aula, uma criação aberta, o personagem, o quarto e a
 * sala ao vivo. Navegação completa: a sala só solta a câmera assim.
 */
function VoltarDoCelular({ caminho }: { caminho: string }) {
  const faixa = useFaixa()
  if (menuDoLadoDesde(caminho, false) !== 'md') return null
  const curso = aulaDoCaminho(caminho)
  const { href, label } =
    (curso ? voltarPara(curso, 'o curso') : altoDoCaminho(caminho, faixa).voltar) ?? voltarPara('/')
  return <Voltar href={href} rotulo={label} className="self-start md:hidden" />
}

/** Uma página que deu erro ao desenhar. O menu continua funcionando ao lado. */
export function PaginaNaoAbriu({ tentarDeNovo }: { tentarDeNovo: () => void }) {
  const faixa = useFaixa()
  const caminho = usePathname() ?? '/'
  const { nome, cor } = lugarDoCaminho(caminho, faixa)
  const [titulo, frase] =
    faixa === 'faisca'
      ? ['Esta tela não abriu', 'O que você fez está guardado.']
      : [
          `${faixa === 'explorador' ? nome : 'Esta página'} não abriu agora`,
          'Não foi você. O que você fez continua guardado.',
        ]
  return (
    <Pagina>
      <VoltarDoCelular caminho={caminho} />
      <Recado
        falha
        daPagina={cor}
        titulo={titulo}
        ouvir={[`${titulo}.`, frase]}
        acoes={
          <>
            <Botao papel="denovo" onClick={tentarDeNovo}>
              Tentar de novo
            </Botao>
            {faixa === 'faisca' ? <ChamarAdulto /> : null}
            {faixa === 'explorador' && caminho !== '/' ? <IrParaOInicio papel="outro" /> : null}
          </>
        }
      >
        {frase}
      </Recado>
    </Pagina>
  )
}

/** O endereço que não existe, ou o que já saiu do ar (um curso, um jogo, um recado). */
export function PaginaNaoExiste() {
  const faixa = useFaixa()
  const [titulo, frase] =
    faixa === 'faisca'
      ? ['Aqui não tem nada', 'Vamos voltar para o Início?']
      : [
          'Esta página não existe',
          faixa === 'explorador'
            ? 'O endereço mudou ou foi digitado errado.'
            : 'O endereço pode estar errado ou a página mudou de lugar.',
        ]
  return (
    <Pagina>
      <Recado
        daPagina="azul"
        pose={faixa === 'faisca' ? 'thinking' : 'speaking'}
        titulo={titulo}
        ouvir={[`${titulo}.`, frase]}
        acoes={
          <>
            <IrParaOInicio papel="seguir" />
            {faixa === 'faisca' ? <ChamarAdulto /> : null}
            {faixa === 'explorador' ? (
              <Botao como={Link} papel="outro" icone={Layers} href="/criar/acervo">
                Ver minhas criações
              </Botao>
            ) : null}
          </>
        }
      >
        {frase}
      </Recado>
    </Pagina>
  )
}

/**
 * A página aberta é de uma publicação que já saiu do ar: um pedaço dela (ou uma ação do servidor)
 * não existe mais, e só atualizar resolve.
 */
export function ehPaginaAntiga(erro: Pick<Error, 'name' | 'message'>): boolean {
  return /ChunkLoadError|Loading (CSS )?chunk|Failed to load chunk|dynamically imported module|Importing a module script failed|Failed to find Server Action/i.test(
    `${erro.name} ${erro.message}`,
  )
}

export function VersaoNova() {
  const titulo = 'Chegou uma versão nova!'
  const frase = useJovem()
    ? 'Seu trabalho está guardado. Atualize para continuar.'
    : 'Seu trabalho está guardado. Aperte para atualizar.'
  return (
    <Janela
      semX
      titulo={titulo}
      frase={frase}
      pose="happy"
      ouvir={[titulo, frase]}
      // Sem a versão nova, a página de trás não funciona: fechar também atualiza.
      onFechar={() => window.location.reload()}
      acoes={(fechar) => (
        <Botao papel="seguir" icone={RefreshCw} onClick={fechar}>
          Atualizar
        </Botao>
      )}
    />
  )
}

function assinarRede(avisar: () => void): () => void {
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

/**
 * O aparelho está sem internet. Uma faixa amarela no alto, e a página continua aberta. Na Faísca a
 * página espera atrás de um recado inteiro; dentro da aula, do jogo e das ferramentas ela também vê
 * a faixa, para não perder de vista o que está fazendo.
 */
export function SemInternet({ children }: { children: ReactNode }) {
  const faixa = useFaixa()
  const caminho = usePathname() ?? '/'
  // O Meu Computador mantém a navegação normal e permite editar os arquivos locais sem rede.
  const fazendo = isFocusRoutePath(caminho) || /^\/meu-computador\/?$/.test(caminho)
  const semInternet = useSyncExternalStore(
    assinarRede,
    () => navigator.onLine === false,
    () => false,
  )
  const inteira = semInternet && faixa === 'faisca' && !fazendo
  // Sem internet o Zappy do recado já não teria de onde vir: a imagem dele fica guardada antes.
  const zappyGuardado = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (faixa !== 'faisca' || zappyGuardado.current) return
    zappyGuardado.current = new Image()
    zappyGuardado.current.src = BUILTIN_ART.thinking.poster.url
  }, [faixa])
  const titulo = inteira ? 'A internet sumiu' : 'Sem internet agora'
  const frase = inteira
    ? 'O que você fez está guardado aqui.'
    : 'Pode continuar o que já está aberto.'
  return (
    <>
      {inteira ? (
        <Pagina>
          <Recado
            falha
            daPagina="azul"
            titulo={titulo}
            ouvir={[`${titulo}.`, frase]}
            acoes={
              <>
                <Botao papel="denovo" onClick={() => window.location.reload()}>
                  Tentar de novo
                </Botao>
                <ChamarAdulto />
              </>
            }
          >
            {frase}
          </Recado>
        </Pagina>
      ) : semInternet ? (
        <section role="status" className="kz-internet">
          <Ladrilho icone={WifiOff} cor="amarelo" />
          <span className="kz-internet__texto">
            <b className="kz-nome">{titulo}</b>
            <span className="kz-apoio">{frase}</span>
          </span>
          <ZappyOuvirButton textos={[`${titulo}.`, frase]} compacto />
        </section>
      ) : null}
      {/* A página fica montada: o que a criança começou volta como estava. */}
      <div className="contents" hidden={inteira}>
        {children}
      </div>
    </>
  )
}
