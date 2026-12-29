// Termos de Uso do plano da família pelo código (29/11/2026, Famílias e Escolas, lote 14).
// Molde: os Termos da Comunidade dos Criadores Kids (`legal/termos-comunidade-kids.ts`), adaptado ao
// plano vendido só com o código de uma escola, clínica ou projeto educativo. ⚠️ Acerto 2 da revisão
// do lote 14: o termo diz SÓ o que existe. Lote 15 (versão `plano-codigo-2026-12-15`): entram a
// compra e a renovação pela tela Planos com uma inscrição elegível (regra adotada 30), a troca a
// pedido (na hora, com o crédito proporcional, ou guardada para o fim do período pago), a renovação
// antecipada dos 6 meses e o voltar a assinar (regras adotadas 23 a 29). Continua de fora o preço do
// código "enquanto durar" algo e qualquer cancelamento automático (nada é cancelado sem o pedido do
// Responsável). Nenhum valor escrito à mão: o preço e a forma de pagamento aparecem no checkout,
// vindos do catálogo.
// Texto para a Helena conferir antes da produção. Mudou o texto? Suba `CODE_PLAN_TERMS_VERSION`
// (a versão vai congelada no snapshot de cada compra).
// O termo não mora em `/codigo/termos` porque `TERMOS` seria um código de instituição válido.

import { EMPRESA, type LegalDoc } from './legal'
import { POLITICA_PRIVACIDADE_PATH } from './legal/privacidade'

/** A versão aceita no mini checkout (`termsForOffer` do plano pelo código). */
export const CODE_PLAN_TERMS_VERSION = 'plano-codigo-2026-12-15-v2'

/** O endereço do termo no funil. */
export const CODE_PLAN_TERMS_PATH = '/termos/plano-pelo-codigo'

const PLANO = 'plano da família pelo código'

export const TERMOS_PLANO_CODIGO: LegalDoc = {
  titulo: 'Termos de Uso do plano da família pelo código',
  descricao: `Condições para a contratação e o uso do ${PLANO}, vendido com o código de uma escola, clínica ou projeto educativo na plataforma da ${EMPRESA.razaoSocial}. A compra e o aceite são feitos por um adulto responsável.`,
  atualizadoEm: '15 de dezembro de 2026',
  secoes: [
    {
      titulo: '1. Das definições',
      paragrafos: ['Para os fins destes Termos, consideram-se:'],
      bullets: [
        `Empresa: ${EMPRESA.razaoSocial}, inscrita no CNPJ sob o nº ${EMPRESA.cnpj}, titular deste site e responsável pelo Produto;`,
        'Responsável: a pessoa física maior de 18 anos que contrata o Produto e que declara ser pai, mãe ou responsável legal pela criança ou adolescente que irá utilizá-lo;',
        'Aluno: a criança ou o adolescente cadastrado antes dos 18 anos que utiliza o Produto sob a supervisão do Responsável; abaixo de 9 anos, o uso acontece junto com o Responsável, que lê e conduz as sessões;',
        'Instituição: a escola, a clínica ou o projeto educativo que passou o código ao Responsável;',
        'Inscrição: o cadastro do Aluno feito pelo Responsável com o código da Instituição, com a autorização do acompanhamento lida e aceita naquele momento;',
        `Plano ou Produto: o ${PLANO}, o acesso à plataforma educacional da Empresa (os cursos da Jornada do Criador, o Estúdio, o Pinta, o Pensa e o Molda livres para criar, os cursos para pais e o Sistema Zero Família), para até 2 (dois) perfis de Aluno na mesma conta;`,
        'Jornada do Criador: o percurso de etapas da plataforma; conforme o Aluno avança nele, cursos e ferramentas de criação são liberados;',
        'Área de membros: o ambiente on-line em que o Aluno acessa o conteúdo e cria os seus projetos, por meio da conta criada e gerida pelo Responsável.',
      ],
    },
    {
      titulo: '2. O que é e como funciona o Plano',
      paragrafos: [
        'O Plano é vendido somente a quem tem uma Inscrição confirmada, ou esperando o cadastro da criança, numa Instituição que oferece o código: na própria Inscrição, com o código de uma Instituição que esteja recebendo inscrições, ou depois, pela tela Assinar o pacote da família, na Conta do Sistema Zero Família. Sem uma Inscrição assim, o Plano não é vendido, nem renovado, nem assinado de novo. O código desativado depois pela Instituição não tira esse direito de quem já tem a Inscrição.',
        'Encerrar a Inscrição não cancela a assinatura mensal em andamento: ela continua até o Responsável cancelar. Sem outra Inscrição, só deixa de ser possível assinar de novo ou renovar o Plano.',
        'O Plano inclui os cursos da Jornada do Criador disponíveis e os que forem publicados durante a vigência, o Estúdio, o Pinta, o Pensa e o Molda livres para criar, os cursos para pais e o Sistema Zero Família, para até 2 (dois) perfis de Aluno na mesma conta. Cursos e ferramentas são liberados de forma gradual, conforme o avanço do Aluno na Jornada do Criador, sem cobrança adicional por essa liberação. As aulas são gravadas e não incluem professor ao vivo.',
        'O Plano não inclui o Arquipélago, o ranking geral, o Mural dos Criadores e o Clube dos Criadores, que fazem parte da Comunidade dos Criadores. Quem já tem um plano da família ativo na conta (a Comunidade dos Criadores ou o plano pelo código de outra Instituição) faz a Inscrição sem pagar de novo.',
        'A Empresa pode atualizar o conteúdo, incluir bônus e melhorar a entrega do Produto. Essas mudanças não alteram o preço, a duração nem as demais condições congeladas no momento de cada compra ou de cada ciclo já pago.',
      ],
    },
    {
      titulo: '3. Quem pode contratar e usar',
      paragrafos: [
        'A contratação e o aceite destes Termos são feitos exclusivamente por um Responsável maior de 18 anos, que declara ser pai, mãe ou responsável legal pelo Aluno.',
        'O Aluno utiliza o Produto sob a supervisão e a responsabilidade do Responsável. A conta do Aluno é criada e gerida pelo Responsável e fica vinculada a ele, em linha com o ECA e a Lei nº 15.211/2025 (ECA Digital). Abaixo de 9 (nove) anos, o uso acontece junto com o Responsável, que lê e conduz as sessões.',
      ],
    },
    {
      titulo: '4. A Instituição e o acompanhamento',
      paragrafos: [
        'O pagamento do Plano é feito à Empresa. A Instituição não recebe nenhum valor pela Inscrição.',
        'Na Inscrição, o Responsável autoriza o acompanhamento descrito na tela, com o texto e a versão que ficam registrados: o que a Instituição, ou o profissional escolhido, vê do uso do Aluno. A Instituição não vê pagamentos.',
        'O Responsável pode encerrar o acompanhamento quando quiser, em Minha família, no Sistema Zero Família. Encerrar o acompanhamento não cancela o Plano: para cancelar o Plano, vale a cláusula 8.',
      ],
    },
    {
      titulo: '5. Das responsabilidades',
      paragrafos: ['São responsabilidades de cada parte:'],
      bullets: [
        'Da Empresa: descrever o Produto de forma lícita e transparente; entregar o acesso após a confirmação do pagamento; proteger os dados pessoais conforme a LGPD e a Política de Privacidade; e prestar suporte pelo e-mail de contato;',
        'Do Responsável: fornecer dados verdadeiros e atualizados; manter a guarda e o sigilo do login e da senha (o acesso é pessoal e intransferível); supervisionar o uso pelo Aluno; e utilizar o Produto apenas para fins pessoais e não comerciais.',
      ],
      posBullets: [
        'O compartilhamento de credenciais ou do conteúdo com terceiros viola estes Termos e pode acarretar a suspensão do acesso, sem prejuízo das medidas legais cabíveis.',
      ],
    },
    {
      titulo: '6. Comunicação dirigida aos pais',
      paragrafos: [
        'Em conformidade com a Resolução CONANDA nº 163/2014, a comunicação e a publicidade do Produto são sempre dirigidas aos pais e responsáveis, e nunca diretamente à criança.',
        'O Produto tem finalidade educacional. Os resultados dependem do acompanhamento e do tempo dedicado em cada família.',
      ],
    },
    {
      titulo: '7. Do pagamento',
      paragrafos: [
        'O Responsável escolhe uma de duas formas: a assinatura mensal no cartão de crédito ou 6 (seis) meses de acesso pagos à vista no Pix. As cobranças são processadas pela Efí S.A. Instituição de Pagamento ("Efí"). No cartão de crédito, a assinatura é recorrente: a cobrança se repete automaticamente a cada mês até o cancelamento. No Pix, o pagamento garante os 6 (seis) meses de acesso e não cria cobrança recorrente. O valor e a forma de pagamento são exibidos no checkout antes do pagamento e ficam registrados na conta do Responsável.',
        'Se uma cobrança recorrente não for aprovada, a Empresa avisa o Responsável por e-mail. O acesso continua até o fim do período já pago, acrescido de um curto prazo de tolerância, e é pausado automaticamente caso o pagamento não seja regularizado.',
        'Os dados completos do cartão não transitam pelos servidores da Empresa: a captura é feita de forma segura, por tokenização, diretamente pelo processador de pagamentos.',
      ],
    },
    {
      titulo: '8. Prazo de acesso, cancelamento e projetos',
      paragrafos: [
        'Na assinatura mensal no cartão, o Responsável pode cancelar a qualquer momento pela Conta do Sistema Zero Família, em Compras e assinatura, sem multa, sem fidelidade e sem necessidade de justificar. O cancelamento interrompe as cobranças futuras, e o Aluno usa o Produto até o fim do mês já pago.',
        'No pagamento à vista no Pix, o acesso vale pelos 6 (seis) meses pagos e não renova sozinho. Depois dos 7 (sete) dias de garantia da cláusula 10, não há devolução do valor, nem proporcional.',
        'Depois do término, os projetos e o progresso permanecem armazenados conforme a Política de Privacidade.',
      ],
    },
    {
      titulo: '9. Troca de plano, pedido guardado e renovação',
      paragrafos: [
        'O Responsável pode trocar de plano pela tela Assinar o pacote da família, na Conta do Sistema Zero Família: do Plano para a Comunidade dos Criadores, da Comunidade dos Criadores para o Plano (com uma Inscrição como a da cláusula 2) ou de periodicidade. Nenhuma troca acontece sem o pedido do Responsável.',
        'A troca para um plano maior (para a Comunidade dos Criadores, ou da assinatura mensal para a anual), feita numa assinatura no cartão, acontece na hora: a primeira cobrança do plano novo desconta a parte do valor já pago que corresponde aos dias que ainda faltam do período em curso, contados em dias e arredondada a favor do Responsável. A assinatura anterior é cancelada assim que esse pagamento é confirmado, e as cobranças seguintes do plano novo vêm pelo preço cheio. Quando o desconto deixaria a primeira cobrança muito baixa, ou quando a próxima cobrança do plano atual está muito perto, a troca fica para o fim do período pago.',
        'As demais trocas (para um plano menor, para o pagamento à vista no Pix, ou a partir de um plano pago adiantado) acontecem no fim do período pago, por pedido guardado. Ao guardar o pedido, a assinatura atual deixa de renovar na hora, e o plano atual vale até o fim do período pago, sem cobrança nova. Nesse dia, a Empresa envia por e-mail o link para assinar o plano novo, que também aparece na tela Planos, pelo preço cheio. Se o Responsável não assinar, o acesso termina no fim do período pago. O pedido guardado pode ser mudado ou desfeito até a compra, mas desfazer o pedido não reativa a assinatura anterior. Sem compra, o pedido vence 30 (trinta) dias depois do dia da troca.',
        'Com a cobrança do plano atual em aberto, guardar o pedido encerra a assinatura atual, e o link para assinar o plano novo aparece em seguida.',
        'Nos últimos 30 (trinta) dias do pagamento à vista no Pix, o Responsável pode renovar o Plano por mais 6 (seis) meses pela tela Planos. O período novo começa no fim do período atual, sem perder nenhum dia já pago.',
        'A assinatura mensal cancelada que ainda vale pode ser retomada pela tela Planos, com o mesmo desconto proporcional dos dias que ainda faltam do período já pago.',
      ],
    },
    {
      titulo: '10. Garantia e reembolso',
      paragrafos: [
        `A garantia de 7 (sete) dias vale para cada contratação, contada a partir da compra. Dentro desse prazo, o Responsável pode solicitar o reembolso integral, conforme o art. 49 do Código de Defesa do Consumidor, por qualquer motivo. Basta enviar a solicitação para ${EMPRESA.email} informando o e-mail usado na compra.`,
        'Confirmada a solicitação dentro do prazo, o valor é estornado pelo mesmo meio de pagamento e o acesso do Plano é encerrado.',
        'Numa troca de plano, a garantia vale para o valor cobrado pela troca. O plano anterior, já cancelado na troca, não volta sozinho: o Atendimento ajuda a combinar o que for preciso.',
      ],
    },
    {
      titulo: '11. Da propriedade intelectual',
      paragrafos: [
        'Todo o conteúdo do Produto e deste site (textos, imagens, vídeos, marcas, layout, trilha e materiais) é de titularidade da Empresa e protegido pelas Leis nº 9.610/1998 (Direitos Autorais) e nº 9.609/1998 (Software). A aquisição concede uma licença de uso pessoal, limitada, não exclusiva e intransferível, vedada a reprodução, distribuição ou revenda.',
        'As criações feitas pelo Aluno na plataforma (como o jogo montado no Estúdio) pertencem ao Aluno e ao seu Responsável. Ao usar o Produto, o Responsável autoriza a Empresa a armazenar e exibir essas criações na área de membros para o funcionamento do serviço.',
      ],
    },
    {
      titulo: '12. Isenção de garantias de resultado',
      paragrafos: [
        'O Produto tem caráter educacional e informativo. Os exemplos e demonstrações não constituem promessa ou garantia de resultados específicos, que dependem da dedicação, do contexto e do acompanhamento de cada família.',
      ],
    },
    {
      titulo: '13. Da privacidade e proteção de dados',
      paragrafos: [
        `O tratamento de dados pessoais é regido pela Política de Privacidade, disponível neste site em ${POLITICA_PRIVACIDADE_PATH}, que integra estes Termos para todos os fins. Os dados de crianças e adolescentes são tratados no melhor interesse deles, com o consentimento do responsável, nos termos do art. 14 da LGPD (Lei nº 13.709/2018) e da Lei nº 15.211/2025 (ECA Digital), conforme o capítulo "Crianças e adolescentes" da Política. O que a Instituição vê segue a autorização dada na Inscrição (cláusula 4).`,
      ],
    },
    {
      titulo: '14. Das alterações destes termos',
      paragrafos: [
        'A Empresa pode alterar estes Termos para contratações futuras, publicando a versão atualizada nesta página com a respectiva data. Cada cobrança guarda a versão aceita no momento da compra ou do ciclo. As alterações não prejudicam o preço, a duração, a garantia nem outros direitos já adquiridos, inclusive os de ciclos de assinatura já pagos.',
      ],
    },
    {
      titulo: '15. Da lei aplicável e do foro',
      paragrafos: [
        `Estes Termos são regidos pelas leis da República Federativa do Brasil, incluindo o ECA (Lei nº 8.069/1990) e a Lei nº 15.211/2025. Fica eleito o foro da comarca de ${EMPRESA.foro} para dirimir controvérsias, sem prejuízo do foro do domicílio do consumidor, garantido pelo Código de Defesa do Consumidor.`,
        `Dúvidas sobre estes Termos podem ser enviadas para ${EMPRESA.email}.`,
      ],
    },
  ],
}
