# F08 — fatos financeiros correntes nos leitores (em andamento)

## Prazo factual curto e diferença de relógios

b5d05910b06e6d991d2ff870615e532387581e35/QA48896451947 passou13 jobs, incluindo
os novos casos de capacidade. Tag local qa-familia-capacity-qualified-b5-20261211.
O agendamento em escala e demais pontos F08 continuam abertos.

Novo RED local: Auth observado1050ms após o início, com lease100ms e espera real
150ms, era aceito. Estreitar somente o fim absoluto não limita o prazo físico à
duração da lease quando hosts divergem. Core.narrowFrame valida a janela factual
e limita também openedAt+(validUntil-checkedAt), conservando o mesmo relógio.
LearningStorage usa essa operação para scope e executionWindow, incluindo as
fases explícitas da atividade. Frame posterior/mais longo não renova a janela.
Após a correção25 testes64 asserções em quatro arquivos passaram, incluindo o
RED real e cenários determinísticos de rollback/prazo futuro/lease curta. Ainda
precisa a nova qualificação remota; não confundir com o GREEN anterior b5.

## Capacidade/reconciliação candidata — ainda sem implantação

QA48895747143 em8f81: o teste antigo esperava recusa quando o corte atual mudava;
essa expectativa foi substituída por nova checagem e preservação da mesma
alocação, com ageVersion8. Quatro novos SQL também revelaram parse estrito de
source com version excedente no leitor interno: agora projeta kind/id, como a
admissão já fazia. O gate de tipos apontou kind:string da linha SQL; o gravador
agora confere purchase/family e passa uma identidade tipada sem cast.18 testes35
asserções focais passaram após essas correções; repetir a qualificação remota.

9b8887d505 corrige somente a captura do profileId estreitado no callback do teste.
Na árvore89852704, Members passou127 focais439 asserções e119 SQL589 asserções;
o único gate restante era esse erro de tipos no teste. Não confundir com a nova
etapa abaixo, que ainda precisa qualificação remota.

Contagens agora usam linhas fisicamente active. A pré-leitura prepara no máximo
20 candidatos adicionais e uma consulta Auth com no máximo100 perfis. A transação
reconcilia uma vez, antes da contagem/seleção, sob fonte→alocação e CAS das versões.
Ausente/desconhecido não libera vaga. Corte corrigido anterior à alocação fecha a
linha com endsAt físico e marco civil separado; linha terminal não reabre. A
seleção de perfis existentes valida o fato atual, sem tratar metadados antigos
como autoridade. O helper de locks foi separado para evitar dependência circular.

O probe só agenda trabalho durável; não é prova financeira. Epoch1970 significa
não verificado. Índices parciais permitem selecionar lotes globais e por fonte.
O ciclo existente usa lock de sessão e prepara HTTP fora das transações; inicia
também no boot. Lote20 limita SQL por janela2s. O teste SQL novo cobre DOB
corrigido, preservação terminal, CAS e progresso de20/30 fatos desconhecidos.
41 testes118 asserções focais passaram; PostgreSQL/tipos ainda não executados
para esta etapa.

0327 não aplicada foi REGENERADA oficialmente a partir do journal0326 da geral0a,
com backup integral emops/0327-before-probes-8985-20261211 e tag local anterior.
Novo SQL SHA256:0ae988924f555b78697f66d2e0264893c4ecc8b6777551917a59222bddb9ae3d.
when1797029860645, prevId confere0326, sem parâmetrosDDL. O hash8ec3 anterior foi
substituído sem implantação. Sem mudança manual de SQL/snapshot/journal.

ANTES de implantar: qualificar fluxo e plano de consultas; evitar revisitar toda
a população conhecida a cada minuto. Planejar sinalização durável de DOB do Auth
e priorização/consumo sem perda concorrente, conservando a checagem factual em
cada uso. A continuidade ativa ainda precisa fato corrente antes do worker,
sem se basear no cachedcut; preservar30/90 no marco civil original. Também faltam
demos/recados/coleções/outros leitores e a ponte adulta histórica. F08 incompleto.

## Atualização da qualificação e do início nativo

QA48892272868 emffea: o novo SQL pediu free_tool/Pinta, que a fixture de catálogo
digital não concede. Recebeu not_covered corretamente; corrigido o teste para uma
biblioteca familiar realmente coberta, sem ampliar a regra de licença. Os tipos
Core/Auth e demais observados passaram; aguardar o resultado completo e a nova
execução do SQL corrigido antes de declarar qualificação.

0fdcfdf80a qualificou o início com31 testes78 asserções locais; o gate remoto
encontrou que o construtor aceitava também o ramo denied de LearnerStorageScope.
A assinatura agora exige Extract<..., state:resolved>; nenhum cast ou supressão.

Ferramentas livres, recompensas de curso e Hub usam os fatos Study já capturados.
O adaptador financeiro chama o guard original do CurrentLearningActor e preserva
seu orçamento monotônico; Core expõe o mesmo cálculo remainingMs, sem renovar a
captura.16 testes47 asserções incluindo prazo50ms passaram; a rodada com Hub
somou17 testes70 asserções. O teste SQL novo verifica a projeção nativa sob locks,
legadoNULL, fato ausente e corte corrigido. Os frames desse teste são sintéticos,
não uma emissão Auth real. A consulta/trava duplicada da recompensa ao vivo foi
substituída pelo leitor de licença compartilhado. Falta a qualificação remota
desta nova árvore; demonstrações e demais leitores positivos seguem em revisão.

4c8aef15/QA48887728894: Members SQL passou118 testes584 asserções; os outros
11 jobs funcionais também passaram. Só types(members) falhou por quatro objetos
em dois testes antigos sem familyDependency:null. Os objetos foram corrigidos;
a nova árvore ainda precisa passar novamente no gate de tipos.

O início nativo da atividade reutiliza familyDependency já emitido no escopo
privado do Auth, sem nova consulta. A janela física começa antes do RPC de
identidade; um teste com espera real2100ms e relógio civil parado reproduziu a
aceitação indevida e passou a rejeitá-la. Identidade observada legitimamente
durante a consulta é aceita, preservando o instante físico original.

OriginalWorkStart retém essa mesma instância, copia a evidência financeira e a
reutiliza na releitura sob lock; não renova2s a partir de metadados. Fonte,
alocação, idade e corte precisam continuar iguais; um prazo estreitado não
finge mudança comercial. As projeções recusam uso após o prazo.31 testes78
asserções em cinco arquivos passaram localmente antes da publicação; são
focais, não substituem o PostgreSQL ou a integração Auth real. Demos, leitores
de licença, Hub e recompensas ainda precisam de preparação financeira atual.

Não implantado. Não encerra F08, capacidade, corte físico ou ponte adulta histórica.

## Prova inicial

1b453b4724/QA48881478930 falhou somente em Members150323918698: nova base com
alocação legadaNULL, sem fatos atuais, foi considerada covered em vez de unavailable.
115 outros SQL passaram/uma falha/567 asserções;81 focais320 asserções passaram.
Os outros12 jobs passaram. Setup comercial/admissão/ledger reais; frame Auth
sintético identificado. Não confundir com prova de emissão de identidade real.

## Implementação candidata

GrantEvidence tem marcador financeiro explícito: null para fonte independente;
indisponível ou fato Auth conhecido com família, perfil, ageVersion, corte e janela.
A licença combina esse fato corrente com concessão/alocação; o corte salvo não
autoriza. Corte corrigido anterior ao início da vaga recusa sem fabricar intervalo
inválido nem modificar o histórico. Uma licença independente válida conserva a
união positiva mesmo com o benefício financeiro indisponível.

FamilyDependencySnapshot conserva a instância física e copia/congela os registros.
O transporte factual é compartilhado com a admissão. O repositório de leitura
configurado faz pré-leitura, RPC fora do SQL e releitura, verificando a janela
antes/depois dos snapshots/COMMIT. A licença independente suficiente evita o RPC.
Projeções On sob transação continuam sem RPC e precisam receber prova preparada.

A cotação seleciona em lote somente perfis de fonte dependente, fecha o snapshot,
prepara fatos e abre o snapshot final com orçamento restante. A janela física
começa antes da autoridade comercial. Base financeira dos adultos permanece
distinta da licença de cada perfil. O plano comercial continua vindo do ledger.

Core exporta o schema conhecido já existente; não altera o JSON v1 do Auth. Não
há migration nova nesta etapa nem ampliação do prazo2s. Removido helper antigo
effectiveProfileAllocationEnd, sem consumidores após a projeção explícita.

## Qualificação em preparação

Focais iniciais88 testes296 asserções passaram; coordenação da cotação acrescentada
e qualificada com a regra/protocolo:36 testes109 asserções em cinco arquivos. São
unidades e não substituem SQL. Novos testes SQL exercitam legadoNULL com fato
corrente, mudança de idade/corte, independência e RPC evitado. Falta executar o
conjunto no SHA integrado, conferir tipos e acrescentar produtor Auth real.

Verificação focal acumulada antes do primeiro commit desta implementação:
106 testes380 asserções em15 arquivos, zero falhas. Biome36 arquivos e
git diff --check passaram. SQL e tipos seguem pendentes; não chamar de GREEN
integral nem promover a preparação privada.

Permanecem obrigatórios: todos os leitores transacionais/coleções/recados, escola,
capacidade conservadora e reconciliação por alocação/CAS, correçõesDOB e estado
terminal,30/90 sem novo prazo, ponte regular adulta sobre o mesmo histórico e
proveniência dos pares. Ver desenho financeiro e checkpoint operacional.
