import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from './named-versions'

/**
 * Versão de formato das criações do Pinta na nuvem (`creations.format_version`).
 *
 * O servidor nunca rebaixa a versão de um item e recusa quem declara menos do que o item já tem
 * (`CREATION_CLIENT_OUTDATED`). É o que impede um navegador com o Pinta antigo de baixar um mapa
 * novo, descartar o que não conhece e subir a versão cortada por cima.
 *
 * São três eixos, e este arquivo trata só do primeiro:
 * 1. a versão declarada à nuvem, POR TIPO de desenho (aqui);
 * 2. a versão do envelope `.pinta.json`, que só sobe quando o desenho precisa;
 * 3. o carimbo `schema` do próprio registro.
 *
 * A versão declarada é função do TIPO, nunca do conteúdo: se dependesse do conteúdo, apagar a
 * única camada nova de um mapa faria o próprio cliente atual declarar menos e ser recusado.
 *
 * Construtor (17/12/2026): personagem e cenário vetoriais ganharam uma escada própria
 * (`PINTA_VECTOR_WRITE_FORMAT_VERSION`), publicada em dois passos pelo interruptor
 * `CONSTRUTOR_FORMATO.grava`. O passo A só lê; o passo B declara. Ver o comentário da constante.
 */

/**
 * A maior versão que este código sabe LER. Itens acima disso ficam intocados na nuvem: a galeria
 * não baixa, não copia e não sobe por cima, e pede para atualizar a página.
 */
export const PINTA_MAX_READ_FORMAT_VERSION = 6

/**
 * A versão que mapas, conjuntos de peças e conjuntos DECLARAM ao subir.
 *
 * Histórico da entrega anterior (formato de nuvem 3, 18/11/2026):
 *
 * A regra do projeto é "a escrita fica um passo atrás da leitura": primeiro se publica um código
 * que LÊ a versão N, e só num deploy seguinte um código que GRAVA N. Assim, se o segundo deploy
 * for desfeito, o código que volta ainda lê tudo o que foi gravado.
 *
 * A entrega anterior NÃO cumpriu a regra: leitura 3 e escrita 3 saíram no MESMO deploy. Foi escolhido de
 * propósito, e os números não devem ser "consertados" sem ler o resto:
 *
 * - Produção (`main`) não tem trava nenhuma: não manda `formatVersion` e não confere a versão ao
 *   ler. Não existe em produção um código que leia 3 e grave menos, então não havia como publicar
 *   a leitura antes sem fazer um deploy só para isso.
 * - O cliente intermediário (só camadas), que já rodou em homologação, lê até 2 e declara 2. A
 *   cena completa precisa declarar MAIS que 2 para o servidor recusar aquele cliente
 *   (`CREATION_CLIENT_OUTDATED`): ele abriria um mapa com formas, terrenos ou conjuntos, cortaria
 *   o que não conhece e subiria o resto por cima.
 * - Homologação já tem itens gravados com 3. Baixar o número deixaria esses itens ilegíveis para
 *   o próprio código atual.
 *
 * O QUE ACONTECE NUM ROLLBACK para um código que lê menos que 3 (ou que não tem trava):
 *
 * - Todo item que ESTE código tocou fica com versão 3 no servidor, e o servidor nunca rebaixa.
 * - O código antigo COM trava (lê até 2) não baixa esses itens e toda subida deles leva 409 para
 *   sempre, até a página voltar a ter um código que leia 3. A criança vê o aviso de atualizar a
 *   página e continua editando a cópia local, que não sobe.
 * - O código antigo SEM trava (o de produção hoje) baixa o item, lê pelo sanitizador dele e
 *   descarta o que não conhece NA CÓPIA LOCAL. A subida dessa cópia cortada é recusada com 409,
 *   porque ela não declara versão (conta como 1). Isso depende de o SERVIDOR manter a recusa por
 *   `format_version` (migração 0075, que produção já tem); um rollback que tirasse a recusa do
 *   servidor deixaria a cópia cortada subir.
 * - Nos dois casos nada se perde NA NUVEM: o item fica inteiro na conta. As edições feitas
 *   durante o rollback ficam só no aparelho. Quando o código novo volta, a cópia local cortada
 *   não sobe por cima (`PintaFormatMemory` em `pinta-cloud-persistence.ts`).
 *
 * COMO SUBIR A VERSÃO DAQUI EM DIANTE (para o 4 e seguintes):
 *
 * 1. Deploy A: suba só `PINTA_MAX_READ_FORMAT_VERSION` para N, com o leitor de N pronto e
 *    testado. A escrita continua em N - 1. Publique e espere as abas antigas saírem de circulação
 *    (a galeria avisa e pede atualização).
 * 2. Deploy B: suba `PINTA_MAP_WRITE_FORMAT_VERSION` para N.
 * 3. Rollback de B volta para A, que lê N: nenhum item fica preso.
 *
 * O teste ao lado trava "leitura >= escrita" e os dois números de hoje, para que uma mudança
 * aqui seja sempre uma decisão e nunca um acidente.
 *
 * Esta revisão declara nuvem 4 para proteger documentos nativos/envelopes 5 (offsets fracionários).
 * O baseline completo lia e declarava nuvem 3, aceitava schema 4 e arredondava esses offsets sem
 * perder o carimbo. A memória 4→4 não percebia o corte. Com nuvem 4 ele não baixa nem sobrescreve
 * o item, inclusive durante uma reserva pendente: o backend recusa sua declaração 3.
 *
 * Nuvem 4 e documento 5 são eixos diferentes. Documentos ricos com coordenadas inteiras continuam
 * schema/envelope 4 e mapas só com camadas continuam 3. A declaração à nuvem continua por TIPO,
 * pois apagar a última fração não pode rebaixar um item já protegido na conta.
 * A publicação deve seguir o procedimento leitor antes do gravador acima; este código não faz
 * deploy. Um rollback para um cliente de nuvem 3 conserva os itens 4 na conta, mas o cliente antigo
 * fica bloqueado até ser atualizado. Nunca rebaixe os números para permitir que ele grave.
 */
export const PINTA_MAP_WRITE_FORMAT_VERSION = 6

// Rollout B: native 6/7 can be uploaded without weakening their format guard.
// Deploy only after Reader A (cloud read 6 / write 4) is verified in staging.
// Rollback returns to that reader, which preserves cloud 6 and its packaged runtime policy.

/** Tipos de desenho cujo formato evolui com o editor de cenários. */
const VERSIONED_KINDS: ReadonlySet<string> = new Set([
  'tilemap',
  'tileset',
  'vector-tileset',
  'map-set',
])

export function isPintaVersionedKind(kind: string): boolean {
  return VERSIONED_KINDS.has(kind)
}

/** Earliest format with cross-item dependencies that an older writer cannot safely update. */
export const PINTA_MIN_INVENTORY_FORMAT_VERSION = 7
/** LG05 reader A: admit native 9/cloud 8 before enabling the public workshop writer.
 * The legacy writer and its reader remain separate; neither can upload these documents. */
export const PINTA_INVENTORY_READER_VERSION = 8

export function pintaInventoryFloor(tool: string, kind: string, formatVersion: number): number {
  return tool === 'pinta' &&
    isPintaVersionedKind(kind) &&
    formatVersion >= PINTA_MIN_INVENTORY_FORMAT_VERSION
    ? formatVersion
    : 1
}

/** An old server can echo the item's format while leaving related resources unprotected. */
export function pintaInventoryFloorConfirmed(
  tool: string,
  kind: string,
  formatVersion: number,
  confirmed: number | undefined,
  reader = formatVersion,
): boolean {
  if (tool !== 'pinta') return true
  const required = pintaInventoryFloor(tool, kind, formatVersion)
  if (confirmed === undefined) return required === 1
  return Number.isInteger(confirmed) && confirmed >= required && confirmed <= reader
}

/**
 * Personagem e cenário vetoriais com camadas com nome e versões do Construtor (proposta "Pinta e
 * Molda para o Construtor", 17/12/2026). É OUTRA escada, só destes dois tipos: hoje eles não
 * declaram nada (1) e um Pinta sem o leitor novo descarta `vectorLayers` e `versions` calado.
 *
 * Por que 2 (e não 7, acima do leitor de hoje): `PINTA_MAX_READ_FORMAT_VERSION` é um teto ÚNICO
 * para todos os tipos, e subir para 7 abriria aos leitores comuns os mapas 7/8 do ateliê, que só o
 * leitor do inventário entende. Com 2 o cliente antigo ainda LISTA o item, mas:
 * - o corpo vem no envelope `.pinta.json` 10 (`VECTOR_LAYERS_VERSION` em `pinta/export/
 *   projectJson.ts`), que ele recusa inteiro: não baixa, não cria cópia, não grava por cima;
 * - a subida dele declara 1 e o servidor recusa (`CREATION_CLIENT_OUTDATED`): uma cópia local
 *   cortada por uma aba antiga nunca sobe. A `PintaFormatMemory` do member-shell passa a valer
 *   para estes tipos junto (ela liga quando o tipo declara mais que 1) e compara o carimbo
 *   `schema` (1 com os campos novos, `PINTA_VECTOR_SCHEMA` do pacote).
 *
 * ROLLOUT EM DOIS PASSOS (o mesmo "leitor antes do gravador" do topo do arquivo), pelo interruptor
 * `CONSTRUTOR_FORMATO.grava` (`./named-versions`):
 * 1. Passo A (`grava: false`): o sanitizador do Pinta guarda `vectorLayers`/`versions`, o leitor do
 *    envelope aceita o 10, e estes tipos continuam declarando 1. Nenhuma tela cria os campos.
 * 2. Passo B (`grava: true`): estes tipos passam a declarar `PINTA_VECTOR_WRITE_FORMAT_VERSION` e a
 *    tela do Construtor liga. Só depois de A verificado na staging (na produção, a mesma ordem).
 * 3. Rollback de B volta para A, que lê tudo o que B gravou; os itens que B tocou ficam em 2 na
 *    conta e as subidas de A (que declara 1) recebem 409 até B voltar: nada se perde na nuvem.
 *
 * A declaração continua função do TIPO (e do passo publicado), nunca do conteúdo: um desenho que
 * perdeu a última camada nomeada continua declarando 2.
 */
export const PINTA_VECTOR_WRITE_FORMAT_VERSION = 2

/**
 * Inventor (17/12/2026): personagem e cenário vetoriais com campos do Inventor (grupos de camadas,
 * plano, registro, créditos, conferências; carimbo `schema` 2 do vetor). Mesma razão do 2 acima:
 * fica abaixo do teto ÚNICO de leitura, e o cliente do Construtor (que lê até o envelope 10 e o
 * carimbo 1) recusa o envelope novo inteiro e recebe 409 ao subir com 2. Publicado em dois passos
 * pelo `INVENTOR_FORMATO.grava`; com ele ligado, ESTES TIPOS declaram 3 (função do tipo, nunca do
 * conteúdo, como o 2).
 */
export const PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION = 3

/**
 * Arquiteto (17/12/2026): personagem e cenário vetoriais com o trabalho do Arquiteto (campo
 * `arquiteto`: critérios, comparações, decisões, pendências, referências e cores com nome; carimbo
 * `schema` 3 do vetor, envelope `.pinta.json` 12). Mesma razão do 3 acima: fica abaixo do teto
 * ÚNICO de leitura (6), e o cliente do Inventor (que lê até o envelope 11 e o carimbo 2) recusa o
 * envelope novo inteiro e recebe 409 ao subir com 3. Publicado em dois passos pelo
 * `ARQUITETO_FORMATO.grava`; com ele ligado, ESTES TIPOS declaram 4 (função do tipo, nunca do
 * conteúdo: um desenho sem nenhum critério continua declarando 4).
 */
export const PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION = 4

/**
 * Visionário (18/12/2026): personagem e cenário vetoriais com o trabalho do Visionário (campo
 * `visionario`; carimbo `schema` 4 do vetor, envelope `.pinta.json` 13). Mesma razão do 4 acima:
 * fica abaixo do teto ÚNICO de leitura (6), e o cliente do Arquiteto (que lê até o envelope 12 e o
 * carimbo 3) recusa o envelope novo inteiro e recebe 409 ao subir com 4. Publicado em dois passos
 * pelo `VISIONARIO_FORMATO.grava`; com ele ligado, ESTES TIPOS declaram 5.
 * ⚠️ É a ÚLTIMA vaga abaixo do teto 6: a próxima faixa (Realizador) precisa decidir antes se sobe o
 * teto de leitura (com o rollout de leitor que isso pede) ou se grava como o Visionário.
 */
export const PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION = 5

const CONSTRUTOR_VECTOR_KINDS: ReadonlySet<string> = new Set(['vector-sprite', 'vector-background'])

/** Personagem ou cenário vetorial (os tipos com camadas e versões do Construtor)? */
export function isPintaConstrutorVectorKind(kind: string): boolean {
  return CONSTRUTOR_VECTOR_KINDS.has(kind)
}

/** A versão que um desenho deste tipo declara ao subir. */
export function pintaWriteFormatVersion(kind: string): number {
  if (isPintaVersionedKind(kind)) return PINTA_MAP_WRITE_FORMAT_VERSION
  if (VISIONARIO_FORMATO.grava && isPintaConstrutorVectorKind(kind))
    return PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION
  if (ARQUITETO_FORMATO.grava && isPintaConstrutorVectorKind(kind))
    return PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION
  if (INVENTOR_FORMATO.grava && isPintaConstrutorVectorKind(kind))
    return PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION
  if (CONSTRUTOR_FORMATO.grava && isPintaConstrutorVectorKind(kind))
    return PINTA_VECTOR_WRITE_FORMAT_VERSION
  return 1
}

/** Este código consegue ler um item que a nuvem lista com esta versão? Ausente = 1. */
export function pintaCanReadFormatVersion(version: number | undefined | null): boolean {
  return (version ?? 1) <= PINTA_MAX_READ_FORMAT_VERSION
}

/** O documento 6 exige a barreira de nuvem 5, inclusive durante o rollout só do leitor. */
export const PINTA_RESOURCE_NATIVE_SCHEMA = 6
/** Object collision is authored data; readers that discard it must refuse native 7. */
export const PINTA_COLLISION_NATIVE_SCHEMA = 7
const MIN_CLOUD_FORMAT_BY_NATIVE_SCHEMA = [1, 1, 1, 2, 3, 4, 5, 6, 7, 8] as const
export function pintaCanWriteNativeSchema(schema: number, declaredFormatVersion: number): boolean {
  if (!Number.isSafeInteger(schema) || schema < 0) return false
  const minimum = MIN_CLOUD_FORMAT_BY_NATIVE_SCHEMA[schema]
  return (
    minimum !== undefined &&
    Number.isSafeInteger(declaredFormatVersion) &&
    declaredFormatVersion >= minimum
  )
}

export class PintaClientOutdatedError extends Error {
  readonly code = 'CREATION_CLIENT_OUTDATED'
  constructor() {
    super('Atualize a página para guardar este formato de desenho na sua conta.')
    this.name = 'PintaClientOutdatedError'
  }
}
