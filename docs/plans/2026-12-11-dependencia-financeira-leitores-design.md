# F08 — fechar leitores, capacidade e continuidade financeira

Trabalho autorizado da revisão integral, ainda incompleto. Autonomia civil18;
dependência financeira até24 completos; saída aos25; mesmo sujeito/histórico e
autoria; confirmação própria com testemunho dos responsáveis, sem veto permanente.
Produção somente leitura. Não implantar a preparação financeira parcial.

## Estado confirmado na inspeção

O Auth já tem `family-dependency-fact.ts` e o protocolo privado v1 por até100
perfis: família, ageVersion e corte civil, sem nome/nascimento/guarda no recibo.
Pedido e resposta conservam a janela original civil/monotônica de2s. A composição
Members atual prepara essa prova antes das escritas de admissão/alocação/compra.

O corte persistido limita leituras, mas não comprova idade atual. Os leitores não
podem aceitar metadados NULL da base nova ou ignorar correção de nascimento.
`PreparedFamilyDependency` é ligado a uma fonte e serve à admissão. Não transformá-lo
em cache global, bearer ou prova implícita de acompanhamento de um adulto.

Chamadas de leitura encontradas:
- AccessRightsRepository.evidence/profileEvidence/readGrantEvidenceRows: projeção
  central de concessão/alocação; hoje só combina o prazo salvo com endsAt.
- AccessDecisionService, GuardianCoverageService, AccessShadowService,
  AccessOperationsService, profile-recorded-license, learning-course-authorization,
  SchoolStudentService e profile-license-evidence. Algumas já estão sob locks:
  preparar fatos antes da transação, sem RPC sob travas.
- family-commerce-coverage, family-profile-sources, family-profile-allocations,
  profile-capacity, purchase-fulfillment, purchase-source, broadcast-eligibility,
  school-access, activity-demo-continuity e operações de continuidade têm projeções
  ou contagens próprias que também precisam da regra atual.
- activeProfileAllocationAt hoje libera capacidade só com corte persistido. Uma
  ausência de fato atual não pode virar vaga livre nem liberar compra nova.

## Regra de integração

1. Identificar compra dependente pela fonte/política/recurso autoritativos do mesmo
   snapshot SQL. Concessão manual, direito escolar, Jornada histórica e cobertura
   independente conservam seu regime. Ausência de Auth não bloqueia uma licença
   independente válida nem cria isenção para a base nova.
2. Preparar fatos correntes em lotes fora das transações, com instância física
   explicitamente passada pelo caso de uso. O SQL relê fonte, par e versões;
   alteração desde a pré-leitura sem prova correspondente falha fechada.
3. Reutilizar uma projeção única para licença, coleção, continuidade e capacidade.
   Fato desconhecido/fora da família é indisponibilidade, nunca licença positiva
   nem capacidade liberada. ageVersion e corte salvo não substituem a fonte atual.
4. O corte físico é por alocação, sob fonte→alocação e CAS das versões, preservando
   o restante da família. Guardar marco civil e idade usados no recibo existente.
   Não revogar toda a fonte comercial para encerrar uma vaga de dependente.
5. Continuidade30/90 usa o corte real original, inclusive antes do worker. Não
   renovar prazo ao observar/repetir. Conservar projetos, versões, fontes próprias
   e proveniência. Linha terminal não reabre silenciosamente após corrigir idade.
6. Adulto25+ usa conta regular própria na Família e cobertura adulta genuína para
   o mesmo perfil histórico. Não clonar aluno, atribuir vaga infantil ou abrir JWT
   Kids. Preservar também trabalhos da eventual identidade adulta já existente.
   Seleção de sujeito é explícita e revalidada pelo Auth, nunca WeakMap/estado
   ambiente. A titularidade histórica e a família que financia são fatos distintos.
7. Compatibilidade de rollout: endpoints antigos com DTO estrito não podem receber
   campos novos sem versão. Preparar produtor antes do consumidor e conferir
   fonte real em cada onda. Desconhecido falha fechado no benefício dependente.

## Capacidade sem consulta por filho

Detalhamento de implementação da reconciliação:
- Contar linhas fisicamente active; cachedcut nunca desconta capacidade sozinho.
- Pré-leitura do source seleciona no máximo100 candidatos, com versões de fonte
  e alocação, ordenados pelo último probe. O pedido Auth reúne candidatos e novos
  perfis, com teto100 e uma consulta; quando o pedido já ocupa100 posições, a
  reconciliação fica para o worker. Não abrir RPC depois de travar a fonte.
- PreparedFamilyDependency retém candidatos imutáveis e fatos atuais separados
  da regra de elegibilidade da NOVA vaga. Fato conhecido já vencido pode encerrar
  a própria linha candidata, mas nunca admitir. Ausente/desconhecido não libera.
- Sob fonte→alocação, conferir IDs/proprietário/sourceVersion/allocationVersion
  e CAS. Atualizar metadados com correçãoDOB atual; se vencido, endsAt é o momento
  físico e familyDependentUntil guarda o corte civil. Linha ended nunca reabre.
- Acrescentar probeAt apenas para agendamento durável, jamais para autorização.
  Valor inicial1970 significa não verificado, sem afirmar fato Auth. Índices
  parciais globais e por fonte permitem lotes limitados sem ordenar100000 linhas.
  Atualizar probeAt de fatos unknown sem liberar vagas evita inanição do restante;
  falha de RPC não avança a fila. Só mudanças de metadados/estado incrementam a
  versão comercial; o probe inalterado não cria conflito em todo uso.
- Worker pega fontes com probes antigos em lotes e prepara os mesmos fatos fora
  do SQL. Reutiliza o gravador/CAS; cada operação tem sua própria janela real2s.
  Comparar versões novamente sob lock e marcar probe somente no commit. Não
  usar memória como cursor durável. O fluxo síncrono usa o mesmo gravador antes
  da contagem para liberar uma vaga vencida sem aguardar o próximo ciclo.
- Continuidade consulta o marco civil delimitado pelo período real, preservando
  o início original e sem inventar intervalo se DOB moveu o corte para antes dele.
  A migração0327 não aplicada será regenerada oficialmente; não editar SQL/meta.

O contrato aceita capacidade de até100000. Não buscar todos os fatos de todos os
perfis a cada compra. Uma contagem conservadora de linhas fisicamente ativas pode
ocupar temporariamente vagas, mas nunca vender além do teto. Só descontar corte
vencido quando uma prova Auth corrente o confirmar; o preparo pode reconciliar
candidatos vencidos em lotes limitados antes das travas, depois CAS e nova contagem.
NULL e corte futuro não provam inatividade. O worker deve reconciliar DOB corrigido
e dados antigos; considerar eventos duráveis de mudança de idade para evitar
esperar o próximo aniversário salvo. Evento é gatilho, não prova de autoridade.

Na licença, classificar a fonte e preparar fatos fora dos locks; projetar o prazo
atual antes da decisão. Um profileId não exige RPC por concessão. Reutilizar a
mesma prova em toda a operação, sem transportá-la em comandos/recibos. Precisam
ficar explícitos o contexto original e a diferença entre caminho fora e dentro
da transação; nunca inserir RPC escondido num repositório usado sob locks.

Casos de correção ainda a qualificar: corte atual anterior ao início de uma
alocação criada com DOB errado; corte salvo já passado mas linha ainda ativa e
DOB corrigido para idade elegível; linha fisicamente terminal não reabre sozinha.
Evitar que um intervalo inconsistente derrube também uma licença independente.
Separar data do encerramento físico do marco civil que ancora a continuidade.

## Provas e execução

- RED inicial em family-dependency-allocation.test.ts: nova base com alocação
  representativa de rollout NULL não pode liberar curso sem fatos atuais. O setup
  usa escrita comercial/admissão reais; o frame Auth sintético fica identificado.
  Ainda é necessário executar o RED remoto e confirmar sua causa exata.
- Depois: identidade Auth real corrigida/ageVersion, fatos vencidos/futuros,
  indisponibilidade com licença independente, autorização trocada durante preparo,
  locks/commit tardios, capacidade concorrente e CAS por alocação,30/90 nas bordas.
- Traçar BFF Família→Auth→Members→ferramentas/G3/Multiplayer para o sujeito adulto
  histórico. Qualificar propriedade, papel/família atual, troca de sessão, abrir,
  salvar, reabrir, enviar, compartilhar e preservação de versões anteriores.
- Tipos/builds/SQL/navegador e desempenho pesados na nuvem. Migrações oficiais:
  Members0327 financeiro já gerado, não aplicado; Auth0071 de casos é independente.
  Se o schema precisar mudar, regenerar oficialmente antes de implantar e guardar
  evidência das versões e dos journals reais.

Não considerar este desenho nem as provas anteriores da admissão como fechamento
dos leitores financeiros ou da experiência adulta. Continuar revisão geral e
deploy da candidata incremental em paralelo.
