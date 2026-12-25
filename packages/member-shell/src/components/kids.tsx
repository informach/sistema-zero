/**
 * As peças do design system com o Zappy animado e a voz dele. É daqui que as telas do Kids importam:
 * o que tem personagem ou Ouvir ganha os dois; o resto é a peça do `@sistemazero/ui/kids`, igual.
 *
 * ⚠️ `ouvir` recebe só frases FIXAS da plataforma, porque elas vão ao serviço de voz. O que a
 * criança escreveu (nome de criação, recado) nunca entra: passe `null` ou só a parte fixa.
 *
 * ⚠️ Este arquivo não leva `'use client'`: uma página do servidor pode dar um ícone ao `Botao` ou
 * chamar `desde()`. As peças de `./kids-com-voz` são do navegador, e do servidor só recebem texto e
 * elementos prontos, nunca uma função nem um ícone solto.
 */
export {
  Abas,
  Andamento,
  AvisoCurto,
  AvisoDeFalha,
  Barra,
  Botao,
  BotaoComFigura,
  BotaoDeDesenho,
  Campo,
  Cartao,
  CartaoDeCriacao,
  Contagem,
  Convite,
  type CorDeFuncao,
  Desenho,
  desde,
  Escolhas,
  Estrelas,
  FaixaDeResposta,
  Fechar,
  Figura,
  Foto,
  type Ganho,
  Ganhos,
  Grade,
  Guardado,
  Interruptor,
  ItemDoMenu,
  Ladrilho,
  Linha,
  Lista,
  MenuAberto,
  medidaDaFaixa,
  Parada,
  Passos,
  Placa,
  Porta,
  passo,
  QuadradoDoMenu,
  Selo,
  tinta,
  Voltar,
} from '@sistemazero/ui/kids'
export {
  Apoios,
  Balao,
  Cabecalho,
  Espera,
  EsperaCurta,
  Festa,
  Janela,
  Recado,
  TelaDoAdulto,
  TituloDaParte,
  Zappy,
} from './kids-com-voz'
