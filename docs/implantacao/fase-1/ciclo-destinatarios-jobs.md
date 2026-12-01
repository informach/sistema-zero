# Revalidação dos destinatários em entregas duráveis

A P1-02 continua em implementação. O Auth tem um produtor privado com DI real;
o gateway Members está preparado sem DI. Esta unidade não cria ou executa jobs,
não envia recados e não substitui a aprovação do comando que originará a entrega.

Um envio confirmado precisa poder ser retomado mesmo depois do encerramento da
sessão de quem o confirmou. O worker usará uma finalidade própria e persistida.
Ele deverá conferir no ledger Members a operação confirmada real, sua identidade,
seu conteúdo e sua situação atual, sob as travas apropriadas, antes de executar
qualquer efeito. A consulta ao Auth fornece somente fatos atuais dos perfis.

Auth não é dono do ledger Members e não atesta que uma operação existe ou foi
aprovada. Conhecer operationId ou obter uma resposta desta fonte não autoriza
uma entrega, estudo ou atendimento. Esse limite está explícito no contrato e na
porta do consumidor; não há ator ou sessão infantil fictícios no protocolo.

O request aceita exclusivamente purpose=conversation_delivery, operationId UUID
e de1a50 profileIds únicos. A resposta ecoa o pedido e conserva sua ordem, com
um registro por ID e ausência explícita. Dados de conta adulta com UUIDigual não
são adotados como perfil. Cada perfil contém apenas ID, origem do cadastro,
status, admissão, versão, criação SQL em UTC com microssegundos e custódia nullable.

Não são retornados nomes, email, telefone, nascimento, pagador, guardiões, papéis,
SIDs ou booleans de autorização. Criador bloqueado ou ausente não exclui a criança.
Estado archived/pending/missing é devolvido intacto para o worker tratar a
pendência, sem reativar ou materializar perfil. CustódiaNULL não recebe fallback.

A rota POST /auth/internal/conversation-delivery-lifecycle exige token interno
configurado, recusa Bearer e todos os headers x-auth-* e usa private,no-store.
Não está no Gateway público. O produtor usa snapshot readonly com janela de
até2s desde antes da transação, timeout pelo tempo restante e conferência final.
Falha de dependência tem código próprio503, sem ser convertida em ausência.

Core valida propósito, operação, seleção, campos mínimos e janela. O documento
canônico versionado inclui pedido e registros; seu digest serve à integridade,
sem ser assinatura ou token bearer. O gateway Members confere toda a correlação,
recalcula o hash, verifica o relógio e congela a cópia. Mutar o pedido durante a
rede ou renovar o objeto original não muda a seleção ou o prazo já capturados.

O worker consultará a fonte antes de abrir a transação de entrega. Dentro da
transação, deverá reconferir o propósito durável confirmado, lease/nonce reais,
namespace, origem, ciclo de vida local e prazo dos fatos até o último efeito.
Sem essa validação do ledger, o efeito não poderá ocorrer. Fonte indisponível
mantém a pendência para retomada; perfil encerrado exige tratamento terminal,
sem ressuscitar dados. Regras de licença e roteamento continuam independentes.

O SQL puro da custódia foi compartilhado com o diretório da equipe sem alterar
sua projeção ou digest v1. O reconhecedor de falhas SQL foi extraído mantendo
exatamente os códigos55P03/57014 e a busca na cadeia cause; cada finalidade
conserva seu erro de domínio. Erros de schema/dados/programação não são tratados
como fatos vazios. Nenhuma migration ou tabela nova integra esta preparação.

Verificação local:Auth SQL208pass/0fail/1009asserções, foco6/36; HTTP137/536,
incluindo registro no servidor e erro503. Core e quatro gateways34/168 em8
arquivos; novos3/19 no contrato e5/16 no gateway. Há provas de50IDs, troca de
operação/seleção com hash válido, ausência, archived/pending, µs, custódias,
criador ausente/bloqueado, privacidade, prazo e timeout SQL real. A leitura do
diretório antes/depois confirma fatos e hash preservados. Revisão independente
sem novo achado. A fixture de criador ausente não substitui o ensaio de remoção
física V2 preservando a criança.

Antes de compor o consumidor, confirmar o SHA deste produtor no Railway em
SUCCESS. A implantação consultada do Auth staging era d560c24, deployment97526526,
criada às12:56UTC,
com produtores anteriores de identidade/equipe/histórico; não continha este novo
contrato. Broadcasts/worker, efeitos restantes, licença real, remoção V2, UX e
corte conjunto permanecem necessários; P1-02 e021001 continuam abertos.

A correção isolada das fixtures de tipagem foi incorporada à staging com as
mudanças independentes da Morada, sem conflitos ou inclusão do WIP local.
Review031 foi confirmado no run46658085737: aprendizagem e identidade/comunidade,
as duas lanes antes reprovadas, passaram; financeiro passou e interfaces ainda
estavam em execução na consulta. SQL46658085745/SSH46658085995 aprovados.
O novo conjunto continuará sujeito à qualificação remota, sem aprovação presumida.
