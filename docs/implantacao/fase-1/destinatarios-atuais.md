# Fonte atual dos destinatários da equipe

A P1-02 continua em implementação. O Auth possui um novo produtor privado com
DI real; o consumidor Members está preparado, sem DI operacional. Nenhum envio
de recado, classificação de histórico, concessão de acesso ou alteração de
custódia decorre desta consulta.

O diretório anterior dependia de uma conta criadora ativa para listar o perfil.
A nova consulta lê o cadastro do perfil independentemente do estado ou da
existência daquele login. A origem continua sendo o snapshot do criador real
no cadastro, sem substituição por guardião atual ou principal financeiro.

Há duas consultas: search busca perfis ativos por texto literal, com limite1..100,
cursor UUID e totais antes da página; select recebe1..100 IDs únicos e devolve
na mesma ordem, incluindo ausência explícita. Um ID de conta adulta sem perfil
correspondente não se transforma em destinatário infantil. Havendo conta e
perfil com UUIDigual, os fatos vêm especificamente da tabela de perfis.

search também apresenta cadastros com admissão pendente. select conserva o
estado archived para que o consumidor reconheça encerramentos. Nenhum desses
estados equivale à elegibilidade para envio. A seleção da audiência deverá
considerar licença, finalidade, vínculo de atendimento e estado atuais pelas
fontes apropriadas. Custódia familiar não comprova ausência de vínculo escolar
ou institucional; o diretório não decide roteamento ou moderação.

Cada registro contém somente profileId, origem histórica, nome de exibição,
status, admissionState, detailsVersion, createdAt SQL em UTC com microssegundos,
custódia explícita nullable e estado familiar quando pertinente. CustódiaNULL
permanece NULL, sem recuperação implícita pelo criador. Custódias institucional
provisória e de recuperação são fatos, sem autorizar operação institucional.

O nome exibido segue a regra atual: publicNickname ou “Criador(a)”. O nome
privado pode participar do filtro interno de busca, como no diretório anterior,
mas não é devolvido como fallback. Não são retornados email, telefone, data de
nascimento, senha, dados financeiros, principal ou lista de guardiões. Texto
continua UGC e deverá receber o tratamento visual seguro já usado na plataforma.

O Auth verifica no mesmo snapshot readonly uma sessão própria e regular da
equipe global, papel/status/senha atuais, revogação, remoção e expiração. Sessões
Kids, desktop ou de impersonação não atendem a essa finalidade. A janela de
até2s começa antes da transação, é reduzida à expiração real da sessão e vale
até depois da projeção. O timeout SQL acompanha essa janela. Falha não vira
resposta vazia e nenhum perfil é regularizado ou materializado pela leitura.

A rota POST /auth/internal/staff-recipient-directory exige token interno
configurado, recusa Bearer e headers x-auth-* e usa private,no-store. Ela é
composta no servidor real do Auth e não foi adicionada ao Gateway público.
Sua resposta inclui operador/SID/versão reais para a comunicação privada entre
serviços; o objeto completo não é DTO para navegador ou para a área da criança.

Core/staff valida a consulta, a correspondência do operador, a ordem/ausência
da seleção, o cursor/limites da busca e a relação entre custódia e estado familiar.
Um documento canônico versionado cobre fatos e paginação. O SHA256 verifica
integridade; não é assinatura, licença ou token de atendimento reutilizável.

O gateway Members consulta por operação usando apenas o token privado e o pedido
normalizado. Confere ator, SID, consulta, hash e prazo; congela os fatos antes
de devolvê-los. Respostas coerentes de outro ator ou outra seleção também são
recusadas. Alterar ou renovar o objeto original depois da consulta não estende
a captura. Nenhum consumidor pode simular um perfil ausente quando a fonte falha.

Verificação:Auth SQL202pass/0fail/973asserções, foco7/45; HTTP136/530 incluindo
registro da rota e rejeição antes do serviço. Core e três gateways26/133 em6
arquivos; novo contrato+gateway10/42. Há provas de criador bloqueado com guardião
B, cadastro com criador histórico ausente, UUID compartilhado, µs, busca literal
com %/_, paginação, pending/archived/missing, custódias, privacidade, SID/papel e
timeout real. A fixture de criador ausente não substitui a prova futura de remoção
física V2 do adulto preservando a criança. Revisão independente sem novo achado.

Sem DDL ou alterações nas migrations Auth0044/Members0196. Antes de compor o
consumidor, confirmar no Railway o SHA com este produtor em SUCCESS. Broadcasts,
efeitos duráveis, licença/roteamento reais, remoção V2, UX e corte conjunto
continuam necessários para encerrar a P1-02 e o achado021001.

A checagem remota46652645544 de fbee44ca4 encontrou dois erros nas fixtures:
cursor esperado potencialmente undefined no Auth e enums ampliadas para string
no gateway Members. Review031 registra o guard explícito e satisfies com o
contrato real. SQLfocado1/7 e gateway6/19 seguem aprovados; a correção de tipos
foi confirmada nas lanes aprendizagem e identidade/comunidade do run46658085737,
commit75e0452e3. Financeiro passou e interfaces ainda estavam em execução na
consulta, sem presumir aprovação geral do pipeline.
