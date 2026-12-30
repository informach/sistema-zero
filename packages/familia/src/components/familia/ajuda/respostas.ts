import { normalizeHelpText } from '@sistemazero/core/help'
import { hrefDoAberto } from '@/lib/ajuda'
import { MEUS_CURSOS_HREF, FAMILIA_ROUTES as rotas } from '@/lib/familia-routes'

interface Resposta {
  title: string
  summary: string
  termos: string
  links: [string, string][]
  destaque?: 'com-crianca' | 'sem-crianca' | 'busca'
}

const respostas: Resposta[] = [
  {
    destaque: 'busca',
    title: 'Como mudo o que aparece no Início?',
    termos:
      'inicio prioridade preferencias escolhas personalizar ordem primeiro acesso acompanhar depois',
    summary:
      'Em Conta, abra Meu Início e toque em “Mudar minhas escolhas”. Marque os interesses na ordem que preferir. Você pode voltar a estudar ou criar sem cadastrar uma criança.',
    links: [['Ver minhas escolhas', `${rotas.conta}#voce`]],
  },
  {
    destaque: 'busca',
    title: 'Como ajusto a leitura, as legendas e o movimento?',
    termos:
      'acessibilidade leitura letras tamanho maior ouvir ditado voz microfone legenda video animacao movimento',
    summary:
      'Em Como prefiro usar, ajuste o tamanho do texto, a leitura em voz alta, as legendas e o movimento. Cada ajuste é salvo na sua conta. O acesso das crianças continua com as próprias configurações.',
    links: [['Abrir preferências', `${rotas.conta}#como-prefiro-usar`]],
  },
  {
    destaque: 'busca',
    title: 'Quem vê meu perfil na Comunidade?',
    termos: 'perfil publico apelido visibilidade ocultar privacidade identidade avatar colega',
    summary:
      'Na Conta, você escolhe se quer mostrar seu perfil aos outros membros. Se ocultá-lo, você aparece como “Colega” nas conversas. Seu telefone e seu e-mail ficam privados.',
    links: [['Revisar visibilidade', `${rotas.conta}#identidade`]],
  },
  {
    title: 'Onde encontro o curso que comprei?',
    termos:
      'avulso acesso nao aparece sumiu comprei meu curso email entrar compra paguei pago pagamento',
    summary:
      'Entre com o e-mail da compra. Em Aprender, procure o curso em Meus cursos. Se ele não aparecer, confira o pagamento e a data de acesso em Compras e assinatura.',
    links: [
      ['Ver meus cursos', MEUS_CURSOS_HREF],
      ['Conferir a compra', rotas.compras],
    ],
  },
  {
    title: 'Como tiro uma dúvida sobre a aula?',
    termos: 'estudos ajuda mensagem professor resposta recados duvidas aulas',
    summary:
      'Na parte em que surgiu a dúvida, toque em “Preciso de ajuda”. A equipe recebe a referência da aula e responde em Recados. Por lá, você pode continuar a conversa e voltar à aula.',
    links: [
      ['Ir para Aprender', rotas.aprender],
      ['Ver recados das minhas aulas', `${rotas.recados}?de=voce&assunto=lesson_section`],
    ],
  },
  {
    title: 'Como confiro uma cobrança ou altero a assinatura?',
    termos:
      'paguei pagamento mensalidade cancelar cancelamento reembolso cartao renovacao pausa boleto pix financeiro',
    summary:
      'Em Compras e assinatura, confira a situação do pagamento, o histórico de compras e as opções do seu plano. Se não reconhecer um valor, abra um chamado com o financeiro.',
    links: [
      ['Compras e assinatura', rotas.compras],
      ['Falar com o financeiro', hrefDoAberto({ kind: 'financeiro' })],
    ],
  },
  {
    destaque: 'sem-crianca',
    title: 'Posso usar o Família sem cadastrar uma criança?',
    termos: 'sozinho estudar filhos kids filho criancas pais perfil assinatura',
    summary:
      'Sim. Você já pode estudar com o que está liberado na sua conta. Um curso avulso dá acesso ao curso escolhido. Com a assinatura, você também pode explorar as ferramentas de criação no seu ritmo.',
    links: [
      ['Escolher uma aula', rotas.aprender],
      ['Conhecer o Criar', rotas.criar],
    ],
  },
  {
    title: 'Como volto a uma criação que comecei?',
    termos: 'desenho jogo salvei projeto estudio pinta molda pensa ideias criar criações recentes',
    summary:
      'Em Criar, procure a seção Recentes. Filtre pela ferramenta que usou e escolha Abrir. Se salvou apenas no aparelho, volte ao mesmo aparelho para procurar o arquivo.',
    links: [['Abrir Criar', rotas.criar]],
  },
  {
    title: 'Onde posso trocar ideias com outras famílias?',
    termos: 'comunidade conversa compartilhar mural publicar familias denuncia segurança denunciar',
    summary:
      'Na Comunidade, conte o que experimentou em casa ou compartilhe uma criação. Preserve os dados das crianças. Se algo deixou você desconfortável, use o canal protegido para falar em particular.',
    links: [
      ['Ir à Comunidade', rotas.comunidade],
      ['Denunciar em particular', hrefDoAberto({ kind: 'fila', fila: 'denuncia_comunidade' })],
    ],
  },
  {
    title: 'Como acompanho uma criança no Kids?',
    termos:
      'filho entrar tablet telefone aparelho codigo autorizar perfil limite tempo aparelhos recados crianca cadastrar',
    destaque: 'com-crianca',
    summary:
      'Em Minha família, escolha o perfil da criança. Em Limites e aparelhos, confira os dispositivos autorizados e o tempo de uso. Se tiver permissão para acompanhar as conversas, abra os recados pelo perfil.',
    links: [['Abrir Minha família', rotas.minhaFamilia]],
  },
  {
    title: 'Como recupero uma criação da criança?',
    termos: 'recuperar retirados apagou excluir sumiu desenho jogo criaçoes kids',
    destaque: 'com-crianca',
    summary:
      'No perfil da criança, abra Criações e procure os itens retirados. Quem pode tomar decisões pelo perfil tem 30 dias para escolher “Trazer de volta”. Isso vale para trabalhos salvos na conta.',
    links: [['Escolher o perfil', rotas.minhaFamilia]],
  },
  {
    destaque: 'com-crianca',
    title: 'Onde vejo a resposta a um chamado?',
    termos: 'suporte contato falar com equipe atendimento chamado ajuda aguardando mensagem',
    summary:
      'Abra Seus chamados e escolha o assunto. Se aparecer “Aguardando você”, leia a última mensagem e responda na mesma conversa. As respostas às dúvidas das aulas ficam em Recados.',
    links: [
      ['Ver meus chamados', '#chamados'],
      ['Ir para Recados', rotas.recados],
    ],
  },
  {
    destaque: 'busca',
    title: 'Onde encontro meus certificados?',
    termos: 'certificados certificado nome baixar curso concluido conclusao aulas',
    summary:
      'Em Aprender, abra Certificados. Confira os cursos que você já concluiu e os que ainda estão em andamento.',
    links: [
      ['Ver certificados', rotas.certificados],
      ['Conferir meu nome', `${rotas.conta}#dados`],
    ],
  },
  {
    destaque: 'busca',
    title: 'Como peço uma cópia ou correção dos meus dados?',
    termos: 'privacidade dados pessoais lgpd apagar exclusao',
    summary:
      'Use o canal de privacidade para pedir acesso, correção, cópia ou exclusão de dados. A mensagem vai para a equipe autorizada.',
    links: [['Pedido sobre os seus dados', hrefDoAberto({ kind: 'dados' })]],
  },
]

export const respostasDaAjuda = respostas.map((item) => ({
  ...item,
  searchText: normalizeHelpText(item.termos),
  keywords: [],
}))
