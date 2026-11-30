# ADR004 — responsabilidade inicial e admissão por fonte

Escopo P1-02. Esta decisão organiza a implementação da proposta02 e do ADR003;
não aprova um método normativo nem publica uma política operacional.

## Responsabilidade inicial

A criança nova não tem guardião anterior que possa convidar o primeiro. Não
exigir essa guarda prévia nem usar preservação de proprietário legado para criá-la.
A sessão parental atual comprova quem emite o comando; pagamento, nascimento e
verificação de idade não comprovam, isoladamente, responsabilidade pela criança.

Criar política própria de responsabilidade inicial, com texto apresentado,
versões, tratamento da declaração, permissões aceitas e prazo explícito. Uma
política pode aceitar declaração para permissões definidas ou exigir regularização.
Sem política publicada/suficiência, conservar pendência. Não tornar revisão humana
ou biometria obrigatórias para todas as famílias por decisão implícita do código.
Cada operação sensível continua sujeita à aferição e ao consentimento próprios.

Políticas são imutáveis e têm revisão autenticada/hash/recibo real e CAS. Uma
substituta rege novas declarações; as anteriores conservam seu contrato até o
prazo ou retirada explícita. A retirada informa previamente o impacto nas provas
existentes. Nunca substituir a política real por seed aprovado pelo agente.

O aceite fica em evidência mínima, com ator/SID reais, perfil, família, texto/hash
apresentados, política/revisão, horário, operação e permissões. Não guardar
documento bruto ou fabricar verificador humano. A nova base/método de declaração
é distinta de preservação legada, convite e transferência. A relação só é ativa
com decisão suficiente e vínculo verificável à evidência e política aprovadas.

## Idade e efeitos distribuídos

Registrar separadamente a idade declarada pelo responsável real. O método é da
política etária publicada; declaração permanece inconclusiva/insuficiente. Estudo
restrito só é admitido por regra educacional explícita, sem liberar social, voz,
mídia ou outra finalidade. Nenhuma dessas decisões concede produto comercial.

A transação de preparação verifica sessão/família/cadastro/políticas e conserva
perfil pendente, custódia, evidências e intenção com IDs estáveis de operação,
fonte/revisão e alocação. Não há HTTP sob locks. Ampliar o worker existente para
reservar capacidade e materializar o perfil, sem substituir accountUserId por
familyId nem interpretar materialização pedagógica como licença da Jornada.

A execução assíncrona usa a autorização durável aceita, revalidando condições
atuais sem exigir que o navegador continue aberto. Só confirma ready com recibos
correlacionados e autoridade/custódia/fonte atuais. Cancelamento libera apenas a
alocação correspondente por comando durável; resposta perdida conserva os IDs.

## Provas e entrega

Provar política revisada/retirada, aceite literal real, nonce concorrente,
declaração insuficiente e escopo de permissões, sem falso legado. Depois provar
última vaga, ingresso sem assinatura, ACK perdido/tardio, retirada de autoridade,
cancelamento/liberação e retomada pela mesma operação. Integrar BFF/área dos
responsáveis e regularização antes de ativar a criação canônica ou o backfill.
Este desenho e suas fundações não fecham P1-02.
