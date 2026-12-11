# F47 — conferência operacional da renovação

Implementação privada, ainda sem qualificação SQL/tipos ou ativação em staging.

A capacidade nominal compartilhada entre extras e renovação relê papel, senha preparada e
autenticação persistida no mesmo frame OwnRegular. Inspeções exigem autenticação recente;
staff confere, administração retoma. A borda HTTP é única, com token interno, sessão regular,
corpo estrito de até2KiB, recusa de suporte/perfil e resposta sem cache.

A fila inclui apenas revisão ou intenção pendente por30min, com filtro antes do limite e
cursor UTC de seis casas. A inspeção registra operação, ator/SID/papel, hash da fonte e prazo
de15min. A retomada trava família→pedido→cobrança→intenção→inspeção e revalida fonte, lease,
operador e confirmação. Reutiliza a intenção original; não substitui autoria, contrato,
destinatários, lembrete ou chave de cancelamento. Replay devolve recibo histórico de aceite.
Não há HTTP financeiro sob trava nem cancelamento declarado pela ação da equipe.

Migration0048 gerada pelo Drizzle, snapshot encadeado e relógio posterior a0047 conferidos.
Novos testes SQL exercitam privacidade, papéis, retomada/replay, fonte alterada, lease,
expiração e cursor em microssegundos. Ainda precisam rodar no PostgreSQL remoto.

Rodada7463d9138d/48816841247:11jobs passaram e o SQL Funil falhou em1teste de trava
(36pass/1fail). A fixture não fornecia a nova autenticação factual e não chegava à trava;
preparação corrigida preservando a observação real de pg_blocking_pids.

Checkpoint6c3cd197eb/48824235588 passou o SQL Funil incluindo os quatro casos operacionais
novos e a regressão real Auth/extras. O tipo Funil apontou uma fixture opcional, corrigida
com guarda explícita do pedido. O Gateway e o BFF/Admin foram compostos com SID do documento,
DTO estrito, correlação da resposta e erros públicos fixos. FocaisBFF/Gateway4pass/35assert.
A tela usa a mesma inspeção/nonce em nova tentativa, confirmação explícita, step-up sem
repetição automática e invalidação na troca de sessão. Prova nativa foi adicionada às
suítes oficiais; ainda não rodada para esta composição.

Rodada6cd534ad6d/48826299846: o SQL e o tipo Funil passaram. A prova nativa chegou à
inspeção e reproduziu excedente horizontal em320px: o botão repetia a data inteira do
pedido em uma linha. O rótulo visível foi simplificado (a data já está no cartão) e todas
as ações deste painel receberam altura mínima44px, largura limitada e quebra natural.
A verificação original de excedente foi mantida, sem aumentar a janela.

GREEN nativoe7caa16e2c/48827043068/job150131199671: fila indisponível, inspeção nominal,
step-up sem repetição, confirmação explícita, resposta perdida com mesmo nonce, staff sem
retomada,320–1280px e troca de sessão passaram. A rodada reprovou somente o tipo Admin:
inferência do retorno genérico do BFF e união heterogênea de headers na fixture. Os tipos
concretos vêm agora dos schemas de resposta e a fixture declara sua coleção de headers.
Tipos remotos completos e a candidata conjunta ainda precisam de qualificação.

Avisos factuais de encerramento: o webhook passa o estado confirmado (canceled/expired),
conserva a origem e persiste uma caixa de saída idempotente antes de reconhecer a entrega.
Ela é separada de family_renewal_requests: não cria ator/consentimento humano. O ciclo
reivindica até4 registros com lease120s, lê os0–2 destinatários financeiros atuais pelo
Auth e os fixa sem inventar comprador quando a lista está vazia. Fonte indisponível
permanece pendente. Recibos de entrega usam chave por assinatura/conta e CAS do lease;
falha de contato ou envio não vira entrega concluída. Nenhum HTTP ocorre sob trava SQL.
Modelo factualfamily-renewal-ended não atribui autoria nem inventa prazo de acesso.
Migration0049 gerada oficialmente, ainda sem aplicação ou qualificação SQL remota.

O jobSQL da rodadaefb6fa584a/48829186645 passou com0049 e os novos casos; o navegador
também passou. A rodada foi substituída automaticamente antes do último tipoAdmin terminar.
O CI global anterior encontrou interferência da suíteDOM no BFF: GlobalRegistrator troca
Request/Headers e remove o headerOrigin/Sec-Fetch-Site de uma requisição construída para
simular origem cruzada. Reproduzido com preloadDOM:1pass/1fail (403 esperado,200 observado).
A prova HTTP passa a usar o mesmo processo isolado que as demais portas sensíveis do Admin;
as verificações de origem continuam intactas no produto e no teste. Nova prova com o preload
e tipos completos ainda precisam de conferência.

Pendentes deste achado: qualificação do fluxo visual e da composição, avisos de
encerramento operacional e qualificação da composição. Revisão geralF08/F17 e inventários
da proposta continuam abertos. Nenhuma promoção/deploy foi realizado neste checkpoint.
