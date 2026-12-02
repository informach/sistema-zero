# Origem legada do estudo — preservação do modo sombra

A decisão registrada em direitos-acesso.md continua sendo sombra e jogo novo.
Separar sujeito e armazenamento na P1-02 não ativa antecipadamente a decisão
comercial positiva dos cursos gravados. O consumidor nativo que só consultava
concessões novas bloquearia direitos V1 ainda não qualificados no corte P1-20.
A integração desse ramo está bloqueada até preservar a transição aprovada.

O Auth publica `/auth/internal/learner-legacy-access-origin`, finalidade
`learner_legacy_access_origin`. O pedido é a tripla real conta autorizadora,
perfil e SID de estudo. O snapshot RR somente de leitura usa os predicados reais
de sessão, dispositivo, grant, guarda, custódia e admissão. Retorna a identidade
histórica da criança e a família atual com seu legacyOwnerUserId factual.
Esse registro pode diferir do criador e do responsável atual, inclusive após a
remoção física dos logins históricos. Campo nulo continua nulo: ninguém vira
comprador por inferência.

A resposta não é licença, matrícula, consentimento ou aprovação de compra. O
Members precisa consultar a matrícula V1 real dessa origem, preservar o guard
vigente e registrar a comparação em sombra. Dados da Jornada são lidos pelo
perfil e criador histórico, separadamente da origem comercial. Não fabricar
Entitlement, VerifiedActor, família, preço, período ou concessão. O consumo deve
correlacionar ator, identidade, família e versão com o scope original e manter o
menor prazo de ambos até o efeito SQL. Mudança de custódia não é readotada no meio
da requisição. A fonte não está exposta pelo Gateway público.

O prazo começa antes de obter a conexão e termina em até dois segundos, limitado
à sessão/guarda atuais; é conferido dentro e depois da transação. Token interno
configurado obrigatório, Bearer e X-Auth de navegador recusados, private/no-store.
Não há DDL, migração automática de clientes ou ativação de venda.

Provas: PostgreSQL real3/29, incluindo criador A, autorizador B e origem C todos
distintos, A/C fisicamente removidos, origem nula, revogação, SID parental e prazo
original; servidor HTTP completo146/650. Revisão independente Core/repositório
sem bloqueador. Extração literal de storage-identity.ts evita ciclos de importação.
Ainda requer CI do SHA e prova do consumidor com Auth e Members reais.
