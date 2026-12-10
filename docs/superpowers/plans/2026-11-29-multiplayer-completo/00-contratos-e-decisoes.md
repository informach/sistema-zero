# Multiplayer: contratos e decisões para implementação

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Revisão de 07/12/2026, sem desktop:** não há programa instalado nem binário assinado. O "Baixar fonte" do Python leva um **pacote local** e nunca fala com o servidor da plataforma, que existe só para jogar dentro dela. O pacote tem um servidor pequeno em Python puro (asyncio e biblioteca padrão, sem Flask), a biblioteca do jogo com os mesmos comandos `mp.*` e o mesmo kernel `.wasm` da plataforma, rodando pelo pacote pip `wasmtime`. Até quatro pessoas jogam na mesma rede de casa, pelo endereço mostrado na tela. Não há conta, código de pareamento nem certificado. Essa decisão substitui o broker desktop da MP-49 e a assinatura de binários da MP-53, e o lote entra no fim do plano, depois do online no navegador. Onde um trecho antigo falar em desktop, broker ou binário assinado, vale esta revisão.

> **Para execução por agentes:** aplicar `executing-plans`; usar estes contratos em todas as tarefas, sem criar variantes locais. Marcar evidências no [plano principal](../2026-11-29-multiplayer-completo.md).

**Objetivo:** fixar interfaces e decisões que tornam os subplanos executáveis.

**Arquitetura:** Core define contratos puros; serviços implementam portas; o kernel é a única autoridade semântica da simulação compartilhada.

**Tecnologias:** TypeScript/Zod, Drizzle/Postgres, Colyseus, Rust/WASM/Rapier, `wasmtime` do pip no pacote local e SDK oficial JavaScript.

**Especificação:** [produto](../../../estudio-evolucao/multiplayer/README.md) e [plano completo](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Aplicam-se todas as restrições do plano principal. Nomes novos neste documento são contratos propostos, não APIs já existentes. Tipos de IDs devem reutilizar os tipos de domínio existentes ou receber marca de tipo em Core; não substituir identificadores existentes por outro formato.

## 1. Decisões técnicas e versões

| Tema | Decisão de implementação | Justificativa e prova exigida |
| --- | --- | --- |
| Salas | Colyseus dedicado no Railway, transporte Bun WebSockets, Postgres e Redis desde a homologação de duas réplicas. | MP-01 e MP-20 qualificam a combinação pelo gateway real. Não usar Workers de compilação como partidas. |
| Simulação | Kernel Rust compilado em um WASM idêntico para servidor, browser e o pacote local do "Baixar fonte" (pelo `wasmtime` do pip). | MP-05/06 comprovam estado canônico igual por tick nas plataformas certificadas. |
| Física | Rapier 2D/3D com `enhanced-determinism`, serialização e compilação sem paralelismo, `simd8` ou relaxed SIMD. | Restrição nossa para reduzir variáveis de qualificação; não alegar que Rapier proíbe todo paralelismo. |
| Código do aluno | Regras limitadas compiladas em IR, mais apresentação local. | Compilação rejeita semântica compartilhada não suportada com localização no bloco/código. |
| Baixar fonte (Python) | Pacote local: servidor em Python puro (asyncio e biblioteca padrão), biblioteca com os mesmos `mp.*` e o mesmo WASM pelo `wasmtime` do pip; até quatro pessoas na mesma rede de casa. | Sem programa instalado, conta, pareamento ou binário assinado; o pacote nunca fala com o servidor da plataforma, então não reimplementa o protocolo do Colyseus. |
| Identidade | Auth e permissões contextuais da plataforma, inclusive participação gratuita patrocinada. | Não criar entitlement falso ou emprestar credencial do responsável. |
| Durabilidade | Journal de comandos confirmáveis + checkpoint + geração de posse. | Estado de física sozinho não garante recuperação consistente de regras, RNG e efeitos. |

Versões candidatas consultadas nos registros oficiais em 29/11/2026: Bun `1.3.11`; Rust `1.100.1`; Rapier 2D e 3D `0.36.1`; `@colyseus/core` `0.18.30`, SDK `0.18.10`, schema `5.0.52`, bun-websockets `0.18.5`, redis-presence `0.18.6`, redis-driver `0.18.7`; Wasmtime Python `51.0.0`. MP-01 deve validar o conjunto exato e gravar os locks. Esses números são candidatos identificados por pesquisa, não prova de compatibilidade executada. Qualquer substituição exige atualização do manifesto e repetição dos testes afetados, sem instalação flutuante.

## 2. Fonte única e dependências de pacotes

```text
packages/core/src/multiplayer/                 tipos, schemas, limites, composição e políticas puras
packages/multiplayer-sim/                    kernel, ABI, bindings gerados e vetores canônicos
packages/multiplayer-client/                 SDK host, transporte, previsão e ponte browser
packages/multiplayer/                        serviço DDD, aplicação, portas, persistência e Colyseus
packages/multiplayer-python/                 pacote local do "Baixar fonte": servidor da sala, biblioteca mp.* e wasmtime
packages/studio/src/official-extensions/multiplayer/  blocos, codecs, compilador e adaptadores
```

Core não importa Colyseus, Rapier, React, Studio ou serviços. `multiplayer-sim` não importa UI nem rede. O serviço importa Core e simulação, nunca o pacote inteiro do Studio para executar código. O compilador roda na publicação e no Estúdio, por entrada de AST/IR estruturada, sem `eval`. O cliente browser usa o SDK host; o pacote local Python tem protocolo próprio e pequeno, só na rede de casa, e não depende de API privada de transporte. Exportações de pacotes em `package.json` são explícitas: Core `/multiplayer`, sim `/abi` e `/bindings`, client `/host`, `/bridge` e `/prediction`.

## 3. Tipos canônicos

O binding com `LearningSubject` e `bindingVersion: 2` abaixo é o alvo da adequação Família/Kids/Escola. Ainda não é o schema implementado na branch local anterior. A integração precisa conferir versão, proveniência e todos os leitores antes de habilitar escritores; recibos V1 não ganham autoria V2 por alteração de nomes.

Arquivo dono: `packages/core/src/multiplayer/types.ts`. Datas são ISO UTC serializadas; internamente o adaptador de relógio usa milissegundos inteiros. `Money`, IDs e `Audience` existentes são importados. Aqui, aliases de IDs são abreviados para facilitar leitura.

```ts
import type { LearningSubject } from '@sistemazero/core/learning-identity'

export type MultiplayerMode = 'cooperative' | 'turn-based' | 'competitive-action'
export type MultiplayerDimension = '2d' | '3d'
export type EngineId = 'game-2d' | 'game-2d-advanced' | 'game-3d'
  | 'game-3d-advanced' | 'world-3d' | 'python-turtle' | 'python-pgzero'
  | 'python-pygame' | 'python-raylib-2d' | 'python-raylib-3d'
export type RoomStatus = 'reserved' | 'lobby' | 'running' | 'recovering'
  | 'draining' | 'closed'
export interface EngineDescriptor {
  engineId: EngineId; language: 'javascript' | 'python'; engineVersion: string
  adapterVersion: string; engineHash: string; protocolVersion: 1
}
export interface MultiplayerManifest {
  formatVersion: 1; mode: MultiplayerMode; enabledModes: readonly MultiplayerMode[]
  minimumPlayers: 2 | 3 | 4; engine: EngineDescriptor
  rulesHash: string; kernelHash: string; protocolVersion: 1; limitsVersion: 1
}
export interface PublicationBinding {
  bindingVersion: 2; publicationId: string; revision: string; author: LearningSubject
  audience: 'kids' | 'adult'; ownershipVersion: number
  space: { kind: 'public' | 'family' | 'school'; id: string | null }
}
export interface RightsInterval {
  startsAt: string; endsAt: string | null; sourceId: string; sourceVersion: number
  benefits: { singlePlayer: boolean; multiplayer: boolean }
}
export interface ExecutionDecision {
  allowed: boolean; mode: 'individual' | 'multiplayer'
  reason: MultiplayerErrorCode | null; effectiveEnd: string | null
  singlePlayerEnd: string | null; policyVersion: number; rightsEpoch: number
  recheckAt: string; binding: PublicationBinding
}
export interface RoomBinding {
  roomId: string; publication: PublicationBinding; manifest: MultiplayerManifest
  generation: number; rightsEpoch: number; host: LearningSubject
}
export interface PlayerInput {
  seq: number; tick: number; action: string; values: readonly number[]
}
export interface RuleCommand {
  operationId: string; expectedRevision: number; action: string
  entityId: number | null; values: readonly number[]
}
export interface StepResult {
  tick: number; publicState: Uint8Array; privateStates: ReadonlyMap<string, Uint8Array>
  effects: readonly ConfirmedEffect[]; publicHash: string
}
export interface ConfirmedEffect {
  effectId: string; tick: number; kind: 'spawn' | 'despawn' | 'score'
    | 'turn' | 'objective' | 'reaction' | 'result' | 'shared-value'
    | 'player-joined' | 'player-left' | 'phase' | 'ownership' | 'team' | 'round' | 'teleport'
  recipient: 'all' | string; payload: Uint8Array
}
```

`space.kind='public'` identifica a publicação, não uma sala pública. Dados privados não entram em `publicState`, hash distribuído ou RNG compartilhado. ID de perfil e entidade são dados técnicos; nome completo/e-mail não pertencem a estado de partida. `mode` é o perfil de rede dominante; `enabledModes` lista as modalidades habilitadas, inclusive combinações. Havendo ação competitiva, ela domina; senão cooperação domina sobre turnos. A partida pode alternar fases com modalidades diferentes sem trocar sala, kernel, identidade ou revisão. O perfil de rede usa o maior orçamento exigido, sem somar cotas.

Interfaces puras de Core, donas em `composition.ts`, `hosting-policy.ts` e `schemas.ts`:

```ts
validateComposition(input: CompositionInput): CompositionResult
parseMultiplayerManifest(input: unknown): ParseResult<MultiplayerManifest>
resolveHostingPolicy(input: HostingPolicyInput): ExecutionDecision
mergeRightsIntervals(intervals: readonly RightsInterval[]): readonly RightsInterval[]
addCalendarMonths(utc: string, months: number): string
```

`CompositionInput` contém linguagem, declarações de extensão, catálogo aprovado, combinações de adaptador homologadas e seleção Pro opcional. `CompositionResult` é união `{ok:true, primary:EngineSelection|null, multiplayer:boolean}` ou `{ok:false, diagnostics:Diagnostic[]}`. `EngineSelection={engineId,language,engineVersion}` descreve a seleção durante a autoria. `EngineDescriptor` acrescenta os hashes e a versão do adaptador após resolução e verificação dos artefatos na publicação. Não inventar hash para validar uma instalação no editor. O catálogo e o inventário Pro são entradas do host confiável, nunca campos autoritativos do documento do aluno.

`Diagnostic={code:MultiplayerErrorCode,path:string,message:string}`. `ParseResult<T>={ok:true,value:T}|{ok:false,diagnostics:Diagnostic[]}`. `HostingPolicyInput={now:string,binding:PublicationBinding,manifest:MultiplayerManifest|null,intervals:readonly RightsInterval[],policyVersion:number,rightsEpoch:number,legacyGraceEnd:string|null}`. O chamador só pode construir esse input após prova de propriedade e visibilidade.

Na integração com documentos individuais legados, a inspeção de papéis não reescreve versões históricas como se fossem a versão atual. Novas instalações conferem a versão disponível; a validação de publicação Multiplayer exige catálogo e adaptador aprovados para a versão exata. Declaração, disponibilidade e consentimento são verificações separadas. Uma importação não pode eliminar a declaração para conseguir abrir ou executar. Até haver ambiente e autorização, retorna diagnóstico e preserva o original. O lifecycle do complemento usa `attachRun(context)`, sem criar outro palco, e registra recursos no contexto descartável da execução. IDs de blocos usam `multiplayer_`; a IR JavaScript reserva o namespace `mp:`.

## 4. Parâmetros publicados e limites operacionais

Arquivo dono: `packages/core/src/multiplayer/limits.ts`. Parâmetros não definidos pela dona são **defaults propostos para homologação**, identificados abaixo. Alteração posterior é versionada e exige compatibilidade com salas existentes.

| Parâmetro | Valor do plano |
| --- | --- |
| Salas por perfil autor / pessoas por sala | **3 / 4**, decisão da dona; sem configuração arbitrária por projeto. |
| Salas hospedadas pela mesma pessoa simultaneamente | 1, para impedir retenção de salas ociosas; não altera os três slots do autor. |
| Reconexão / vazio / lobby sem início | 60 s / 120 s / 300 s. Pausa local não congela esses relógios. |
| Tick autoritativo / passos físicos | 30 Hz / dois subpassos de 1/60 s por tick nos modos físicos. |
| Envio de deltas / snapshot de referência | 15 Hz / 1 Hz, com limites de bytes e sem estado privado indevido. |
| Entradas por jogador | 30/s; bucket de rajada 10; um comando de movimento por tick por jogador. |
| Ação de controle | Até 4 KiB; 5/s, rajada 5; reação 1 a cada 2 s. |
| Entidades / corpos dinâmicos / colliders totais | 128 / 64 / 512. Geometria estática compilada também tem teto. |
| Campos compartilhados / opções | 32 campos por entidade, 64 globais e 32 escolhas por campo; schema publicado, sem chaves criadas livremente em jogo. |
| Fila de entrada / comandos | 64 inputs por jogador e 32 comandos confirmáveis pendentes por sala; recusa explícita ao exceder. |
| Artefato de regras / checkpoint | 256 KiB canônico / 2 MiB incluindo estado interno do solver. |
| Memória do kernel | 32 MiB fixos por instância, memória inicial=máxima, sem crescimento em jogo. |
| Trabalho por tick | 10.000 operações de regras, 32 efeitos por comando, profundidade de expressão 16. |
| Fila de envio por conexão | 256 KiB; coalescer deltas substituíveis, nunca descartar confirmação de turno; fechar cliente lento de forma explícita. |
| Saída agregada por sala | 256 KiB/s sustentados, bucket de rajada 512 KiB; sem truncar confirmação ou campo privado. |
| Chamada ao kernel | Uma chamada em voo por sala; deadline externo de 100 ms, sem executar o kernel na thread principal de rede. |
| Ticket de upgrade / reserva de vaga | 30 s, uso único / 30 s; ticket limitado também pelo fim conhecido do direito. |
| Lease de direito / processo | Até 15 s / 10 s; renovação de processo a cada 3 s. |
| Checkpoint / journal durável | A cada 5 s e transição de fase / persistir comando confirmável antes do ACK. |
| Input journal em lote | Flush a cada 1 s; suspender avanço especulativo quando o prefixo durável ficar cinco segundos atrasado. |
| Histórico de previsão / rewind competitivo | Até 2 s / até 200 ms em consultas de acerto, sem reescrever mundo já confirmado. |
| Convidados gratuitos por conta responsável | Até 3 perfis de participação, separados da franquia paga de perfis de criação. |
| Inatividade de convite / validade máxima | 24 h / 7 dias; rotação ou encerramento revoga imediatamente. |
| Argumentos numéricos por ação / magnitude absoluta | 16 / 1.000.000, defaults técnicos de homologação; cada ação publicada pode restringir mais. |
| Sequência, tick, revisão e ID de entidade no protocolo | Inteiros sem sinal de 32 bits; não aceitar wrap silencioso. |
| Identificador de ação / operação confirmável | Slug ASCII de até 64 caracteres / UUID pelo contrato de identidade existente. |

Validador recusa excesso com diagnóstico; não trunca projeto em silêncio. Ao esgotar orçamento durante jogo, encerrar a sala com causa técnica e recibo. Tick que ultrapassa orçamento de CPU não executa passos ilimitados para compensar atraso. Lobbies e salas em recuperação ocupam slot até término seguro; uma desconexão não libera slot para duplicação.

Os parsers de fronteira aceitam apenas objetos estritos e números finitos. O adaptador HTTP/WSS limita os bytes recebidos antes de decodificar JSON. `parseRuleCommand(input,context?)` pode receber `allowedEntityIds` calculados pelo host para rejeitar referências fora da vista autorizada. Sem esse contexto, o resultado comprova somente estrutura. Mesmo com contexto, aplicação e kernel precisam conferir geração, ação, propriedade e estado atual; o parser não concede uma capacidade.

## 5. Formato de regras e API autoral

Fonte da estrutura: `packages/multiplayer-sim/schema/rules.json`, JSON Schema 2020-12 em subconjunto fechado, sem referências externas. Fonte da semântica: `packages/core/src/multiplayer/rules.ts`. O gerador produz tipos e validadores estruturais TS, Rust e Python, com hashes do schema e do gerador. `gen:bindings --check` compara os quatro arquivos byte a byte; o CI executa essa conferência e o mesmo corpus nos três hosts. Uma validação estrutural não substitui análise semântica, autorização nem projeção por destinatário no kernel.

`RulesArtifact={version:1,abiVersion:1,protocolVersion:1,limitsVersion:1,compilerVersion:string,dimension:MultiplayerDimension,mode:MultiplayerMode,enabledModes:MultiplayerMode[],phases:PhaseDefinition[],initialPhaseId:string,entities:EntityDefinition[],globals:SharedFieldDefinition[],teams:TeamDefinition[],objectives:ObjectiveDefinition[],actions:ActionDefinition[],initialState:InitialRuleState,assets:CollisionAsset[]}`. O hash inclui as versões. A publicação deverá conferir também compilador e kernel aprovados. Canonicalização ordena definições por ID ASCII e valores iniciais por campo/entidade. Preserva ordem dos argumentos posicionais, efeitos, vértices e escolhas de RNG. A execução usa essa mesma ordem de definições, independentemente da ordem de entrada.

`PhaseDefinition={id:string,mode:MultiplayerMode,turnDurationTicks:number|null,joinPolicy:'lobby-only'|'safe-checkpoint',nextPhaseId:string|null,transition:RuleExpression}`. Fase única também usa esse formato. Os modos habilitados precisam estar representados nas fases. Uma transição e o respectivo `phase-entered` são enfileirados, sem cascata síncrona: o kernel admite no máximo uma mudança de fase por tick. Ciclos incondicionais conhecidos são recusados; condições, inclusive as de fases, têm custo limitado.

- `EntityDefinition`: ID estável, dono `world|player`, tipo `static|kinematic|dynamic`, componentes permitidos, transformação e collider `box|sphere|capsule|convex|heightfield`. Turtle usa entidades sem corpo físico. Mundo voxel compila chunks em colliders limitados, sem enviar a malha visual por tick.
- `ActionDefinition`: ID, papéis permitidos, tipos e limites de argumentos, condições, efeitos e custo máximo calculável. Ações nunca são strings de código executáveis.
- Expressões: literal, leitura tipada de componente, comparação, aritmética finita, booleanos, distância, disponibilidade, fase/vez e RNG nomeado. Laços são apenas por coleção com tamanho limitado e ordenação canônica; recursão e acesso a rede/arquivo/relógio externo não existem.
- Efeitos: criar/remover entidade, mudar componente permitido, aplicar entrada/controlador, pontuar, progredir objetivo, mover fase/turno e encerrar partida. Recompensas de curso e moeda da plataforma não são efeitos permitidos.
- Privacidade: cada campo define audiência `public|owner|server`; sorteio privado permanece no servidor. Resultado assinado não transforma jogo autoral em prova de conclusão de curso.

`EntityDefinition` declara capacidade máxima, campos e referências a colliders; instâncias iniciais declaram ID, geração, posição, quaternion unitário, dono e `playerBinding`. Existe no máximo um vínculo por template/jogador, sem impedir outras entidades do mesmo dono. Alvo `actor` resolve esse vínculo, nunca a primeira entidade encontrada. Alvos fixos, argumentos qualificados, iteradores e vínculos de um jogador explícito são tipados. Argumento `entity-ref` com `ownership:'actor'` exige prova de propriedade no kernel a cada comando. Referências guardadas em campos usam `ownership:'any'` e continuam sujeitas a geração e tipo atuais.

Cada entrada em `EntityDefinition.colliders` é `{id,assetId,position,rotation}`. Posição e quaternion são locais ao corpo, não à câmera. A geometria pode ser reutilizada em poses distintas; pose entra no hash das regras. A lista tem até 16 entradas por template, com IDs únicos e ordenação canônica. O formato anterior, interno à preparação de MP-05, não foi publicado para consumidores externos.

`compileCollisionMap` recebe AABBs limitados produzidos pelo mesher do motor, agrupa até 16 por corpo estático, reaproveita formas, reserva a capacidade dos demais objetos e retorna assets, definições, instâncias e SHA-256 da geometria. O kernel não recebe nem executa a malha GLB. Geometria seriada tem uma reserva conservadora de 1 MiB no orçamento, considerando o máximo de instâncias de cada template; estado e solver usam o restante do checkpoint de 2 MiB. Formas/escala degeneradas são recusadas e heightfield não pode ser corpo dinâmico. A homologação da publicação continua responsável por provar execução/checkpoint reais dentro dos limites.

Ações distinguem `input`, `tick`, `started`, `player-joined`, `player-left` e `phase-entered`. Só ações de entrada têm argumentos e papéis permitidos. Laços têm escopo lexical próprio: `for-players` tem teto quatro, `for-entities` declara exatamente a capacidade máxima do template, com ordem por ID de entidade. Um laço nunca redefine o ator autenticado. Não há chamada recursiva de ação. `if` usa `onTrue` e `onFalse`.

O vetor numérico de entrada tem largura máxima 16, calculada depois da codificação dos argumentos. Número, booleano (0/1), escolha e jogador ocupam uma posição. Referência de entidade ocupa quatro palavras sem sinal de 16 bits: `idLow,idHigh,generationLow,generationHigh`. Isso preserva todos os 32 bits de ID e geração sem ampliar a magnitude numérica permitida na rede. ID e geração zero são recusados. O codec comum fica em `action-values.ts`; converter não prova propriedade nem existência, que o kernel confere no estado atual. Não ordenar argumentos posicionais durante compilação ou transporte.

Leituras privadas carregam o destinatário na análise; condições também propagam essa restrição aos efeitos. Campos públicos, placar, objetivo, fase, resultado e metadados de entidade não podem depender implicitamente de segredo. Uma entrada só lê ou escreve campos `owner` do próprio ator e não lê `server`. `reveal` é uma operação explícita de regra automática, que permite publicar ou entregar um valor privado conforme intenção autoral. `bind-player` explicita `ownerPolicy:'reset'|'transfer-private'`; o kernel deverá remover atomicamente a visão do dono anterior e aplicar essa política, sem reaproveitar um payload antigo.

O orçamento soma nós reais das expressões e o pior ramo de cada condição; multiplica o corpo do laço pelo teto inteiro, mesmo em ramo morto. No tick, considera todos os gatilhos automáticos, até quatro entradas de movimento e 32 comandos confirmáveis, além de até quatro eventos de entrada/saída. Conta capacidades máximas de templates para entidades, corpos dinâmicos e colliders. Reset de dono inclui o trabalho de limpar campos privados. São defaults técnicos de homologação: 16 fases, 64 ações, quatro equipes, 32 objetivos, 16 colliders por template, 64 vértices convexos e heightfield de até 65×65 amostras. Degeneração geométrica e capacidade real de controlador precisam ser verificadas também na construção pelo Rapier, em MP-05/06.

Antes de recursão, o contrato limita 40.000 nós JSON nas regras e 200.000 no estado, profundidade 64 e reserva conservadora de bytes: strings e pontuação JSON em UTF-8, com 24 bytes por número IEEE-754. Essa medida é igual nos três hosts e nunca excede os tetos de 256 KiB para regras e 2 MiB para estado. Frames de entrada do kernel têm teto bruto de 64 KiB. A cópia expande aliases, recusa ciclos, instâncias executáveis, símbolos, propriedades ocultas, getters e números não finitos. As bordas de rede/ABI ainda devem limitar o corpo bruto antes de decodificar JSON. Expressões e efeitos têm profundidade máxima 16.

Valores compartilhados são `SharedValue = number | boolean | {kind:'choice',id:number} | {kind:'entity-ref',entityId:number,generation:number} | {kind:'player-ref',slot:1|2|3|4}`. Escolhas e seus textos pertencem ao conteúdo fixo da publicação, com até 32 opções por campo; participante só envia o ID permitido, nunca texto livre. Declarações, valores iniciais, equipes e objetivos são tipados no IR. Setter em contexto de regra vira efeito validado; setter em callback local solicita uma ação declarada, sem alterar estado autoritativo diretamente.

API autoral comum, exposta por blocos e por SDK nas duas linguagens:

```ts
interface MultiplayerAuthoring {
  playerNumber(): 1 | 2 | 3 | 4
  connectedPlayers(): number
  bindPlayer(entity: LocalEntityHandle, player: number): void
  sendAction(actionId: string, values: readonly number[]): void
  onEffect(kind: ConfirmedEffect['kind'], handler: (effect: ConfirmedEffect) => void): Unsubscribe
  readShared(entityId: number, field: string): SharedValue
  isMyTurn(): boolean
}
```

`LocalEntityHandle` é referência opaca produzida pelo adaptador, com geração, motor e ID local; não pode ser serializada como objeto do motor. `Unsubscribe=()=>void`. Configuração de sala fica na UI confiável, fora dos comandos autorais. O compilador fornece primitivas de regras declarativas correspondentes às definições acima, separadas de callbacks de apresentação. Erros apontam localização e explicam como migrar um comando local para uma regra compartilhada.

O kernel recebe uma seed pública de quatro palavras de 32 bits e uma privada de oito, fornecida pelo host autorizado. Os streams ChaCha20 são separados por domínio e inteiramente incluídos no checkpoint. Só a chave e posição do RNG público entram na projeção pública. A seed privada deve ser gerada criptograficamente e preservada cifrada pelo serviço de salas; nunca vem do aluno. O checkpoint interno usa Postcard completo e HMAC-SHA256 vinculado à seed privada, sala, regras e kernel. A autenticação ocorre antes de desserializar e substituir o mundo. A cifragem no armazenamento continua sendo responsabilidade da porta de persistência.

Cada ocupação de vaga tem `seatEpoch`, incrementado na saída definitiva. Inputs, comandos, estado e efeitos privados levam esse vínculo. Uma troca de dono aplica reset ou transferência privada explícita e descarta efeitos pendentes do dono anterior. Não confundir reconexão da mesma pessoa com saída definitiva. Inputs são ordenados por vaga, comandos por cursor e eventos de participação pela ordem do journal; não existe resolução pela ordem de chegada da rede. O cache nativo de 256 operações recentes é limitado e não substitui a unicidade durável de operationId no serviço de salas.

`EntityDefinition.physics` declara sensor, gravidade, atrito, restituição, amortecimento, velocidade de movimento/salto e velocidade máxima. O kernel usa esses mesmos parâmetros em vez de constantes por motor. Estado público inclui transformações, velocidades, vínculo do jogador, equipes, objetivos, rodada, fase/vez e admissão. A saída autoritativa completa da ABI inclui todas as projeções privadas e diagnósticos e só pode circular entre componentes confiáveis. A borda precisa escolher o destinatário antes de enviar qualquer pacote. Checkpoints completos jamais são snapshots enviados à criança.

O host usa memória fixa de 32 MiB, dez milhões de unidades de fuel por tick e cem milhões em preparação/checkpoint. O orçamento de tick foi calibrado em MP-06: o mapa de 512 colisores mediu pico de 6,22 milhões e P95 abaixo de 1 ms no Wasmtime, mantendo memória fixa e esgotamento de fuel testado. Falha de fuel ou trap descarta a instância inteira, sem nova chamada ao Rust, inclusive dispose. Falhas estruturais de entrada e de restauração preservam a partida saudável. A interface TypeScript também solta a referência à memória ao descartar a instância. Esses orçamentos são defaults técnicos a homologar com carga, sem ampliar cotas para ocultar vazamentos.

O estado também informa o anfitrião atual e a ocupação histórica do vencedor. Restore não pode voltar ao anfitrião inicial nem atribuir a vitória a outra pessoa que entrou na mesma vaga. A revisão pública confirma processamento de comando com revisão válida, mesmo quando uma condição privada recusa seu efeito; incrementar somente no sucesso vazaria essa condição. Outcomes são privados do solicitante. Controles de movimento normalizam a direção antes da integração, preservando a velocidade declarada em diagonais.

### 5.1 Catálogo mínimo integral de blocos

Os IDs abaixo são estáveis e possuem codec, contrato, ajuda e teste nos dois idiomas de programação. São cinco subcategorias da proposta, não extensões independentes. Alias de texto traduzido não muda ID. Não expor criar/admitir/encerrar sala como efeito executável livre pelo jogo.

| Subcategoria | IDs técnicos, todos com prefixo `multiplayer_` | Semântica e restrição |
| --- | --- | --- |
| Sala e jogadores | `when_started`, `when_player_joined`, `when_player_left`, `my_player`, `player_count`, `for_each_player`, `is_connected` | Eventos locais de estado confirmado; enumeração máxima de quatro jogadores autorizados. |
| Mundo compartilhado | `bind_player`, `spawn_shared`, `define_shared`, `set_shared`, `shared_value`, `when_shared_changed`, `request_action`, `define_action_rule` | Declaração/efeito de regra ou pedido de ação conforme contexto; dono, schema e orçamento obrigatórios. |
| Cooperação | `set_team`, `team_score`, `set_team_score`, `define_objective`, `when_objective_completed` | Equipe/objetivo no IR; pontuação só se confirma pelo servidor, com dedupe de efeito. |
| Turnos | `start_round`, `current_player`, `is_my_turn`, `submit_turn`, `pass_turn`, `end_round` | Pedido validado por fase/vez/revisão ou efeito da regra; relógio do servidor e dados ocultos. |
| Ação e competição | `use_player_controls`, `follow_player`, `confirm_point`, `round_result`, `declare_winner` | Controles mandam intenção; câmera local; ponto/vitória são efeitos autorizados, nunca afirmação confiada ao cliente. |

API declarativa do autor usa objetos estruturados, por exemplo `mp.rules.action({id:'collect', when: conditions, effects})`, e equivalente Python `sz.rules.action(id='collect', when=conditions, effects=effects)`. `conditions` e `effects` são nós do IR gerados pelos blocos ou builders tipados, não funções/código em string. Compilador aceita o subconjunto estático documentado e recusa referência dinâmica. Equipes, placar, escolhas e referências compõem o mesmo schema, sem implementações paralelas em cada motor.

MP-08 entrega a entrada assíncrona de servidor `@sistemazero/studio/multiplayer-compiler`. Ela confere novamente o documento v3 e analisa as fontes com Babel ou o analisador Python existente em CPython 3.14.2 isolado. O executável vem da configuração confiável, nunca do projeto. `rules.configure` declara o mundo, `rules.action` declara condições e efeitos e os builders reconhecidos compõem o mesmo IR. Alias do namespace, mutação de constante de regra e declaração dentro de função/condição são recusados. Blocos, Ponte e Código convergem pelas fontes geradas; seus caches não são prova de autoridade.

O resultado separa regras canônicas de `{projectHash,sourceMapHash,manifestHash}`. Linguagem e localização não entram em `rulesHash`, permitindo identidade semântica entre JavaScript e Python. A evidência captura o documento antes da primeira espera e inclui apresentação e materiais. A comparação de publicação exige uma compilação genuína do servidor, nunca um recibo enviado pelo navegador. MP-31 liga esse gate a cada revisão publicada; o gate deve ocorrer dentro do worker confiável se houver isolamento de compilação.

`set_team_score` vira `set-score`, que avalia o valor uma vez e atribui diretamente. `confirm_point` vira `score`, que soma. Não baixar atribuição para subtração ou reset seguido de soma: a diferença pode ultrapassar o limite numérico e a expressão pode ler o placar anterior. `round_result` consulta o resultado confirmado na apresentação. Cada adaptador deve integrar o diagnóstico de autoridade nativa aos seus vínculos reais, permitindo arte/câmera local e bloqueando uma segunda simulação compartilhada. Esse requisito continua obrigatório na homologação de cada motor.

### 5.2 Início, entrada em andamento e troca de anfitrião

Antes de iniciar, exigir mínimo de duas, três ou quatro pessoas configurado e prontidão dos admitidos. Servidor mantém ready por sessão/geração; reconnect conserva identidade e não cria prontidão de outra pessoa. Entrada nova em rodada é negada por padrão. Modelos com `safe-checkpoint` só admitem durante janela emitida pelo kernel em ponto seguro; fora dela a solicitação fica pendente sem ocupar uma quinta vaga. Reconexão não é entrada nova. Não existem espectadores conectados fora das quatro vagas.

Ao sair o host, transferir atomicamente seu lease para pessoa conectada e elegível por supervisão, ainda não anfitriã de outra sala, em ordem `(joinedAt,profileId)`. O novo host não recebe privilégios financeiros, de responsável ou de autoria. Sem elegível, bloquear novas admissões e encerrar após sessenta segundos de aviso; sala vazia também obedece ao prazo de 120 s, prevalecendo o primeiro deadline aplicável. Alterar host nunca muda slot/direito do autor.

## 6. ABI do kernel

Arquivos donos: `packages/multiplayer-sim/schema/abi.json`, `native/src/lib.rs` e bindings gerados TS/Python. Versão ABI 1; endianness little-endian; buffers são bytes com schema explícito, sem objetos arbitrários ou `pickle`.

```text
sz_abi_version() -> u32
sz_dimension_mask() -> u32
sz_buffer_ptr() -> u32
sz_buffer_capacity() -> u32
sz_init(input_len:u32) -> i32
sz_step(input_len:u32) -> i32
sz_export_state(player_slot:u32) -> i32
sz_checkpoint() -> i32
sz_restore(input_len:u32) -> i32
sz_prediction_init(input_len:u32) -> i32
sz_prediction_accept(input_len:u32) -> i32
sz_prediction_step(input_len:u32) -> i32
sz_output_ptr() -> u32
sz_output_len() -> u32
sz_dispose() -> i32
```

`sz_dimension_mask` identifica os backends efetivamente compilados: bits de dimensão 2 e 3, valor 12. A identificação e a memória fixa são a entrega inicial MP-01; as operações de simulação/buffer/restauração só ficam disponíveis com MP-04 a MP-06. Não há implementação fictícia dessas operações no bootstrap.

MP-07 acrescenta as três operações de previsão antes da primeira publicação da extensão. A instância escolhe autoridade ou previsão e não pode acumular os dois papéis. Init de previsão recebe regras/hash e projeção pública, sem seed privada ou checkpoint autoritativo. Seus resultados contêm somente transformações para renderização. O relógio de coleta dos controles permanece separado do relógio de replay do solver; reconciliar não altera timestamps destinados à rede. `PrivateState.lastInputSeq` confirma a entrada efetivamente processada da própria vaga. `transformEpoch` e geração tornam teleportes e reaparecimentos persistentes mesmo quando um efeito transitório não foi recebido.

Timeout de turno é evento do journal com revisão, deadline, vaga e época esperados. A passagem do tick não troca a vez sozinha. Hitscan só aceita comando admitido com `authorizedRewindTick`, atribuído pelo broker a partir de uma referência confirmada, nunca copiado de dados livres do jogador. O kernel limita a consulta aos seis ticks anteriores, deriva a origem do ator histórico e repete alcance, oclusão, cooldown, geração e época. O histórico não contém estado privado nem solvers antigos. A atribuição desse campo na borda será verificada em MP-18.

O histórico também precisa corresponder à mesma rodada e à mesma passagem pela fase, com jogo ativo. Voltar ao mesmo ID de fase não reaproveita sua história anterior. Requisição baseada na rodada ou fase antiga não pode ser reclassificada como acerto na nova. O prazo da última vez não bloqueia ações autorizadas de reinício depois de encerrar uma rodada; os efeitos de controle, pontos e objetivos continuam recusados enquanto ela está encerrada.

O host copia input para um buffer reservado e verifica capacidade; cada chamada retorna código 0 ou erro enumerado. Init recebe regras, versão, modo, seed e estado inicial. Step recebe tick esperado, lista ordenada de entradas e comandos autorizados. Checkpoint contém regras/hash, kernel/hash, tick, acumuladores, IDs livres, corpos/colliders/joints, estado do solver, componentes, fases, RNG público/privado e cursor de comandos duráveis. Restore verifica tudo antes de tornar o estado executável.

Buffer ABI tem capacidade de 2 MiB; chamada não pode devolver tamanho maior nem reter ponteiro de input para uso posterior. IPC de simulação admite até 4 MiB por frame para init/restore/checkpoint, até 64 KiB para step e fila total de 8 MiB por subprocesso; comprimento é validado antes de alocar. Canal de controle de broker desktop permanece limitado a 64 KiB, pois não transporta checkpoint privado. Fechamento de pipe encerra filho órfão; supervisor coleta exit code e libera recursos.

Rust usa operações limitadas, `panic=abort`, serialização canônica, ordenação estável e matemática determinística. Sem imports WASI, relógio, aleatoriedade, sistema de arquivos ou rede. O host define tempo de simulação. O relógio real controla leases, prazos de turno e acesso fora do kernel e os converte em eventos explícitos. Hash compara estado canônico e efeitos, não bytes não inicializados da memória linear. NaN e infinito são recusados.

Servidor mantém o kernel completo. Cliente recebe apenas estado autorizado e usa previsão das entidades públicas sob seu controle, nunca checkpoint privado. Uma flag do Colyseus não substitui essa separação. Wasmtime usa fuel e limite de recursos; em Bun/browser, não pressupor interrupção de WebAssembly síncrono por timer da mesma thread. No browser, usar Worker supervisionado. No servidor Bun, usar pool de **subprocessos** com IPC limitado, afinidade de sala, no máximo oito salas por processo e kill pelo supervisor em deadline de 100 ms. Não basear a recuperação em encerramento experimental de Bun Worker. Processo travado é terminado e suas salas entram em recuperação com fence; resposta atrasada não confirma efeitos. Não herdar credenciais de banco/R2 para o processo de simulação: o supervisor recebe estados e executa I/O autorizado. Ultrapassar orçamento recupera/encerra as salas afetadas sem travar a borda inteira.

## 7. Interfaces de aplicação e serviços

```ts
interface HostingPolicyService {
  authorizeExecution(input: { publicationId: string; revision: string;
    mode: 'individual' | 'multiplayer'; actor: ActorContext | null }): Promise<ExecutionDecision>
}
interface RoomService {
  create(input: { publicationId: string; revision: string; actor: ActorContext;
    idempotencyKey: string }): Promise<RoomBinding>
  join(input: { inviteToken: string; actor: ActorContext }): Promise<JoinDecision>
  close(input: { roomId: string; actor: ActorContext; reason: CloseReason }): Promise<void>
}
interface Adapter {
  readonly engineId: EngineId
  attach(context: AdapterContext): Promise<void>
  collectInput(tick: number): readonly PlayerInput[]
  applyConfirmed(state: Uint8Array, effects: readonly ConfirmedEffect[]): void
  applyPredicted(state: Uint8Array): void
  detach(): void
}
```

`ActorContext` é composto pelo host a partir do sujeito `LearningSubject`, da sessão atual e da finalidade/guarda/contexto realmente comprovados por Auth. A conta do ator não é o beneficiário ou o pagador por fallback. O binding V2 acima é o alvo da adequação, não uma API já implementada. Readers, recibos e storage V1 são inventariados e migrados com prova de origem; não renomear payload histórico. Contexto escolar é futuro e recusado até seu aceite. Não aceitar campos de autoridade do body. `JoinDecision={status:'pending',requestId:string}|{status:'admitted',binding:RoomBinding,seat:SeatReservation,upgradeTicket:string}`; `SeatReservation` é o DTO público do SDK pinado, encapsulado pelo cliente. `CloseReason='host'|'owner'|'parent'|'moderation'|'access-ended'|'idle'|'capacity-protection'|'runtime-budget'|'recovery-failed'`. `AdapterContext={binding:RoomBinding,playerSlot:1|2|3|4,bridge:HostBridge,sim:PredictionSession,assetResolver:ApprovedAssetResolver}`. As três portas finais pertencem a client/sim e só resolvem capacidades tipadas; nenhuma recebe URL arbitrária do projeto.

### 7.1 Contrato da apresentação por motor

Dono: `packages/studio/src/official-extensions/multiplayer/adapter-runtime-contract.ts`, criado no MP-33. Aliases `Game2dRuntimeBridge`, `Game2dAdvancedRuntimeBridge`, `Game3dRuntimeBridge`, `Game3dAdvancedRuntimeBridge`, `World3dRuntimeBridge`, `PythonTurtleBridge`, `PythonPgzeroBridge`, `PythonPygameBridge`, `PythonRaylib2dBridge` e `PythonRaylib3dBridge` especializam o generic abaixo com o respectivo EngineId. O adapter não precisa conhecer classes de outro motor.

```ts
interface LocalEntityHandle { engineId: EngineId; localId: number; generation: number }
interface AuthorizedEntityView {
  entityId: number; ownerSlot: number | null
  position: readonly [number, number, number]
  rotation: readonly [number, number, number, number]
  presentation: Readonly<Record<string, number | boolean>>
}
interface EngineRuntimeBridge<E extends EngineId> {
  readonly engineId: E
  findBoundEntity(entityId: number): LocalEntityHandle | null
  createReplica(view: AuthorizedEntityView): LocalEntityHandle
  applyReplica(handle: LocalEntityHandle, view: AuthorizedEntityView): void
  removeReplica(handle: LocalEntityHandle): void
  presentEffect(effect: ConfirmedEffect): void
  subscribeInput(listener: (input: PlayerInput) => void): Unsubscribe
  subscribeLifecycle(listener: (event: 'stop' | 'restart' | 'dispose') => void): Unsubscribe
}
```

Eixo Z é zero no 2D; convenção de unidades e eixo vertical é declarada no descriptor do adapter e convertida na fronteira. `presentation` só aceita campos do catálogo, sem strings de código ou texto livre. Aparência/imagem vem de assets aprovados do projeto, não de URL enviada pelo jogador. Handles não atravessam rede. Cada motor implementa o bridge em seu próprio ciclo; classes e superfícies locais ficam privadas.

HTTPS externo, prefixo `/api/multiplayer/v1`, por gateway e BFF:

| Método/caminho | Contrato e autorização |
| --- | --- |
| `POST /rooms` | Create do serviço; autor resolvido por recibo; chave idempotente obrigatória; nova reserva usa revisão ativa autorizada, sem abrir revisão histórica arbitrária. |
| `GET /rooms/:id` | Estado de lobby para pessoa admitida ou responsável autorizado; sem listagem pública. |
| `POST /rooms/:id/invites` | Host ou responsável autorizado; gerar token opaco, persistir hash, escopo e expiração. |
| `POST /invitations/resolve` | Body com convite, resposta mínima; rate limit de IP/conta e sem enumerar identidade infantil. |
| `POST /invitations/request` | Participante autenticado; gera solicitação pendente quando consentimento/admissão faltar. |
| `POST /invitations/:requestId/approve` | Responsável/vínculo competente e host conforme política; não basta conhecer código. |
| `POST /rooms/:id/seat` | Validação atual completa; reserva quatro lugares incluindo reconexão. |
| `POST /rooms/:id/reconnect` | Token separado, perfil e geração; recusa expulsão/revogação. |
| `POST /rooms/:id/leave`, `/close`, `/kick`, `/report` | Escopos distintos, operações idempotentes e motivo auditado. |
| `GET /subjects/:kind/:id/hosting` | Próprio autor ou responsável com guarda atual; escola somente no contexto escolar qualificado; salas e disponibilidade sem cobrança para criança. |
| `POST /bridge/session` | Capacidade host por execução, revisão e nonce; não é endpoint genérico de proxy. |
| `GET /socket/:nodeBinding/:roomId` | Upgrade WSS com ticket curto de uso único; não é rota HTTP de fallback. |

S2S: `POST /internal/studio/authorize-execution` em Members, `POST /internal/rights-events` e `/internal/visibility-events` em Multiplayer; consumidores HMAC em allowlist, assinatura sobre body e anti-replay. Admin tem API específica de listar, detalhar, encerrar e auditar; não proxy aberto. Payloads usam Zod estrito, limite de body e erros enumerados.

Erros canônicos: `COMPOSITION_CONFLICT`, `ADAPTER_UNSUPPORTED`, `RULES_INVALID`, `RULES_BUDGET_EXCEEDED`, `PROTOCOL_MISMATCH`, `PUBLICATION_HIDDEN`, `OWNERSHIP_UNRESOLVED`, `HOSTING_UNAVAILABLE`, `ACCESS_ENDED`, `PARENT_PERMISSION_REQUIRED`, `SPACE_FORBIDDEN`, `INVITE_INVALID`, `TICKET_INVALID`, `ADMISSION_PENDING`, `PLAYER_LIMIT`, `AUTHOR_ROOM_LIMIT`, `HOST_ROOM_LIMIT`, `CAPACITY_REACHED`, `RATE_LIMITED`, `STALE_GENERATION`, `RECONNECT_EXPIRED`, `RUNTIME_BUDGET_EXCEEDED`, `RECOVERY_FAILED`, `SERVICE_UNAVAILABLE`. Arquivo `errors.ts` define `MultiplayerErrorCode` e mapa HTTP 400/401/403/404/409/410/422/429/503. Não retornar stack ou motivo que revele perfil privado.

## 8. Direitos e intervalos

`resolveHostingPolicy` trabalha com união dos intervalos que realmente concedem a capacidade solicitada. Intervalo futuro não vale agora; intervalo passado não cobre um buraco no futuro. Sobreposição/contiguidade estende o direito contínuo; não usar apenas `max(expiresAt)` de todas as compras. Fontes revogadas deixam de contribuir conforme sua versão efetiva. Benefícios multiplayer e individual são resolvidos separadamente.

Ao terminar o último intervalo aplicável em T: multiplayer nega em `now >= T`; individual nega em `now >= addCalendarMonths(T,12)`. Se outro intervalo começou antes ou em T, a continuidade não foi interrompida. Termo nulo significa intervalo sem fim apenas quando o contrato realmente é ilimitado; dado ausente de legado não prova vitaliciedade. O cálculo de meses reutiliza o utilitário canônico da plataforma com clamp no fim de mês; testar 29/02, 31/01, UTC e mudanças de horário local.

Evento financeiro V2: `{eventId,subscriptionId,accountId,sourceVersion,occurredAt,effectiveAt,coveredUntil,kind:'renewal-stopped'|'period-confirmed'|'access-revoked'|'access-restored',reason}`. `sourceVersion` é monotônico por fonte, não horário enviado pelo cliente. Outbox do produtor e inbox/projeção do consumidor são transacionais; reordenação e replay não revogam um período renovado. `renewal-stopped` não revoga antes de `coveredUntil`; estorno/revogação administrativa têm `effectiveAt` explícito.

Esse envelope é o ciclo de assinatura. Compras avulsas, concessões manuais e licenças escolares explícitas mantêm seus contratos de origem e são normalizadas em Members para `HostingSourceChange={eventId,source:{kind:'purchase'|'subscription'|'manual'|'school-license',id:string},sourceVersion,effectiveAt,intervals:RightsInterval[]}`. O `kind` escolar é alvo de contrato versionado, sem transformar registros históricos `institution-license` por renomeação. Mesmo inbox/outbox e precedência de versões se aplicam. Não inventar subscriptionId para uma compra avulsa ou usar cancelamento de assinatura para retirar licença escolar independente.

Hosting projection de Members possui `rightsEpoch` monotônico por perfil; mudança propaga evento idempotente. Sala agenda T e verifica antes de cada ação, sem depender de uma varredura diária. Para revogação imprevista, limite de propagação é o lease de até 15 s, medido e alertado; vencimento T conhecido é aplicado sem essa tolerância. Perda da fonte de autorização não permite renovar lease indefinidamente.

Legado sem prazo contratual claro recebe política de transição versionada: inventário, decisão comercial, aviso e data absoluta, com proposta de doze meses a partir da ativação. Não interpretar aprovação deste plano técnico como aprovação automática de uma alteração contratual retroativa.

## 9. Dados e consistência

| Serviço/tabela nova | Campos e restrições essenciais |
| --- | --- |
| Members `studio_publication_bindings` | publicação+revisão unique, conta, perfil, público, ownershipVersion, recibo/hash. Vínculo só por fluxo confiável. |
| Members `studio_hosting_intervals` | fonte+sourceVersion+capacidade, starts/ends, status; índice perfil/capacidade/data; CHECK fim maior que início. |
| Members `studio_hosting_projection` | perfil+policyVersion, rightsEpoch, horizonte, intervalos referenciados e fence de exclusão. |
| Members `hosting_outbox`, `hosting_inbox` | eventId unique, aggregate/version, entrega, tentativas; gravação junto com mudança de direito. |
| Multiplayer `author_room_slots` | PK perfil+slot, CHECK slot entre 1 e 3, roomId unique quando ocupado, generation, lease. |
| Multiplayer `rooms` | binding imutável, host, status, generation, processId, lease, accessEnd, checkpoints; índice de salas não encerradas. |
| Multiplayer `host_room_leases` | hostProfileId unique para sala não encerrada; aquisição na mesma transação dos slots. |
| Multiplayer `room_participants` | PK sala+perfil, slot 1..4 unique por sala, estado/reconnectUntil; desconectado reserva vaga. |
| Multiplayer `room_invitations` | hash unique, sala, emissor, destinatário/escopo, expiry, revokedAt; nunca guardar token em claro. |
| Multiplayer `admission_requests`, `trusted_play_links` | identidades e vínculos aprovados por escopo/sala, consentimentos versionados, expiração e revogação. |
| Multiplayer `room_commands`, `room_checkpoints` | sala+generation+cursor unique; operação idempotente; hash/versões; metadados de checkpoint e referência ao objeto privado cifrado no R2. |
| Multiplayer `room_input_batches` | sala+generation+faixa de ticks unique, transcrição compactada de entradas e eventos de relógio/RNG necessária ao replay até a última confirmação durável. |
| Multiplayer `room_events`, `reports` | estado/motivo/ator, correlação, minimização e trilha de moderação. |
| Multiplayer `idempotency_keys`, `event_inbox`, `outbox` | chave+ator+operação unique; resposta estável; evento+versão. |
| Multiplayer `upgrade_ticket_uses` | jti unique, sala, geração e expiração; consumo único pelo processo dono e coleta após expiração. |
| Auth perfil/capacidades e dispositivo | purpose de participação separada, aprovações do responsável, sessão/dispositivo studio-play com escopo e revogação. |

Não há foreign key entre bancos de serviços. IDs externos são validados na fronteira e mantidos por eventos/projeções. Transações que combinam slot/host/sala/idempotência usam ordem de locks fixa: perfil autor, perfil anfitrião, slot, sala, participante. Locks de exclusão de conta existentes em Members precedem os novos locks de perfil. Unicidade do banco é a garantia final; Redis é auxiliar.

Estados: `reserved → lobby → running → draining → closed`; perda de processo permite `lobby|running → recovering → lobby|running` com geração maior; recuperação expirada leva a `closed`. Encerrada é terminal. Lease vencido não autoriza simplesmente liberar slot: o novo dono primeiro incrementa geração e o antigo perde capacidade de escrita; limpeza só após esse fence. Sala presa a uma revisão nunca troca de regras por um deploy.

## 10. Recuperação e garantias

Movimento de alta frequência é especulativo até checkpoint e pode voltar no máximo cinco segundos após perda de processo. Essa garantia aparece na UI de recuperação e nos testes. Turno, objetivo irreversível e resultado só são **confirmados** após journal durável; não podem sumir ou duplicar depois do ACK. Efeito audiovisual repetível não é transação financeira.

Confirmar um objetivo depende também dos movimentos que o tornaram válido. Antes do ACK de qualquer efeito irreversível, persistir em lote o prefixo ainda não durável de inputs, eventos de relógio e RNG até aquele tick, junto do comando/efeito e hash esperado. Isso inclui efeito automático de colisão/chegada, sem comando explícito de coleta. Só então distribuir placar/resultado confirmado. Não basta gravar `collect` e reaplicá-lo sobre posições de um checkpoint antigo. Movimento sem efeito irreversível não exige escrita por frame; buffers são compactados por checkpoint/lote. Restore repete entradas/eventos até o cursor confirmado e valida hash, sem recalcular resultado a partir de um mundo diferente.

Além de confirmar efeitos, flush de inputs em lote ocorre a cada segundo. Se o banco ou checkpoint não progredir e o prefixo durável ficar cinco segundos atrás, suspender novos ticks especulativos e exibir recuperação; prazos reais de acesso/turno continuam valendo. Sem restabelecer durabilidade no prazo de recuperação, encerrar com motivo. Assim a promessa de rollback máximo de cinco segundos também vale quando o upload do checkpoint falha, sem uma escrita Postgres por movimento.

Na falha, adquirir geração nova por CAS, carregar checkpoint compatível, reaplicar comandos duráveis em ordem e deduplicar efeitos, revalidar direito/visibilidade/supervisão, reabrir admissão e emitir novo ticket. Reconexão tem prazo de sessenta segundos desde a interrupção; se não houver restauração válida até esse limite, encerrar com recibo. Prazos de turno e de acesso continuam em tempo real; recuperação não fabrica tempo adicional. Ao retornar, um evento de timeout pendente é aplicado antes de aceitar nova jogada.

Durabilidade usa armazenamento cifrado e retenção limitada. Uma geração anterior não pode gravar checkpoint, journal ou admissão. Redis perdido não redefine slots, direitos ou resultados; reconstrução parte do banco e admite novas salas só depois de estabilizar o registro.

Checkpoints completos ficam em bucket R2 privado separado dos artefatos públicos, com porta `CheckpointBlobStore.put/get/delete` e chave imutável sala/geração/cursor/hash. Comprimir, cifrar com AES-256-GCM e nonce criptograficamente único, registrar kid/tag e calcular SHA-256 dos bytes na aplicação, sem pressupor headers S3 não suportados. Escrever objeto e verificar integridade antes de transação SQL que registra o ponteiro e avança cursor de checkpoint por CAS; journal só é compactado após esse commit. Objeto órfão é removido pelo coletor com janela de segurança. Upload incompleto não invalida o último checkpoint bom. Leitura exige credencial de serviço, e nenhuma URL ou chave desse bucket chega ao cliente. O custo do R2 e a latência de restore entram na homologação.

## 11. Segurança da ponte e do transporte

O SDK `0.18.10` oferece `ClientOptions.urlBuilder` e `consumeSeatReservation`. Usar essas APIs públicas para colocar ticket de upgrade curto na URL WSS, quando o browser não puder enviar Authorization no handshake. Cada nova tentativa recebe ticket novo; logs, traces e access logs removem query, convite e tokens. Gateway valida assinatura/claims e encaminha prova HMAC interna vinculada ao upgrade; **somente o processo dono** consome jti em transação, evitando consumo duplicado nas duas camadas. Validar expiração, audiência, origem, nonce, sala, revisão, perfil e geração em ambas as fronteiras. Sem prova interna do gateway não há ingresso direto. O token de upgrade de uso único não é o token de reconexão do SDK. Não depender de um hook de autenticação Colyseus que a versão pinada não execute nesse fluxo; MP-01/20 provam a integração pela API pública efetiva.

Gateway resolve `nodeBinding` opaco em registro interno permitido. Nunca recebe host, porta ou URL de destino do visitante. Implementar upgrade real, tamanho de frame, timeout, ping/pong, close bidirecional e backpressure. Não fazer fallback para `fetch` nem retries invisíveis de comandos mutantes.

Sandbox fala com host por MessageChannel validado: origem quando disponível, janela emissora, executionId, nonce, sequência e schema. Nenhuma mensagem pode solicitar fetch, URL, credencial, arquivo ou rota arbitrária. A ponte invalida a capacidade no reload, troca de projeto, fim do direito ou desmontagem. Python browser usa essa mesma ponte via módulo fornecido. CSP continua fechada para rede no iframe.

## 12. Fixtures e runners novos

MP-01 cria `scripts/multiplayer/verify-plan-contracts.ts`, fixtures públicas sintéticas e `scripts/multiplayer/test-env.ts`. MP-09 cria `packages/multiplayer/tests/helpers/rig.ts` e MP-33 cria o harness de motores. O rig inicializa bancos descartáveis e portas reais de persistência, fornece relógio controlado, concorrência e chamadas autenticadas. Helpers são infraestrutura de teste; não adicionar métodos ao domínio só para inspecionar internals.

O aceite da infraestrutura MP-09 usa factories explícitas e os serviços reais já disponíveis. Sem implementação registrada, a capacidade falha; não inventa autorização, partidas ou um publicador Multiplayer. A prova de Auth/Hub/Worker/Members está no [recibo MP-09](../../../qa/multiplayer/MP-09.md). Duas réplicas de partidas, concorrência HTTP das cotas, admissão e recuperação continuam obrigatórias nas MP-17/18/23/24; manifesto e artefato Multiplayer aprovado pertencem às MP-27/31. Isso evita condicionar a fundação às tarefas que dependem dela sem reduzir os aceites do produto.

Os trechos de teste dos subplanos são casos iniciais para gravar nos arquivos indicados. Não são evidência de execução atual. Funções de fixtures têm dono na tarefa que as introduz e valores completos no próprio teste quando relevantes. Cada teste crítico deve observar resposta, estado persistido ou comportamento entre processos, sem apenas afirmar que um mock foi chamado.

## 13. Fontes primárias usadas nesta escolha

- [Colyseus Bun WebSockets](https://docs.colyseus.io/server/transport/bun-websockets), [autenticação](https://docs.colyseus.io/auth/room), [reconexão](https://docs.colyseus.io/room/reconnection), [escala](https://docs.colyseus.io/scalability) e [netcode](https://docs.colyseus.io/netcode).
- [SDK 0.18.10 no registro oficial](https://registry.npmjs.org/@colyseus/sdk/0.18.10) e [matriz de SDKs da versão 0.18](https://github.com/colyseus/colyseus/blob/0.18/README.md). O broker usa SDK público pinado; a ausência de um pacote Python homologado no repositório não será coberta com um protocolo copiado.
- [Determinismo do Rapier](https://rapier.rs/docs/user_guides/rust/determinism/), [features 0.36.1](https://docs.rs/crate/rapier3d/0.36.1/features), [target WASM do Rust](https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html) e [execução determinística no Wasmtime](https://docs.wasmtime.dev/examples-deterministic-wasm-execution.html). Mesmo compilador, inicialização, ordem e matemática são parte da qualificação.
- [Wasmtime Python](https://bytecodealliance.github.io/wasmtime-py/), [RFC 8628](https://www.rfc-editor.org/rfc/rfc8628) e [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636), para runtime nativo e aprovação de dispositivo.
- [Bun Workers](https://bun.com/docs/runtime/workers) documenta limitações experimentais, especialmente de encerramento. Por isso a autoridade de servidor usa subprocesso supervisionado. [Compatibilidade S3 do R2](https://developers.cloudflare.com/r2/api/s3/api/) exige conferir recursos por operação; o plano calcula integridade também na aplicação.
- [Segurança infantil e fontes da proposta](../../../estudio-evolucao/multiplayer/pesquisa-custos-e-entrega.md). Revisão de privacidade deve usar orientações oficiais vigentes quando o fluxo for implementado, sem tratar este plano como parecer jurídico.
