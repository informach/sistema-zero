import { ArrowLeft, Lock, type LucideIcon, Type, Users, WifiOff } from 'lucide-react'
import Link from 'next/link'
import { CartaoDaPorta, TopoDaPorta } from '@/components/kids/entrada/porta'
import { Ladrilho } from '@/components/kids/explorador/pagina'
import { corDa } from '@/components/kids/faisca/faisca-parts'

/** Cada pergunta com alvo de toque de 44px; o marcador nativo do `<details>` continua. */
const SUMMARY = 'min-h-11 cursor-pointer py-2.5 font-black text-lg'
const ITEM = 'rounded-2xl bg-(--sz-ground-alt) px-4 pb-2 [&[open]]:pb-4'

const LINHAS: readonly { icone: LucideIcon; cor: `#${string}`; titulo: string; texto: string }[] = [
  {
    icone: Type,
    cor: '#1b5cf3',
    titulo: 'Não tenho o código',
    texto: 'Peça para um adulto abrir o Sistema Zero Família.',
  },
  {
    icone: Lock,
    cor: '#6d3bf5',
    titulo: 'Esqueci o número secreto',
    texto: 'Um adulto troca para você.',
  },
  {
    icone: Users,
    cor: '#0b7a54',
    titulo: 'Meu nome não aparece',
    texto: 'Entre com o código neste computador.',
  },
  { icone: WifiOff, cor: '#b55a00', titulo: 'Nada abre', texto: 'Veja a internet com um adulto.' },
]

/**
 * Ajuda de entrada, sem login (proposta de 24/12/2026): quatro situações com figura, para a criança,
 * e embaixo as perguntas do adulto, fechadas. Os nomes em negrito são os rótulos REAIS das telas; o
 * que não é botão não aparece como se fosse. O que é do responsável mora no Sistema Zero Família
 * (proposta Família #32, fase 1).
 */
export function AjudaParaEntrar({ familia, forgot }: { familia: string | null; forgot: string }) {
  return (
    <CartaoDaPorta titulo="ajuda-para-entrar">
      <TopoDaPorta
        id="ajuda-para-entrar"
        pose="speaking"
        titulo="Precisa de ajuda para entrar?"
        ouvir={[
          'Precisa de ajuda para entrar?',
          ...LINHAS.map((linha) => `${linha.titulo}. ${linha.texto}`),
        ]}
      />
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {LINHAS.map((linha) => (
          <li
            key={linha.titulo}
            className="flex items-center gap-4 rounded-[1.25rem] bg-(--sz-ground-alt) px-4 py-3"
          >
            <Ladrilho icone={linha.icone} cor={linha.cor} />
            <span className="min-w-0">
              <strong className="block font-black text-xl leading-tight">{linha.titulo}</strong>
              <span className="block font-bold text-(--sz-ink-muted) text-lg">{linha.texto}</span>
            </span>
          </li>
        ))}
      </ul>
      <Link
        href="/login/aluno"
        className="fx-botao fx-botao--ex fx-botao--g w-full"
        style={corDa('inicio')}
      >
        <ArrowLeft className="size-7" strokeWidth={2.75} aria-hidden />
        Voltar
      </Link>
      <h2 className="sz-display m-0 mt-2 text-2xl">Para o adulto</h2>
      <details className={ITEM}>
        <summary className={SUMMARY}>Como preparo o acesso?</summary>
        <p className="mt-2">
          A área do responsável fica no{' '}
          {familia ? (
            <a href={familia} className="underline">
              Sistema Zero Família
            </a>
          ) : (
            'Sistema Zero Família'
          )}
          . Entre lá com o seu e-mail e, em <strong>Minha família</strong>, clique em{' '}
          <strong>Acesso nos aparelhos</strong> no cartão da criança e depois em{' '}
          <strong>Autorizar aparelho</strong>. Dê um nome ao aparelho, escolha o prazo e clique em{' '}
          <strong>Gerar código</strong>. Digite o código no Kids, no navegador que a criança vai
          usar.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Terminou por hoje. E agora?</summary>
        <p className="mt-1">
          Use <strong>Sair</strong>. Enquanto o acesso estiver válido, basta a criança escolher o
          próprio nome para voltar e digitar o número secreto, se você tiver criado um. Use{' '}
          <strong>Esquecer este aparelho</strong> para retirar o acesso dela neste navegador. Nesse
          caso, ela vai precisar de outro código.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>O código não funcionou</summary>
        <p className="mt-1">
          Confira as letras. O código pode ter vencido, já ter sido usado em outro aparelho ou
          pertencer a outro perfil. Gere um código novo no Família. A criança nunca precisa da sua
          senha.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Antes a criança entrava. Agora pede código</summary>
        <p className="mt-1">
          A entrada das crianças mudou: o responsável prepara o acesso uma vez em cada computador. O
          prazo também pode ter terminado ou o responsável pode ter encerrado o acesso. Isso
          acontece ainda ao trocar de navegador, limpar os cookies ou usar uma janela anônima. O
          progresso da criança continua guardado no perfil dela.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Dois irmãos usam o mesmo computador</summary>
        <p className="mt-1">
          O responsável autoriza cada perfil separadamente. Por exemplo: André e Débora usam o
          computador de casa. Em <strong>Acesso nos aparelhos</strong> do André e depois no da
          Débora, o responsável autoriza o mesmo computador. São dois acessos, cada um com o seu
          prazo, e encerrar o do André não muda o da Débora.
        </p>
        <p className="mt-2">
          No dia a dia, use <strong>Trocar de perfil</strong> no menu do avatar. Se um irmão ainda
          não tem acesso nesse navegador, ele vai precisar do próprio código.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Quero renovar ou encerrar um acesso</summary>
        <p className="mt-1">
          No Sistema Zero Família, clique em <strong>Acesso nos aparelhos</strong> no cartão da
          criança. Em cada aparelho, <strong>Renovar prazo</strong> mostra a data atual e a nova
          antes de confirmar. No botão <strong>⋯</strong> do aparelho,{' '}
          <strong>Encerrar acesso</strong> tira a entrada daquele perfil naquele navegador, sem
          mudar os irmãos e sem apagar o progresso.
        </p>
        <p className="mt-2">
          Um acesso encerrado não volta. Para usar o aparelho de novo, clique em{' '}
          <strong>Autorizar aparelho</strong> outra vez.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Perdi minha senha de responsável</summary>
        <p className="mt-1">
          No Sistema Zero Família, você pode entrar com um código enviado ao seu e-mail. Para criar
          outra senha, use{' '}
          <a href={forgot} className="underline">
            Esqueci minha senha
          </a>
          .
        </p>
      </details>
    </CartaoDaPorta>
  )
}
