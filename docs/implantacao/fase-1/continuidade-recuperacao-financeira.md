# Estudo durante recuperação financeira da família

A perda do principal financeiro é representada pelo modelo existente
`FamilyAccountAggregate.losePrincipal`: família `recovery_pending`, principal
NULL e nova versão. Isso não troca a custódia da criança nem termina a guarda
válida de outra pessoa. A recuperação da custódia do perfil é outro estado,
`profiles.custody_kind=recovery_pending`, e continua impedindo o estudo.

Foi reproduzida uma falha real no PostgreSQL descartável: A criou a criança,
B recebeu guarda válida e autorizou estudo; depois de perder o principal
financeiro e apagar fisicamente o registro do adulto A, o reconhecimento de
B devolvia lista vazia. O predicado aceitava somente família `active` e
confundia regularização financeira com perda da autorização de estudo.

`familyStudyStatePredicate` agora aceita família ativa ou recuperação com
principal NULL. Os predicados de custódia do aparelho/perfil e `readDeviceScope`
compartilham essa regra. Os dois consumidores do estudo foram atualizados sem
criar uma segunda decisão de guarda. A consulta continua exigindo perfil
ativo/pronto, custódia familiar, vínculo correto do aparelho, grant vigente,
sessão real e permissão atual `organize_activities` do guardião.

Família fechada, recuperação ainda com principal presente, custódia pendente,
perfil arquivado e guarda revogada permanecem negados. Não foram alterados
`authorizeMember`, principal financeiro, permissões de cobrança, origem,
custódia, consentimentos ou licenças. B não vira comprador nem membro financeiro
por acompanhar a criança. Credencial de estudo não concede licença comercial:
essa decisão continua sendo de Members e de suas fontes positivas.

A prova positiva usa aparelho cadastrado por A e autorização corrente de B.
Depois da perda financeira explícita pelo agregado e do DELETE de A, B mantém
reconhecimento, JWT, dados do perfil, refresh e fonte privada de armazenamento.
Pode listar, renomear/renovar a autorização, autorizar outro aparelho e usar
código pela guarda que já possuía. O perfil e o aparelho conservam a origem A;
o principal fica NULL e B permanece acompanhante sem associação financeira.

Outro caso apaga o adulto A cujo UUID também é o ID da criança. O usuário
adulto deixa de existir, o perfil permanece e a fonte devolve
`learner_profile` com ator B e origem A, sem recriar conta adulta. O teste
negativo verifica cada bloqueio pelo JWT, pelo reconhecimento e pela tentativa
de autorizar outro aparelho.

Evidências: RED0/1 por falha de negócio, seguido de foco4/37 e regressão SQL
Auth212/1046, sem falhas. Políticas de estudo/guarda:10 testes/44 asserções.
Revisão independente inicial e do caso de UUID igual sem novos achados. Sem
DDL, novos endpoints, DI, credencial fictícia ou flag para ignorar exclusão.

O DELETE físico e a preparação de estado foram exclusivamente fixtures do
banco descartável. Isso comprova o comportamento dos serviços reais do Auth
nesse estado; não implementa a remoção V2 operacional, sua autorização e ledger,
purga dos demais serviços, retenção ou UX. O protocolo V2 deve preservar a
criança, guardas e evidências históricas que sustentam a autoridade de terceiros,
além de terminar credenciais/relações próprias do adulto. Não deve converter
perda de login em revogação automática de evidência histórica de outra guarda.

P1-02 e021001 continuam abertos até concluir consumidores, V2 e corte conjunto.
Nenhuma operação foi feita em produção. A qualificação de tipos e CI do novo
conjunto é feita no GitHub; a correção de tipos Members de review032 foi
publicada separadamente: a lane antes reprovada (aprendizagem) passou no
run46668177516 de f3b758e98, assim como identidade e financeiro. SQL46668177226
aprovado; interfaces ainda em execução na consulta. Este novo conjunto Auth
continua sujeito aos próprios checks remotos.
