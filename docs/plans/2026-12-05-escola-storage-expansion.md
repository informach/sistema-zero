# Expansão dos trabalhos escolares sem conta familiar

Detalhamento do S02, dentro do desenho já aprovado. Não abre rotas por si só.

## Identidade persistente

O perfil segue `learner_profile`; não criar um segundo sujeito escolar. O perfil original é
comprovado por `auth.institution_learner_profiles.provisional_profile_id`, que permanece depois do
resgate. Para esse perfil a proveniência é institucional (escola e matrícula originais), com conta
criadora nula. Um perfil familiar preexistente apenas ligado à escola conserva a conta criadora.
O resgate de custódia não reescreve essa proveniência ou a geração (`profiles.created_at`).

Os contratos antigos mantêm sua forma e seus hashes. O ramo novo precisa exigir proveniência
institucional quando a conta criadora for nula; nenhuma conta da professora, escola ou id do
perfil ocupa um campo de conta. O adulto continua com conta obrigatória. A sessão do crachá é
atestado do principal aprendiz, separado de uma conta autorizadora parental.

## Autoridade atual

Extrair/reutilizar o predicado `currentSession` do Auth: sessão, tablet, crachá, vínculo e perfil
atuais, expirações e encerramentos. A matrícula/turma/atividade atual e a licença são verificadas
pelos serviços proprietários. Não aproveitar apenas as claims de instituição. A janela original
de até dois segundos atravessa a transação, sem HTTP sob travas.

## Matriz de persistência a conferir

| Grupo | Identidade/proveniência | Efeito que precisa funcionar |
|---|---|---|
| Registro canônico e geração | perfil + origem real; não recriar depois de arquivamento | mesmos ids antes/depois do resgate |
| Binding de aula, navegação e partes | tipo do sujeito + perfil + aula/revisão | retomar e conferir critérios reais |
| Quiz e evidência | tentativa e revisão do bloco | responder, reabrir e avaliar no servidor |
| Projetos, baselines e rascunhos | criação do perfil + origem de aula | salvar, sincronizar e abrir o trabalho existente |
| Pinta/Molda, objetos e anexos | mesma origem; quotas do perfil | persistir e resolver arte sem conta fictícia |
| Entregas e continuidade | revisão da criação + sujeito | envio repetível e trabalho preservado |
| Retirada e histórico | sujeito e geração originais | remover acesso sem apagar autoria ou trocar dono |
| Adultos e família | conta obrigatória/guarda atual | nenhuma regressão ou ampliação comercial |

Não basta retirar `NOT NULL`: comparar nulos corretamente, manter isolamento dos UUIDs de conta
e perfil, conservar FKs e CHECKs, e ligar o ramo institucional ao registro canônico de origem.
Fatos anteriores divergentes exigem qualificação explícita; não adotar por dono atual nem
reescrever proveniência por coincidência de UUID.

## Ordem verificável

1. Contratos e produtor factual; testes negativos de proveniência ausente/forjada, sessão trocada,
   escola errada, perfil arquivado e geração divergente. Ainda sem abrir o player.
2. Expandir tabelas canônicas e bindings necessários pelos geradores oficiais no GitHub. Conferir
   colisão de journals com staging remoto antes da geração que for integrada. Provar migrations
   em banco novo e com dados anteriores, sem backfill por aproximação.
3. Adaptar gravadores canônicos e critérios, ligar serviço/BFF/player escolar e retomada pela
   família. Não deixar um segundo armazenamento escolar para copiar depois.
4. Provar criar → salvar → reabrir → responder → concluir → assumir o MESMO perfil → continuar,
   incluindo JavaScript/Python, troca de aluno, falha de serviço, duas abas e revogação.
5. Só então retirar o bloqueio genérico do tablet, mantendo os critérios reais de cada parte e
   os limites do contrato/atividade. Gamificação familiar não nasce de uma conta substituta.

## Chaves institucionais na expansão

A conta criadora nula continua explícita. As FKs de criações/intents usam uma coordenada gerada
não nula (`storage_origin_key`: UUID textual do criador ou marcador `institution`). Esse marcador
não é uma conta. A âncora institucional exige a impressão da escola/matrícula original e a geração
exata, ligada por FK ao registro canônico. Assim `MATCH SIMPLE` não pode dispensar a FK por um
componente nulo. Os hashes antigos permanecem byte a byte; o ramo institucional tem domínio próprio.

A geração oficial de `8643c25be` (runner 47514193808) revelou FKs novas antes das novas UNIQUEs
referenciadas. Esse artefato NÃO foi incorporado. A expansão foi repartida no schema fonte:
primeiro colunas geradas e chaves únicas, conservando NOT NULL e FKs anteriores; só depois a
troca das referências e a habilitação da origem sem conta. Ambas as migrations serão geradas
oficialmente, sem reordenar SQL/snapshot/journal à mão. Cada estágio exige upgrade SQL real.

O primeiro SQL de troca (0265, candidata privada `66ada238c`) falhou em bancos descartáveis porque
o gerador removeu uma UNIQUE antes da FK dependente. Não foi aplicado em nenhum ambiente.
A retirada dessa candidata usa somente `drizzle-kit drop` oficial, restrita ao último tag e ao
SHA-256 exato do SQL falho; verifica o journal inteiro anterior e regenera a partir da 0264.
A UNIQUE antiga é conservada durante a troca e retirada em uma geração posterior à qualificação
da FK nova. Não alterar o SQL falho, nem os snapshots ou o journal manualmente.

Após a qualificação da 0265, a limpeza da UNIQUE antiga está solicitada no schema fonte para
a próxima geração oficial. O fluxo temporário de retirada da candidata inválida foi removido
do workflow: a 0265 válida permanece intacta. Recibos de manutenção passam a conservar a
identidade institucional original quando não existe conta criadora; o reclamante da fila lê
e confere o registro de origem, sem usar o responsável atual. A prova SQL exercita reclamar,
liberar a tentativa, repetir e confirmar o recibo, sem excluir objeto externo no teste.
Esse incremento ainda depende do artefato gerado e de nova execução SQL, e não abre o player.

A 0266 foi gerada oficialmente no runner 47519316121, base `347877922`, e copiada literalmente
após revisar SQL, journal anterior completo, encadeamento de snapshot e carimbo de tempo.
Não houve mudança em SQL ou metadados anteriores. A rodada que qualificará esse incremento
deve incluir novamente a prova de manutenção institucional e as regressões históricas.

Em 05/12, a direção pediu finalizar e integrar na staging local. A candidata incorporou A2/A3
até `4cb4ba97b`, sem conflitos. A 0267 foi gerada no runner47525042649, base `de3e89bb7`, e
copiada literalmente após conferir SQL, journal, snapshot e relógio. Expande apenas os fatos
nativos e a origem de aula/lista/opinião; a conta adulta continua obrigatória. O vínculo da
aula agora distingue o tipo de sujeito na chave. A nova prova SQL inclui salvar/remover Minha
lista sem conta criadora e recusar uma origem institucional de outro perfil.

Incremento seguinte em geração: dados de Jornada, gamificação e domínio aceitam conta criadora
ausente somente com FK para a origem institucional original. As coordenadas dos fatos deixam
de ser confundidas com o principal que autentica a operação: atores HTTP legados mantêm conta
concreta. NULL em comparação de proveniência é um valor exato, nunca um curinga financeiro.
Não alterar os carimbos, conteúdos ou metadados das migrations anteriores.

A 0268 foi gerada no runner47525670174, base `9392f3b03`, e copiada literalmente após a revisão
do SQL, journal anterior e cadeia de snapshots. A origem institucional ancora os registros de
Jornada/gamificação/domínio por FK; contas adultas continuam concretas. Ainda precisa da prova
SQL desta revisão, dos consumidores e do percurso HTTP completo.

Decisão de implementação para concluir o escopo escolar: um perfil de origem institucional sem
criador de conta nasce no armazenamento canônico. Não há fonte V1 dele a promover. O legado de
outros sujeitos conserva seu corte global próprio. A verificação exige o contexto nominal Auth,
a âncora de geração e ausência de arquivos/metadados V1 desse perfil; histórico misturado é
recusado, sem cópia automática ou adoção pelo responsável atual. O estado global frozen também
fecha essa origem. Essa política tem prova SQL própria; não habilitar dois gravadores por perfil.

Em conexão: principal HTTP do crachá separado da conta (accountId nulo real), revalidação da mesma
sessão/matrícula/revisão entre efeitos, autorização comercial pela vaga da escola e uso dos
mesmos gravadores pedagógicos. A decisão de runtime representa a sessão escolar explicitamente,
sem sintetizar conta parental. Não abrir os endpoints antes da composição e do aceite completo.
