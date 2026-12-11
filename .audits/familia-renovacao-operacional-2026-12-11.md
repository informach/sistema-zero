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

Pendentes deste achado: composição Gateway/Admin, fluxo visual e prova nativa, avisos de
encerramento operacional e qualificação da composição. Revisão geralF08/F17 e inventários
da proposta continuam abertos. Nenhuma promoção/deploy foi realizado neste checkpoint.
