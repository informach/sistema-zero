# F08 — sinalização durável de mudanças de nascimento (em andamento)

Não implantado. Produtor Auth e consumidor Members candidatos; não fecha F08.

## Atualização do consumidor — qualificação remota pendente

794587dca4/QA48905511211: 12 jobs passaram; Members passou126 testes e falhou
apenas na nova integração que corrige o nascimento para idade25+. A causa foi
a validação de admissão reaplicada à correção de uma identidade já existente.
`create` mantém o limite de25; `setBirthDate` aceita a data real válida e não
futura, preservando o perfil. O corte é aplicado pelos leitores de autoridade,
não pela recusa de corrigir o dado. Regressão focada:12 testes/33 asserts passam.
Também corrigida a organização de imports dos27 arquivos apontados pelo lint.
O CI focado automático exige o CI completo pelo alcance de49 pacotes; essa
recusa de escopo não é qualificação completa nem falha funcional ignorada.
Nova rodada remota SQL necessária antes de promover qualquer mudança privada.

385d0bd72d: o job Members remoto passou, incluindo as127 provas SQL e os dois
cenários Auth→Members reais. A qualificação total dessa rodada ainda está em curso.

Acrescentada medição somente na nuvem, em banco GUID descartável com20.001
alocações sintéticas. O leitor real precisa priorizar um perfil ao fim da ordem
UUID, devolver20 candidatos em até2 consultas, repetir o mesmo resultado em10
amostras sequenciais e permitir inspeção EXPLAIN ANALYZE/BUFFERS e GENERIC_PLAN
dos SQL reais capturados pelo logger Drizzle. O artefato exporta apenas métricas
e nomes de índices, nunca SQL, parâmetros, identificadores ou datas pessoais.
Não há limiar temporal frágil nem alegação de carga/p95 de produção; são medições
sequenciais para identificar o plano antes de qualquer otimização.

### Baseline de desempenho 9dd007b7eb (QA48906949600)

139 provas focadas e127 SQL funcionais passaram. A nova medição ficou RED:
o plano customizado usa profile_allocations_dependency_probe_idx, lê19 linhas
no complemento e executa em0,078ms. O plano genérico escolhe varrer20.001
alocações e ordenar20mil: a condição state='active' era parâmetro, ocultando a
condição do índice parcial. A prioridade usa profile_allocations_profile_idx
nos dois planos e retorna o alvo. Duas consultas,20 candidatos;10 amostras
sequenciais do leitor: p50=4,65ms/p95=6,65ms (sem alegação de carga real).
Artefato familia-financial-plans-9dd007b7ebe75b7be33a6d1cdb6769b1bbcbfed3.

Uma alteração proposta: tornar literais SQL os invariantes estáticos active,
purchase/family da consulta, já implicados pelos joins e pela classificação.
Nenhum valor do usuário é interpolado; ordem/probe/UUID, empates, limites,
prioridade e resultados são preservados. Mesmo teste deve ficar verde e os
127 SQL funcionais precisam continuar passando. Sem novo índice/migration ou
forçar plano de execução. Score: impacto4 × confiança5 / esforço1 =20.

efc760cc89/QA48903988517: os12 outros jobs passaram; Members falhou apenas nos
dois novos SQL da inbox. Causa exata: o Drizzle emite SET TRANSACTION vazio quando
recebe config{}. O ramo de escrita agora omite o argumento (undefined), mantendo
o default do driver. Não há fallback ou tratamento que ignore a persistência.

Acrescentada a prova integrada: os DOIS schemas, gravador DOB, fatos/claim/ACK,
ledger, inbox e CAS reais no mesmo banco descartável. Só o transporte é adaptado
em processo. Observa pg_stat_activity antes de cada HTTP e o commit Members antes
de cadaACK; prova legadoNULL/corte antesworker, mesmo perfil e recuperação após
ACK503. Esses testes e a correção ainda precisam execução remota.

f72d713d0ce3da5d04180de8e9f039a4b3309cb5/QA48899412062 passou13 jobs, incluindo
os novos SQL do produtor Auth. A árvore posterior do consumidor ainda não passou.

Members persiste uma inbox coalescente antesACK; repetição da mesma versão não
renova receivedAt. Prioriza as fontes dos perfis afetados, com consulta IN por
perfil e complemento ordenado até20 candidatos; o pedido Auth continua<=100.
O ciclo preserva pelo menos uma posição de trabalho ordinário; fallback dos
conhecidos diário e de cortes vencidos com retry5min. Inserção financeira já
validada começa com probe atual, evitando retrabalho imediato no boot.

Um timestamp de probe não prova que viu uma dica nova (relógios entre réplicas
podem divergir). Cada candidato captura a versão da inbox ANTES do RPC. O CAS
persiste processedHintVersion monotônico; só a versão capturada pode ser consumida.
Uma revisão nova durante o RPC permanece pendente. Unknown pode concluir essa
tentativa sem liberar capacidade, mudar a idade financeira ou virar licença.
Novos SQL testam replay, diferença de relógios, revisão concorrente e unknown.

Natureza da compra é distinta da vigência: um catálogo financeiro encerrado não
vira fonte independente. A classificação SQL foi unificada no mesmo predicado;
a admissão continua verificando o período real da concessão. Transporte privado
compartilhado entre fatos/claim/ACK mantém limites, correlação, cancelamento e
janela original, sem retry ou redirecionamento.26 focais74 asserções passaram.

0327 não aplicada foi regenerada oficialmente para inbox e contador operacional.
Novo SHA256:ab8e9c8ee7137dd52e9b85d58594e2275bfbb77e2f0ad078577c05d0212caaee,
when1797033308370,prevId0326 confere, sem placeholdersDDL. Backup completo em
ops/0327-before-inbox-f72d-20261211. Substitui hash0ae988 anterior sem implantação.
0072 Auth permanece0ac009... . Não editar SQL/snapshot/journal manualmente.

Faltam a integração efetiva AuthSQL→transporte→MembersSQL (inclusive falha após
commit/antesACK), plano/perfil com volume representativo, continuidade ativa30/90
com fato corrente antes do worker, demais leitores e ponte adulta histórica.

O gravador real persistProfileDetails insere/coalesce a dica na mesma transação
quando ageVersion muda em custódia family_account. O registro contém UUID/versão,
instante e lease operacional; não contém nascimento, nome ou permissão. A maior
versão invalida a lease anterior. Não há envio HTTP dentro da transação.

Endpoints privados e estritos de claim/ACK exigem o token interno e consumer=members,
recusam cabeçalhos de identidade de navegador e retornam private,no-store. Claims
concorrentes usam SKIP LOCKED e nonce com lease5min; ACK compara perfil, versão,
nonce e prazo. O contador2s civil/monotônico limita transporte/SQL/COMMIT; a lease
de trabalho nunca é autorização financeira. Perda de claim recupera pelo prazo;
ACK antigo não pode apagar revisão nova. Perfis excluídos não apagam dicas por FK.

## Produtor Auth qualificado

Migrations: Auth0072_family_dependency_changes gerada oficialmente, não aplicada.
SQL SHA256:0ac009dc194930c24f6fef2ada6eb415a597072e5f34b489591e33694ea7e6ef;
when1797031931602, prevId confere0071, sem placeholdersDDL. Auth0071 continua com
hashc9bdc2... da regeneração qualificada; Members0327 usa o hash atualizado acima.

Protocolos Core:2 testes11 asserções passaram localmente. Os SQL usam perfil,
gravador DOB, transação, roteamento privado e banco Auth reais: atomicidade/rollback,
coalescência, claims concorrentes, ACK velho, recuperação e timeout físico com
pg_sleep e passaram na nuvem emf72. Não apresentar esses testes como prova
do consumidor Members ou do evento completo até a reconciliação.

Os dois gravadores DOB institucionais identificados operam apenas perfis
institutional_provisional com familyIdNULL; não são dependentes financeiros.
Revisar esse limite e todos os demais caminhos de alteração antes de concluir.
Continuar com a persistência Members antesACK, consumo com CAS e prioridade sem
perder revisões novas. Medir o plano de consulta com volume representativo na nuvem.
