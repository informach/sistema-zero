// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.
import type { AgeBand } from '@sistemazero/core/age-bands'

/**
 * "Treinar" na correção do simulado de Computação: o jogo da faixa que treina a habilidade da
 * questão. Cada habilidade da BNCC Computação da faixa tem o seu jogo, no Básico, no Intermediário
 * ou no Avançado. A habilidade só chega depois da entrega, junto com a correção.
 */
export type NivelDoJogo = 'basico' | 'intermediario' | 'avancado'
export type JogoDeComputacao = Readonly<{
  /** A posição do endereço no `treinos` (um número por jogo da faixa). */
  chave: number
  nivel: NivelDoJogo
  /** O lugar do jogo no mapa do nível: 1, 2, 3… */
  numero: number
  titulo: string
  /** Matemática: o jogo sem o título ("jogo 07 do Intermediário"), para a linha do "Vale treinar". */
  curto?: string
}>
type FaixaComSimulado = Exclude<AgeBand, 'faisca'>

const NIVEIS: readonly NivelDoJogo[] = ['basico', 'intermediario', 'avancado']
export const chaveDoJogo = (nivel: NivelDoJogo, numero: number) =>
  (NIVEIS.indexOf(nivel) + 1) * 100 + numero

export const JOGOS_DE_COMPUTACAO: Readonly<
  Record<FaixaComSimulado, Readonly<Record<string, readonly [NivelDoJogo, number, string]>>>
> = {
  explorador: {
    EF02CO01: ['basico', 2, 'O mapa sem enfeites'],
    EF02CO02: ['intermediario', 1, 'O trem dos carimbos'],
    EF02CO03: ['basico', 3, 'Duas máquinas na oficina'],
    EF02CO04: ['basico', 4, 'O que dá para tocar?'],
    EF02CO05: ['basico', 5, 'A escola e a praça'],
    EF02CO06: ['intermediario', 6, 'O tablet da turma'],
    EF03CO01: ['intermediario', 3, 'A caixa e a bola'],
    EF03CO02: ['avancado', 1, 'Pare no sino'],
    EF03CO03: ['avancado', 6, 'O show das luzes'],
    EF03CO04: ['basico', 6, 'O número sem legenda'],
    EF03CO05: ['avancado', 3, 'A história do tucano'],
    EF03CO06: ['intermediario', 4, 'A mesa dos sons'],
    EF03CO07: ['avancado', 4, 'Busca no acervo'],
    EF03CO08: ['intermediario', 5, 'Um convite para todos'],
    EF03CO09: ['avancado', 5, 'Antes de compartilhar'],
  },
  construtor: {
    EF04CO01: ['basico', 1, 'A planta da feira'],
    EF04CO02: ['basico', 1, 'A planta da feira'],
    EF04CO03: ['intermediario', 11, 'Bordado do robô'],
    EF04CO04: ['intermediario', 4, 'Desenho por sinais'],
    EF04CO05: ['intermediario', 5, 'Paleta em números'],
    EF04CO06: ['avancado', 11, 'Nossa apresentação'],
    EF04CO07: ['intermediario', 6, 'Pesquisa com respeito'],
    EF04CO08: ['basico', 5, 'Quem publicou?'],
    EF05CO01: ['basico', 2, 'A lista muda'],
    EF05CO011: ['avancado', 8, 'Ferramenta certa'],
    EF05CO02: ['intermediario', 3, 'Pontes do bairro'],
    EF05CO03: ['intermediario', 1, 'A esteira da oficina'],
    EF05CO04: ['intermediario', 1, 'A esteira da oficina'],
    EF05CO05: ['basico', 3, 'Por dentro da cabine'],
    EF05CO06: ['intermediario', 8, 'Duas cópias do cartaz'],
    EF05CO07: ['intermediario', 9, 'A vez de imprimir'],
    EF05CO08: ['avancado', 6, 'O boato da feira'],
    EF05CO09: ['intermediario', 7, 'Créditos do mural'],
    EF05CO10: ['avancado', 13, 'Duas visitas, dois trabalhos'],
    EF15CO01: ['avancado', 2, 'A feira em quatro vistas'],
    EF15CO02: ['avancado', 3, 'Atendimento da feira'],
    EF15CO03: ['intermediario', 2, 'Portas da feira'],
    EF15CO04: ['avancado', 4, 'Montagem em equipe'],
    EF15CO05: ['avancado', 5, 'O mapa em trânsito'],
    EF15CO06: ['basico', 4, 'Cabine em teste'],
    EF15CO07: ['intermediario', 10, 'Quem organiza a cabine?'],
    EF15CO08: ['avancado', 9, 'Guia do visitante'],
    EF15CO09: ['avancado', 10, 'Revisão antes da mostra'],
  },
  inventor: {
    EF06CO01: ['basico', 1, 'Um placar confiável'],
    EF06CO02: ['basico', 1, 'Um placar confiável'],
    EF06CO03: ['basico', 6, 'Conte a solução'],
    EF06CO04: ['avancado', 7, 'Peças que se repetem'],
    EF06CO05: ['basico', 5, 'Da entrada à saída'],
    EF06CO06: ['avancado', 7, 'Peças que se repetem'],
    EF06CO07: ['basico', 2, 'A foto em pacotes'],
    EF06CO08: ['intermediario', 4, 'Pasta de produção'],
    EF06CO09: ['basico', 3, 'Revisão entre colegas'],
    EF06CO10: ['avancado', 4, 'O caminho do aparelho'],
    EF07CO01: ['intermediario', 2, 'Fichas de missão'],
    EF07CO02: ['intermediario', 1, 'Uma moeda só'],
    EF07CO03: ['avancado', 8, 'Termômetro da cidade'],
    EF07CO04: ['intermediario', 3, 'Conexões da turma'],
    EF07CO05: ['avancado', 7, 'Peças que se repetem'],
    EF07CO06: ['avancado', 3, 'A mensagem chegou?'],
    EF07CO07: ['intermediario', 5, 'Conta protegida'],
    EF07CO08: ['basico', 4, 'Duas opiniões'],
    EF07CO09: ['intermediario', 6, 'A conversa saiu do rumo'],
    EF07CO10: ['avancado', 5, 'Destino das peças'],
    EF07CO11: ['avancado', 6, 'Boletim da horta'],
    EF69CO09: ['intermediario', 8, 'Duas tarefas ao mesmo tempo'],
    EF69CO10: ['intermediario', 7, 'Por dentro da internet'],
  },
  arquiteto: {
    EF08CO01: ['avancado', 2, 'Pasta dentro de pasta'],
    EF08CO02: ['basico', 1, 'A fila do festival'],
    EF08CO03: ['intermediario', 3, 'A fila do festival'],
    EF08CO04: ['avancado', 5, 'Qualidade do ar'],
    EF08CO05: ['avancado', 4, 'Duas bilheterias'],
    EF08CO06: ['intermediario', 4, 'Da sala ao servidor'],
    EF08CO07: ['intermediario', 11, 'Como o post chega ao feed'],
    EF08CO08: ['basico', 4, 'Para que esse dado?'],
    EF08CO09: ['intermediario', 8, 'Uma sala mais segura'],
    EF08CO10: ['intermediario', 12, 'Conta tomada'],
    EF08CO11: ['avancado', 7, 'O gráfico convence?'],
    EF09CO01: ['avancado', 11, 'O caminho mais rápido'],
    EF09CO02: ['avancado', 6, 'Mapa de acessibilidade'],
    EF09CO03: ['intermediario', 1, 'A porta do estúdio'],
    EF09CO04: ['basico', 5, 'Um alerta inesperado'],
    EF09CO05: ['intermediario', 7, 'Dados protegidos'],
    EF09CO06: ['avancado', 8, 'O problema do bairro'],
    EF09CO07: ['avancado', 9, 'Tecnologia e trabalho'],
    EF09CO08: ['avancado', 9, 'Tecnologia e trabalho'],
    EF09CO09: ['intermediario', 10, 'A imagem da campanha'],
    EF09CO10: ['intermediario', 9, 'Uma manchete em três meios'],
    EF69CO01: ['basico', 2, 'Cadastro do evento'],
    EF69CO02: ['intermediario', 13, 'O programa da portaria'],
    EF69CO03: ['intermediario', 13, 'O programa da portaria'],
    EF69CO04: ['avancado', 3, 'Módulos da mostra'],
    EF69CO05: ['basico', 3, 'Entrada e retorno'],
    EF69CO06: ['avancado', 3, 'Módulos da mostra'],
    EF69CO07: ['intermediario', 5, 'Cartaz em viagem'],
    EF69CO08: ['intermediario', 6, 'Arquivo do evento'],
    EF69CO09: ['avancado', 4, 'Duas bilheterias'],
    EF69CO10: ['intermediario', 4, 'Da sala ao servidor'],
    EF69CO11: ['basico', 6, 'Debate do evento'],
    EF69CO12: ['avancado', 10, 'Destino da estrutura'],
  },
  visionario: {
    EM13CO01: ['basico', 3, 'Uma peça reaproveitável'],
    EM13CO02: ['intermediario', 1, 'Do pedido ao serviço'],
    EM13CO03: ['intermediario', 2, 'Buscar sem desperdiçar'],
    EM13CO04: ['avancado', 1, 'Gerador de formulários'],
    EM13CO05: ['avancado', 2, 'Quando o modelo deve parar'],
    EM13CO06: ['intermediario', 11, 'Dois apps, os mesmos critérios'],
    EM13CO07: ['intermediario', 3, 'Serviço em dia de pico'],
    EM13CO08: ['basico', 4, 'O novo compartilhamento'],
    EM13CO09: ['basico', 5, 'Profissões em transformação'],
    EM13CO10: ['intermediario', 12, 'Onde a IA falha'],
    EM13CO11: ['basico', 1, 'A previsão da fila'],
    EM13CO12: ['intermediario', 5, 'Dados da mobilidade'],
    EM13CO13: ['basico', 2, 'Quanto tempo na fila?'],
    EM13CO14: ['basico', 6, 'Segunda fonte'],
    EM13CO15: ['intermediario', 6, 'Um botão que exclui'],
    EM13CO16: ['avancado', 3, 'Robô de irrigação'],
    EM13CO17: ['intermediario', 7, 'Rede do projeto'],
    EM13CO18: ['avancado', 4, 'A mostra sustentável'],
    EM13CO19: ['avancado', 5, 'Defesa da proposta'],
    EM13CO20: ['intermediario', 8, 'O alcance da divulgação'],
    EM13CO21: ['basico', 7, 'O sistema em uma página'],
    EM13CO22: ['avancado', 7, 'Exposição digital'],
    EM13CO23: ['intermediario', 9, 'Quem participa da conversa?'],
    EM13CO24: ['basico', 8, 'Atenção e bem-estar'],
    EM13CO25: ['intermediario', 10, 'O debate precisa de ajuda'],
    EM13CO26: ['avancado', 6, 'Direitos na entrega'],
  },
  realizador: {
    EM13CO01: ['avancado', 1, 'Uma regra que cria regras'],
    EM13CO02: ['basico', 11, 'O troco saiu errado'],
    EM13CO03: ['intermediario', 1, 'Tempo de busca'],
    EM13CO04: ['avancado', 1, 'Uma regra que cria regras'],
    EM13CO05: ['avancado', 2, 'Quando interromper?'],
    EM13CO06: ['avancado', 5, 'Auditoria de triagem'],
    EM13CO07: ['avancado', 4, 'Falha na central'],
    EM13CO08: ['basico', 12, 'É golpe?'],
    EM13CO09: ['intermediario', 7, 'Um dia de trabalho'],
    EM13CO10: ['intermediario', 3, 'Previsão sob revisão'],
    EM13CO11: ['basico', 9, 'O caixa do dia'],
    EM13CO12: ['basico', 2, 'A lista de presença'],
    EM13CO13: ['basico', 10, 'Lista, ficha ou tabela?'],
    EM13CO14: ['basico', 4, 'O aviso corrigido'],
    EM13CO15: ['basico', 5, 'Um painel para todos'],
    EM13CO16: ['avancado', 3, 'O carrinho da oficina'],
    EM13CO17: ['intermediario', 4, 'Trabalho em equipe'],
    EM13CO18: ['avancado', 6, 'A proposta da cooperativa'],
    EM13CO19: ['intermediario', 5, 'Uma entrega possível'],
    EM13CO20: ['basico', 4, 'O aviso corrigido'],
    EM13CO21: ['intermediario', 8, 'Meu aviso no ar'],
    EM13CO22: ['intermediario', 8, 'Meu aviso no ar'],
    EM13CO23: ['basico', 6, 'O grupo do turno'],
    EM13CO24: ['intermediario', 9, 'Quatro semanas de celular'],
    EM13CO25: ['basico', 6, 'O grupo do turno'],
    EM13CO26: ['basico', 3, 'O formulário mínimo'],
  },
}

export function jogoDaHabilidade(
  faixa: AgeBand | null,
  codigo: string | null | undefined,
): JogoDeComputacao | null {
  if (!faixa || faixa === 'faisca' || !codigo) return null
  const achado = JOGOS_DE_COMPUTACAO[faixa][codigo]
  if (!achado) return null
  const [nivel, numero, titulo] = achado
  return { chave: chaveDoJogo(nivel, numero), nivel, numero, titulo }
}

/** "Treinar: Paleta em números" */
export const rotuloDoJogo = (jogo: JogoDeComputacao) => `Treinar: ${jogo.titulo}`
