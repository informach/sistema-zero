// Termos de Uso do plano da família pelo código (29/11/2026, Famílias e Escolas, lote 14).
// Molde: os Termos da Comunidade dos Criadores Kids (`legal/termos-comunidade-kids.ts`), adaptado ao
// plano vendido só com o código de uma escola, clínica ou projeto educativo. ⚠️ Acerto 2 da revisão
// do lote: o termo diz SÓ o que existe hoje. Ficam de fora o preço do código "enquanto durar o
// vínculo" e qualquer regra de fim do vínculo ou de troca de plano (lotes 15 e 16). Nenhum valor
// escrito à mão: o preço e a forma de pagamento aparecem no checkout, vindos do catálogo.
// Texto para a Helena conferir antes da produção. Mudou o texto? Suba `CODE_PLAN_TERMS_VERSION`
// (a versão vai congelada no snapshot de cada compra).
// O termo não mora em `/codigo/termos` porque `TERMOS` seria um código de instituição válido.

import { EMPRESA, type LegalDoc } from './legal'
import { POLITICA_PRIVACIDADE_PATH } from './legal/privacidade'

/** A versão aceita no mini checkout (`termsForOffer` do plano pelo código). */
export const CODE_PLAN_TERMS_VERSION = 'plano-codigo-2026-12-01'

/** O endereço do termo no funil. */
export const CODE_PLAN_TERMS_PATH = '/termos/plano-pelo-codigo'

const PLANO = 'plano da família pelo código'

export const TERMOS_PLANO_CODIGO: LegalDoc = {
  titulo: 'Termos de Uso do plano da família pelo código',
  descricao: `Condições para a contratação e o uso do ${PLANO}, vendido com o código de uma escola, clínica ou projeto educativo na plataforma da ${EMPRESA.razaoSocial}. A compra e o aceite são feitos por um adulto responsável.`,
  atualizadoEm: '1º de dezembro de 2026',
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
        `Plano ou Produto: o ${PLANO}, o acesso à plataforma educacional da Empresa (os cursos da Jornada do Criador, o Estúdio, o Pinta, o Pensa e o Molda livres para criar, os cursos para pais e a área dos pais), para até 2 (dois) perfis de Aluno na mesma conta;`,
        'Jornada do Criador: o percurso de etapas da plataforma; conforme o Aluno avança nele, cursos e ferramentas de criação são liberados;',
        'Área de membros: o ambiente on-line em que o Aluno acessa o conteúdo e cria os seus projetos, por meio da conta criada e gerida pelo Responsável.',
      ],
    },
    {
      titulo: '2. O que é e como funciona o Plano',
      paragrafos: [
        'O Plano é contratado somente durante uma Inscrição, com o código de uma Instituição que esteja recebendo inscrições. Sem um código válido em uso, o Plano não é vendido.',
        'O Plano inclui os cursos da Jornada do Criador disponíveis e os que forem publicados durante a vigência, o Estúdio, o Pinta, o Pensa e o Molda livres para criar, os cursos para pais e a área dos pais, para até 2 (dois) perfis de Aluno na mesma conta. Cursos e ferramentas são liberados de forma gradual, conforme o avanço do Aluno na Jornada do Criador, sem cobrança adicional por essa liberação. As aulas são gravadas e não incluem professor ao vivo.',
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
        'O Responsável pode encerrar o acompanhamento quando quiser, na área dos pais. Encerrar o acompanhamento não cancela o Plano: para cancelar o Plano, vale a cláusula 8.',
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
        'Na assinatura mensal no cartão, o Responsável pode cancelar a qualquer momento pela área dos pais (em "Minhas compras", na Conta), sem multa, sem fidelidade e sem necessidade de justificar. O cancelamento interrompe as cobranças futuras, e o Aluno usa o Produto até o fim do mês já pago.',
        'No pagamento à vista no Pix, o acesso vale pelos 6 (seis) meses pagos. Depois dos 7 (sete) dias de garantia da cláusula 9, não há devolução do valor, nem proporcional.',
        'Depois do término, os projetos e o progresso permanecem armazenados conforme a Política de Privacidade.',
      ],
    },
    {
      titulo: '9. Garantia e reembolso',
      paragrafos: [
        `A garantia de 7 (sete) dias vale para cada contratação, contada a partir da compra. Dentro desse prazo, o Responsável pode solicitar o reembolso integral, conforme o art. 49 do Código de Defesa do Consumidor, por qualquer motivo. Basta enviar a solicitação para ${EMPRESA.email} informando o e-mail usado na compra.`,
        'Confirmada a solicitação dentro do prazo, o valor é estornado pelo mesmo meio de pagamento e o acesso do Plano é encerrado.',
      ],
    },
    {
      titulo: '10. Da propriedade intelectual',
      paragrafos: [
        'Todo o conteúdo do Produto e deste site (textos, imagens, vídeos, marcas, layout, trilha e materiais) é de titularidade da Empresa e protegido pelas Leis nº 9.610/1998 (Direitos Autorais) e nº 9.609/1998 (Software). A aquisição concede uma licença de uso pessoal, limitada, não exclusiva e intransferível, vedada a reprodução, distribuição ou revenda.',
        'As criações feitas pelo Aluno na plataforma (como o jogo montado no Estúdio) pertencem ao Aluno e ao seu Responsável. Ao usar o Produto, o Responsável autoriza a Empresa a armazenar e exibir essas criações na área de membros para o funcionamento do serviço.',
      ],
    },
    {
      titulo: '11. Isenção de garantias de resultado',
      paragrafos: [
        'O Produto tem caráter educacional e informativo. Os exemplos e demonstrações não constituem promessa ou garantia de resultados específicos, que dependem da dedicação, do contexto e do acompanhamento de cada família.',
      ],
    },
    {
      titulo: '12. Da privacidade e proteção de dados',
      paragrafos: [
        `O tratamento de dados pessoais é regido pela Política de Privacidade, disponível neste site em ${POLITICA_PRIVACIDADE_PATH}, que integra estes Termos para todos os fins. Os dados de crianças e adolescentes são tratados no melhor interesse deles, com o consentimento do responsável, nos termos do art. 14 da LGPD (Lei nº 13.709/2018) e da Lei nº 15.211/2025 (ECA Digital), conforme o capítulo "Crianças e adolescentes" da Política. O que a Instituição vê segue a autorização dada na Inscrição (cláusula 4).`,
      ],
    },
    {
      titulo: '13. Das alterações destes termos',
      paragrafos: [
        'A Empresa pode alterar estes Termos para contratações futuras, publicando a versão atualizada nesta página com a respectiva data. Cada cobrança guarda a versão aceita no momento da compra ou do ciclo. As alterações não prejudicam o preço, a duração, a garantia nem outros direitos já adquiridos, inclusive os de ciclos de assinatura já pagos.',
      ],
    },
    {
      titulo: '14. Da lei aplicável e do foro',
      paragrafos: [
        `Estes Termos são regidos pelas leis da República Federativa do Brasil, incluindo o ECA (Lei nº 8.069/1990) e a Lei nº 15.211/2025. Fica eleito o foro da comarca de ${EMPRESA.foro} para dirimir controvérsias, sem prejuízo do foro do domicílio do consumidor, garantido pelo Código de Defesa do Consumidor.`,
        `Dúvidas sobre estes Termos podem ser enviadas para ${EMPRESA.email}.`,
      ],
    },
  ],
}
