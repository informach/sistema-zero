import Link from 'next/link'
import { AUTH_CARD } from '@/components/kids/auth-card'
import { familiaHref } from '@/server/familia-url'

/** Cada pergunta com alvo de toque de 44px; o marcador nativo do `<details>` continua. */
const SUMMARY = 'min-h-11 cursor-pointer py-2.5 font-bold'
const ITEM = 'rounded-xl border border-border px-4 pb-2'

/**
 * Ajuda de entrada, sem login. Os nomes em negrito são os rótulos REAIS das telas; o que não
 * é botão não aparece como se fosse. O que é do responsável mora no Sistema Zero Família
 * (proposta Família #32, fase 1).
 */
export default function EntryHelpPage() {
  const familia = familiaHref('/login')
  const forgot = familiaHref('/esqueci-senha') ?? '/esqueci-senha'
  return (
    <article className={`${AUTH_CARD} space-y-5 p-6 sm:p-8`}>
      <h1 className="sz-display text-3xl">Ajuda para entrar</h1>
      <section>
        <h2 className="sz-display text-xl">Como entro para criar?</h2>
        <p className="mt-2 text-sm">
          Clique em <strong>Eu sou criador(a)</strong>. Se o seu nome aparecer, clique nele. Na
          primeira vez neste navegador, digite o código que seu responsável preparou para você.
        </p>
        <p className="mt-2 text-sm">
          Terminou por hoje? Use <strong>Sair</strong>. Enquanto o acesso estiver válido, basta
          escolher seu perfil para voltar e digitar o PIN se o responsável tiver criado um. Use{' '}
          <strong>Esquecer este aparelho</strong> para retirar seu acesso neste navegador. Nesse
          caso, você vai precisar de outro código.
        </p>
      </section>
      <section>
        <h2 className="sz-display text-xl">Sou responsável. Como preparo?</h2>
        <p className="mt-2 text-sm">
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
      </section>
      <details className={ITEM}>
        <summary className={SUMMARY}>O código não funcionou</summary>
        <p className="mt-1 text-sm">
          Confira as letras. O código pode ter vencido, já ter sido usado em outro aparelho ou
          pertencer a outro perfil. Peça ao responsável para gerar um novo código para você. Não é
          preciso usar a senha dele.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Antes eu entrava. Agora pede código</summary>
        <p className="mt-1 text-sm">
          A entrada das crianças mudou: o responsável prepara o acesso uma vez em cada computador. O
          prazo também pode ter terminado ou o responsável pode ter encerrado o acesso. Isso
          acontece ainda ao trocar de navegador, limpar os cookies ou usar uma janela anônima. Seu
          progresso continua guardado no seu perfil.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Dois irmãos usam o mesmo computador</summary>
        <p className="mt-1 text-sm">
          O responsável autoriza cada perfil separadamente. Por exemplo: André e Débora usam o
          computador de casa. Em <strong>Acesso nos aparelhos</strong> do André e depois no da
          Débora, o responsável autoriza o mesmo computador. São dois acessos, cada um com o seu
          prazo, e encerrar o do André não muda o da Débora.
        </p>
        <p className="mt-2 text-sm">
          No dia a dia, use <strong>Trocar de perfil</strong> no menu do avatar. Se um irmão ainda
          não tem acesso nesse navegador, ele vai precisar do próprio código.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Quero renovar ou encerrar um acesso</summary>
        <p className="mt-1 text-sm">
          No Sistema Zero Família, clique em <strong>Acesso nos aparelhos</strong> no cartão da
          criança. Em cada aparelho, <strong>Renovar prazo</strong> mostra a data atual e a nova
          antes de confirmar. No botão <strong>⋯</strong> do aparelho,{' '}
          <strong>Encerrar acesso</strong> tira a entrada daquele perfil naquele navegador, sem
          mudar os irmãos e sem apagar o progresso.
        </p>
        <p className="mt-2 text-sm">
          Um acesso encerrado não volta. Para usar o aparelho de novo, clique em{' '}
          <strong>Autorizar aparelho</strong> outra vez.
        </p>
      </details>
      <details className={ITEM}>
        <summary className={SUMMARY}>Perdi minha senha de responsável</summary>
        <p className="mt-1 text-sm">
          No Sistema Zero Família, você pode entrar com um código enviado ao seu e-mail. Para criar
          outra senha, use{' '}
          <a href={forgot} className="underline">
            Esqueci minha senha
          </a>
          .
        </p>
      </details>
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
      >
        Voltar à escolha de entrada
      </Link>
    </article>
  )
}
