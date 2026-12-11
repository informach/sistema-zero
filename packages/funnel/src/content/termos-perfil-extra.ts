// Termos de Uso do perfil extra (29/11/2026, Famílias e Escolas, lote 15; contrato
// `docs/familias-e-escolas/contratos/lote-15-planos.md`, seção 6). Molde: os Termos do plano pelo
// código (`termos-plano-codigo.ts`, que saiu no E1). O termo diz só o que existe: o perfil extra soma uma criança ao
// plano da família, é uma assinatura mensal no cartão, vale até o fim do mês pago e, quando acaba,
// nenhum perfil é apagado (regras adotadas 32 a 34). Nenhum valor escrito à mão: o preço aparece no
// checkout, vindo do catálogo. Texto para a Helena conferir antes da produção. Mudou o texto? Suba
// `EXTRA_PROFILE_TERMS_VERSION` (a versão vai congelada no retrato de cada compra).

import { EMPRESA, type LegalDoc } from './legal'
import { POLITICA_PRIVACIDADE_PATH } from './legal/privacidade'

/** A versão aceita no mini checkout (`termsForOffer` do perfil extra). */
export const EXTRA_PROFILE_TERMS_VERSION = 'perfil-extra-2026-12-15-v2'

/** O endereço do termo no funil. */
export const EXTRA_PROFILE_TERMS_PATH = '/termos/perfil-extra'

export const TERMOS_PERFIL_EXTRA: LegalDoc = {
  titulo: 'Termos de Uso do perfil extra',
  descricao: `Condições para a contratação e o uso do perfil extra, que soma uma criança ao plano da família na plataforma da ${EMPRESA.razaoSocial}. A compra e o aceite são feitos por um adulto responsável.`,
  atualizadoEm: '15 de dezembro de 2026',
  secoes: [
    {
      titulo: '1. Das definições',
      paragrafos: ['Para os fins destes Termos, consideram-se:'],
      bullets: [
        `Empresa: ${EMPRESA.razaoSocial}, inscrita no CNPJ sob o nº ${EMPRESA.cnpj}, titular deste site e responsável pelo Produto;`,
        'Responsável: a pessoa física maior de 18 anos que contrata o Produto e que declara ser pai, mãe ou responsável legal pelas crianças ou adolescentes cadastrados na conta;',
        'Plano da família: o plano contratado na conta do Responsável (o plano pelo código de uma escola ou instituição, ou a Comunidade dos Criadores), que define quantos perfis de criança a conta pode ter;',
        'Perfil extra ou Produto: a assinatura que soma 1 (um) perfil de criança ao número de perfis que o Plano da família cobre, na mesma conta.',
      ],
    },
    {
      titulo: '2. O que é e como funciona o perfil extra',
      paragrafos: [
        'Cada perfil extra soma 1 (uma) criança ao Plano da família. A criança desse perfil usa a plataforma com o mesmo acesso das outras crianças da conta: o perfil extra não muda o plano nem acrescenta conteúdo.',
        'O perfil extra só é contratado com um Plano da família ativo na conta, pela tela Assinar o pacote da família, na Conta do Sistema Zero Família. Pela tela, a conta tem até 3 (três) perfis extras; para mais crianças, o Responsável fala com o Atendimento.',
        'Cada perfil extra é uma assinatura separada. O Responsável pode ter mais de um, e cada um é cobrado e cancelado por conta própria.',
      ],
    },
    {
      titulo: '3. Do pagamento',
      paragrafos: [
        'O perfil extra é uma assinatura mensal no cartão de crédito, processada pela Efí S.A. Instituição de Pagamento ("Efí"). A cobrança se repete automaticamente a cada mês até o cancelamento. O valor é exibido no checkout antes do pagamento e fica registrado na conta do Responsável.',
        'Se uma cobrança não for aprovada, a Empresa avisa o Responsável por e-mail. O perfil extra continua até o fim do período já pago, acrescido de um curto prazo de tolerância.',
        'Os dados completos do cartão não transitam pelos servidores da Empresa: a captura é feita de forma segura, por tokenização, diretamente pelo processador de pagamentos.',
      ],
    },
    {
      titulo: '4. Cancelamento e fim do perfil extra',
      paragrafos: [
        'O Responsável pode cancelar cada perfil extra a qualquer momento, na Conta do Sistema Zero Família, em Compras e assinatura, sem multa e sem fidelidade. O cancelamento interrompe as cobranças futuras, e o perfil extra vale até o fim do mês já pago.',
        'Cancelar o Plano da família não cancela os perfis extras, a menos que o Responsável marque essa opção na mesma tela. Sem o Plano da família, o perfil extra não soma criança nenhuma e continua sendo cobrado até o Responsável cancelar; a Conta avisa quando isso acontece.',
        'Quando um perfil extra termina, nenhum perfil é apagado e nada do que as crianças criaram se perde. Só fica bloqueado criar um perfil novo acima do número que o Plano da família e os perfis extras ativos cobrem.',
      ],
    },
    {
      titulo: '5. Garantia e reembolso',
      paragrafos: [
        `A garantia de 7 (sete) dias vale para cada contratação, contada a partir da compra. Dentro desse prazo, o Responsável pode solicitar o reembolso integral, conforme o art. 49 do Código de Defesa do Consumidor, por qualquer motivo. Basta enviar a solicitação para ${EMPRESA.email} informando o e-mail usado na compra.`,
      ],
    },
    {
      titulo: '6. Responsabilidades, privacidade e demais condições',
      paragrafos: [
        'Valem para o perfil extra as mesmas condições de uso do Plano da família da conta: as responsabilidades do Responsável e da Empresa, a comunicação dirigida aos pais, a propriedade intelectual e a isenção de garantias de resultado.',
        `O tratamento de dados pessoais é regido pela Política de Privacidade, disponível neste site em ${POLITICA_PRIVACIDADE_PATH}, que integra estes Termos para todos os fins. Os dados de crianças e adolescentes são tratados no melhor interesse deles, com o consentimento do responsável, nos termos do art. 14 da LGPD (Lei nº 13.709/2018) e da Lei nº 15.211/2025 (ECA Digital).`,
      ],
    },
    {
      titulo: '7. Das alterações destes termos',
      paragrafos: [
        'A Empresa pode alterar estes Termos para contratações futuras, publicando a versão atualizada nesta página com a respectiva data. Cada cobrança guarda a versão aceita no momento da compra ou do ciclo. As alterações não prejudicam o preço, a garantia nem outros direitos já adquiridos, inclusive os de ciclos de assinatura já pagos.',
      ],
    },
    {
      titulo: '8. Da lei aplicável e do foro',
      paragrafos: [
        `Estes Termos são regidos pelas leis da República Federativa do Brasil, incluindo o ECA (Lei nº 8.069/1990) e a Lei nº 15.211/2025. Fica eleito o foro da comarca de ${EMPRESA.foro} para dirimir controvérsias, sem prejuízo do foro do domicílio do consumidor, garantido pelo Código de Defesa do Consumidor.`,
        `Dúvidas sobre estes Termos podem ser enviadas para ${EMPRESA.email}.`,
      ],
    },
  ],
}
