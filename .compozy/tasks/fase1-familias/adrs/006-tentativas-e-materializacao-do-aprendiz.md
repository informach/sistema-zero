# ADR006 — tentativas de admissão e identidade do aprendiz

Escopo P1-02; desenvolve ADR004/005. Não cria licença, aprovação normativa ou
outro worker. A criação é um fato imutável; admissão pode precisar de nova fonte,
regularização ou compensação. Esses ciclos não devem compartilhar estado mutável.

## Tentativas sobre o mesmo perfil

Preservar profileCreationIntents como pedido original e snapshot inicial. Tentativas
de admissão têm IDs próprios, perfil/família, fonte/revisão, alocação/reserva/
cancelamento estáveis, ator/prova atuais, request/hash e transições por CAS.
O job existente aponta a tentativa corrente por FK composta com profileId; não
criar outra fila ou outro contador. NULL continua restrito ao ramo legado sem
custódia nem histórico canônico. Lease e ACK identificam também a tentativa.

Trocar fonte é comando idempotente autorizado sobre o mesmo perfil, com versões
esperadas. A sucessora aguarda o cancelamento terminal da anterior antes de reservar.
Enquanto essa troca estiver em curso, não aceitar outra substituição concorrente.
Não reescrever o aceite original, apagar tentativas ou criar outra criança.

O worker reserva, materializa, reconfere a mesma reserva e conclui localmente.
A transação final confere tentativa corrente, lease, perfil/custódia, autoridade
e idade atuais e o prazo real de conferência Members. Nenhum HTTP sob locks.
Falha de transporte retenta; fonte cheia/revisão incompatível ou regularização
ficam observáveis. Cancelamento de pendência preserva criança e provas, liberando
somente sua reserva. Perfil já admitido usa gestão de alocações própria.

## Materialização independente do login do criador

Não basta retirar JOIN users do claim: o inicializador antigo envia accountUserId
e lockLearningOwner exige que esse login não tenha cerca de exclusão. O ramo
canônico precisa receber LearnerIdentity pelo RPC privado autenticado e distinguir
snapshot histórico do criador de proprietário/autorizador atual.

Reutilizar projeção e reconciliação pedagógica existentes. Criador histórico não
é substituído por familyId ou pelo novo responsável. A classificação de perfil
canônico e sua cerca de exclusão são próprias da identidade infantil; exclusão
do login não equivale a exclusão da criança. Essa projeção não autoriza acesso:
guarda, custódia, idade e licença continuam conferidas nas fontes responsáveis.

O inicializador legado permanece identificado para dados sem custódia. A purga
legada deve recusar escopo canônico antes de mutações; remoção adultaV2 e pedido
verificado de exclusão infantil usam escopos distintos. Não reutilizar uma flag
genérica de bypass de exclusão nem fabricar um adulto para materializar a criança.

## Provas e ativação

Provar creator removido com criança preservada e outro responsável; encerramento
infantil terminal; UUID histórico compartilhado entre login/perfil; ACK antigo
após troca; cancelamento perdido antes da sucessora; fonte cheia/revisão concorrente;
e regularização sem novo perfil. Conectar DI/rotas públicas somente após produtor
implantado e integração dos escritores, leitores, purgas e UX. Gate de reconciliação
de migrations de produção permanece obrigatório. Nenhum desses pontos está marcado
concluído apenas por este desenho.
