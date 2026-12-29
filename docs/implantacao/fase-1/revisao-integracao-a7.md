# Revisão da integração A7 — rotas parentais

## Entrega complementar f092 e correções da coordenação

Integrada no9d15a14da sem conflito e sem perder correções anteriores. A revisão
encontrou dois problemas, corrigidos pela coordenadora:

- Um404 não distinguia legado de falta de autoridade principal ou de rota
  ausente. O Auth agora responde200 com `{kind:'legacy_profile',profileId}`
  apenas para perfil próprio ativo, custódia nula e sem qualquer histórico de
  guarda, sob sessão atual. BFF/cliente validam a prova e o alvo.404 conhecido
  é recusa de cadastro; desconhecido vira503. Nenhum erro abre o editor antigo.
  PATCH legado mantém suas próprias guardas transacionais; o principal
  canônico continua usando CAS. Perfil alheio, arquivado, migrado e guarda
  revogada não recebem prova de legado.
- O retorno inicial de carregamento dos controles impedia montar autorizações.
  ControlesMembers e consentimentosAuth agora são irmãos com chave do perfil.
  Consulta pendente/falha dos limites não bloqueia a decisão; chegada tardia não
  remonta o cartão nem apaga sua marca de leitura ou a tentativa em curso.

BFF9/69, Kids20/78, SQLparental13/79 e HTTP+scanner148/614 passaram. Duas
revisões finais independentes não encontraram novos problemas no recorte.
Browser integrado de cadastro e Limites, responsivo320/390/768/1280, foi
acrescentado ao workflow existente. Usa componentes, fontes e CSS reais e
transporte controlado; só executa no GitHub, não substitui SQL ou implantação.

9d15a14da, antes deste ajuste, passou imagemAuth46787310514, SQL46787310608 e
interfaces46787310434; art-slots4passed/2.7min. Esses resultados não qualificam
o delta seguinte, a ativação de família real, a remoção adulta ou a fase inteira.

## Primeira entrega de composição

Entrega externa cd05e81d1, publicada por merge6bc2e4312, revisada e integrada
pela coordenação sem perder as correções de recuperação Admin e de QA Pinta.
Nenhuma etapa foi encerrada por esta integração.

As rotas de admissão passaram a usar `:id`, em conformidade com as outras
rotas de perfil do Auth. As URLs públicas permanecem iguais. Foi reproduzido
o problema no servidor composto: restaurar o nome anterior provoca erro do
Memoirist no primeiro pedido, antes do handler. Com a correção, admissão,
consentimentos e cadastro são montados e atendem no mesmo servidor.

A composição real agora inclui os serviços parentais de consentimento e
cadastro. A revisão não encontrou novo desvio de autorização: consentimentos
continuam sujeitos à guarda atual e `manage_consents`; cadastro privado continua
restrito ao principal, com sessão atual, `organize_activities` e CAS. Esses fatos
são verificados pelos repositórios e não pelo papel alegado no corpo.

A coordenação corrigiu as lacunas da prova inicial:

- Dependências do harness derivadas de `HttpDeps`, com serviços reais sobre
  portas tipadas. Removidos os `?: never` e os novos casts que mascaravam
  respostas incompatíveis; operações fora do cenário lançam erro explícito.
- Respostas de consentimento e cadastro usam os DTOs Core e são conferidas.
  Ator, perfil, finalidade, contexto e hash do comando são verificados.
- GET e PATCH de cadastro têm caso positivo, além da recusa após perda da
  sessão. Admissão é montada junto, para exercitar a árvore real de rotas.
- A prova de campo extra usa uma decisão válida, isolando a rejeição do campo
  indevido. Antes ela também usava uma decisão inexistente, o que enfraquecia
  a conclusão sobre a estrita validação do corpo.

RED da colisão:0/1, mensagem de conflito de nome do parâmetro. Código restaurado
antes de publicar. GREEN:147 testes/614 asserções em HTTP e scanner. SQL parental
dirigido:33 testes/197 asserções, banco descartável, sem skips. Revisão independente
final sem novos achados. Esta prova HTTP substitui apenas portas no teste; não
qualifica autoridade fictícia para produção ou para o probe operacional.

O conjunto novo exige tipos/SQL/browser e CI próprios no GitHub. Staging ainda
precisa receber os SHAs/migrations; remoção A→B e limpeza de QA continuam
pendentes das cercas046002, destinação046003 e corte dos consumidores A1+A2.
A7 completo, A8 e P1-02 permanecem abertos.
