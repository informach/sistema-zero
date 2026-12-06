# Aceite das regras da comunidade Família

Correção FAM-26 da revisão solicitada pela direção. O desenho implementa o requisito já aprovado
no PDF `Sistema_Zero_Familia_Proposta_Completa.pdf`, página40: regras aceitas na primeira
participação. A fonte e seu hash estão no relatório da revisão. Não é um novo termo de compra,
consentimento parental ou promessa de atendimento.

## Decisão

O documento canônico no Core tem versão, texto e SHA-256. O Hub é dono do recibo de aceite e
exige esse recibo na mesma transação que cria tópico/comentário ou adiciona reação na comunidade
adulta real, identificada por `CREATOR_CLUB_SLUGS.adult`. A interface Família apresenta o texto
e pede concordância explícita; uma interface antiga não pode ignorar a proteção do servidor.

Alternativas avaliadas: apenas checkbox no navegador não protege chamada direta; aceite genérico
no cadastro mistura finalidades e não identifica versão. Recibo próprio no Hub preserva o dono
da participação e permite conferir conteúdo e aceite no mesmo commit.

## Identidade, dados e efeitos

Só sessão própria adulta atual, resolvida pelo protocolo geral existente. Conservar sujeito,
geração factual, janela original, limite SQL e guarda final. Não persistir SID, JWT, nome ou email.
O navegador fornece somente operação, versão e hash esperados. Repetição idêntica devolve seu
resultado; operação reaproveitada com outro documento é conflito. Versão antiga exige nova leitura.

Aceite não concede acesso nem contorna banimento, mute, licença, anexos ou moderação. Equipe
também aceita antes de publicar. A proteção cobre somente a comunidade adulta; outros espaços
e Mural preservam seus contratos. Leitura, denúncia e retirada da própria reação não exigem aceite.
O recibo é imutável no fluxo comum; a exclusão de conta deve tratá-lo pelo fluxo privado existente,
sem inventar retenção legal nem impedir a exclusão por uma FK nova.

## Experiência e implantação

Família apresenta as regras completas com a identidade visual atual e botão de concordância.
Regras indisponíveis, divergentes ou sessão trocada impedem participação e permitem tentar de
novo; não exibir falso aceite. Respostas tardias de outra sessão não liberam o compositor.
Denúncia protegida permanece disponível sem concordância.

Migração oficial Hub0033 somente após reconferir remoto/journal; sem backfill de aceite fictício.
Publicar servidor e interface coordenados na staging. A ausência do novo contrato falha fechada.
Não houve aprovação de produção nem envio de comunicação por este desenho.

## Evidências de aceite técnico

Chamada direta sem recibo; versão/hash errados; replay/ACK perdido; namespaces e gerações;
sessão revogada, Auth indisponível, espera de lock e expiração; rollback sem conteúdo/recibo
parcial; aceite e publicação concorrentes; reações; outros espaços/Mural; denúncia independente;
exclusão de conta; UI em telas estreitas e troca de sessão. Dublês devem ser declarados e não
substituem provas com Auth/Hub/PostgreSQL reais.
