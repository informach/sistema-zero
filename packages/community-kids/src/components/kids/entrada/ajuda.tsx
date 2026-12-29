import {
  Botao,
  type CorDeFuncao,
  Linha,
  Lista,
  Recolhivel,
} from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Lock, type LucideIcon, Type, Users, WifiOff } from 'lucide-react'
import Link from 'next/link'
import { CartaoDaPorta, TopoDaPorta } from './porta'

const LINHAS: readonly { icone: LucideIcon; cor: CorDeFuncao; titulo: string; texto: string }[] = [
  {
    icone: Type,
    cor: 'azul',
    titulo: 'Não tenho o código',
    texto: 'Peça para um adulto abrir o Sistema Zero Família.',
  },
  {
    icone: Lock,
    cor: 'roxo',
    titulo: 'Esqueci o número secreto',
    texto: 'Um adulto troca para você.',
  },
  {
    icone: Users,
    cor: 'verde',
    titulo: 'Meu nome não aparece',
    texto: 'Entre com o código neste computador.',
  },
  { icone: WifiOff, cor: 'laranja', titulo: 'Nada abre', texto: 'Veja a internet com um adulto.' },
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
      <Lista>
        {LINHAS.map(({ titulo, texto, ...linha }) => (
          <Linha key={titulo} {...linha} nome={titulo} frase={texto} />
        ))}
      </Lista>
      <Botao como={Link} href="/login/aluno" papel="projeto" icone={ArrowLeft} cheio>
        Voltar
      </Botao>
      <div className="kz-entrada__duvidas">
        <h2 className="kz-secao">Para o adulto</h2>
        <Recolhivel emLinha titulo="Como preparo o acesso?">
          <p className="kz-texto">
            A área do responsável fica no{' '}
            {familia ? (
              <a href={familia} className="kz-entrada__link-ajuda">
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
        </Recolhivel>
        <Recolhivel emLinha titulo="Terminou por hoje. E agora?">
          <p className="kz-texto">
            Use <strong>Sair</strong>. Enquanto o acesso estiver válido, basta a criança escolher o
            próprio nome para voltar e digitar o número secreto, se você tiver criado um. Use{' '}
            <strong>Esquecer este aparelho</strong> para retirar o acesso dela neste navegador.
            Nesse caso, ela vai precisar de outro código.
          </p>
        </Recolhivel>
        <Recolhivel emLinha titulo="O código não funcionou">
          <p className="kz-texto">
            Confira as letras. O código pode ter vencido, já ter sido usado em outro aparelho ou
            pertencer a outro perfil. Gere um código novo no Família. A criança nunca precisa da sua
            senha.
          </p>
        </Recolhivel>
        <Recolhivel emLinha titulo="Antes a criança entrava. Agora pede código">
          <p className="kz-texto">
            A entrada das crianças mudou: o responsável prepara o acesso uma vez em cada computador.
            O prazo também pode ter terminado ou o responsável pode ter encerrado o acesso. Isso
            acontece ainda ao trocar de navegador, limpar os cookies ou usar uma janela anônima. O
            progresso da criança continua guardado no perfil dela.
          </p>
        </Recolhivel>
        <Recolhivel emLinha titulo="Dois irmãos usam o mesmo computador">
          <p className="kz-texto">
            O responsável autoriza cada perfil separadamente. Por exemplo: André e Débora usam o
            computador de casa. Em <strong>Acesso nos aparelhos</strong> do André e depois no da
            Débora, o responsável autoriza o mesmo computador. São dois acessos, cada um com o seu
            prazo, e encerrar o do André não muda o da Débora.
          </p>
          <p className="kz-texto">
            No dia a dia, use <strong>Trocar de perfil</strong> no menu do avatar. Se um irmão ainda
            não tem acesso nesse navegador, ele vai precisar do próprio código.
          </p>
        </Recolhivel>
        <Recolhivel emLinha titulo="Quero renovar ou encerrar um acesso">
          <p className="kz-texto">
            No Sistema Zero Família, clique em <strong>Acesso nos aparelhos</strong> no cartão da
            criança. Em cada aparelho, <strong>Renovar prazo</strong> mostra a data atual e a nova
            antes de confirmar. No botão <strong>⋯</strong> do aparelho,{' '}
            <strong>Encerrar acesso</strong> tira a entrada daquele perfil naquele navegador, sem
            mudar os irmãos e sem apagar o progresso.
          </p>
          <p className="kz-texto">
            Um acesso encerrado não volta. Para usar o aparelho de novo, clique em{' '}
            <strong>Autorizar aparelho</strong> outra vez.
          </p>
        </Recolhivel>
        <Recolhivel emLinha titulo="Perdi minha senha de responsável">
          <p className="kz-texto">
            No Sistema Zero Família, você pode entrar com um código enviado ao seu e-mail. Para
            criar outra senha, use{' '}
            <a href={forgot} className="kz-entrada__link-ajuda">
              Esqueci minha senha
            </a>
            .
          </p>
        </Recolhivel>
      </div>
    </CartaoDaPorta>
  )
}
