# Reversão excepcional de junções

Regra aprovada na revisão: responsáveis afetados confirmam exclusão e junção;
equipe atua em disputa ou recuperação. A reversão manual atual recebe apenas
staffId, confere o papel do cabeçalho e muda a fila sem uma sessão SQL atual ou
um caso vinculado. O caminho automático de compensação técnica é separado.

## Decisão de implementação

Registrar um caso nominal em duas etapas: preparar a conferência e confirmar a
reversão. A preparação guarda motivo, justificativa limitada, operador, SID real,
runId, nonce e hash do estado conferido. A confirmação relê a sessão própria,
senha/papel atual de superadmin e autenticação recente, recompõe o estado e exige
o mesmo caso/nonce/hash. A transação conserva o prazo físico/civil original de2s.
Não há aprovação humana fabricada por worker ou por identificador do formulário.

Uma confirmação só por cabeçalho não atende à regra; um chamado livre sem ligação
ao run também não comprova o objeto revisto. O caso nominal reutiliza a mecânica
transacional da governança para sessão, conta, par de perfis e prazo. Uma tabela
específica preserva tentativas/repetição sem sobrescrever histórico ou estender
operações de guarda com outra finalidade.

O hash inclui o par, estado/atualização da junção, consentimento e passos, dados
dos perfis mostrados e revisão dos responsáveis/titulares. Mudança invalida a
conferência. O caso tem validade comercial limitada; ela não substitui os dois
segundos da autoridade factual de cada comando. Quem preparou deve confirmar na
mesma sessão atual. Outra pessoa/caso/run/nonce ou sessão revogada é recusada.

O operador não pode ser criador, responsável, titular confirmado ou membro de uma
das famílias afetadas. A negativa não altera a junção nem cria caso aplicado.
As travas seguem conta→escola/par→perfil→junção→caso, como os comandos existentes.
Não há chamada remota sob essas travas. Repetição válida conserva o mesmo recibo;
perda de resposta não abre uma nova reversão. O worker segue seu lease normal.

## Superfícies

Core publica contratos estritos de preparo, conferência e confirmação. Auth guarda
o caso e executa a mudança na mesma transação. Gateway mantém JWT/superadmin,
corpo/rate limit explícitos. Admin usa sessão própria e step-up existentes,
mostrando os dois perfis, a junção e a finalidade antes da confirmação. BFF não
aceita operador, SID, estado ou prova de sessão do corpo.

Dados e justificativa ficam no caso privado, sem logs do corpo nem envio de
mensagens. O FK do caso acompanha a remoção do run já prevista na exclusão do
perfil; o identificador do operador não vira uma FK que impeça sua própria remoção.
Migração Auth aditiva gerada pelo script oficial; nenhuma aplicação isolada desta
preparação. O protocolo antigo deixa de autorizar reversão sem caso.

## Evidência necessária

RED HTTP/SQL do cabeçalho sem sessão atual. GREEN com login real, negação por
papel revogado, sessão encerrada/impersonada, autenticação antiga, vínculo pessoal,
caso de outro operador/par, conferência vencida/modificada e repetição concorrente.
Provas de espera sob lock e de commit tardio mantêm os2s. Interface nativa confirma
preparo→conferência→confirmação e perda de resposta, em320–1280. Nenhuma dessas
provas será confundida com compensação automática, aprovação editorial ou deploy.
