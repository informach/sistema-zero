# Regularização etária pelo responsável — A7

O principal autorizado pode conferir e declarar o nascimento já salvo de um
perfil canônico existente, inclusive pendente. A declaração continua insuficiente
para verificar idade. Não admite a criança, concede licença, altera guarda ou
autoriza câmera, publicação, mensagens e demais propósitos sociais.

## Percurso implementado

Na aba Perfil, o cadastro canônico mostra a situação atual, o nascimento salvo e,
quando cabível, os termos publicados. O responsável deve confirmar expressamente
o nascimento exibido. Uma data incorreta deve ser corrigida e salva pelo editor
existente antes da declaração; o comando declaratório não recebe outra data.

Só principal com `organize_activities`, prova e sessão parental própria atuais
alcança esse cadastro privado. Gravar exige login recente. Conta compradora,
criador histórico e lista financeira não participam dessa autorização: B pode
declarar como principal atual mesmo com A bloqueado. Acompanhante, pagador sem
guarda, aluno, suporte e SID encerrada não ganham essa ação.

Os estados são distintos: falta de nascimento, declaração disponível, nenhuma
nova declaração necessária, revisão humana necessária e indisponibilidade.
Avaliação humana vigente permanece intacta; revisão humana vencida e evidência
revogada exigem análise administrativa. Não há mensagem de solicitação enviada
nem fila humana fictícia. O Admin mantém seu percurso real de avaliação.

## Fronteiras e persistência

Core publica contratos privados mínimos em
`@sistemazero/core/assurance/parent-age-declaration`. Auth tem porta, serviço,
repositório e composição próprios. GET/POST exatos
`/auth/parents/profiles/:id/age-declaration` passam pelo Gateway e pelo BFF Kids
`/api/parents/children/:id/declaracao-etaria`. Nenhuma rota administrativa é usada
pela família. Respostas são privadas/no-store e o BFF confere a SID do documento,
CSRF, corpo limitado, identidade do alvo e correlação do recibo. Um404 desconhecido
é indisponibilidade; não prova ausência de guarda.

Leituras usam snapshot RRreadonly, sessão/prova e menor prazo, incluindo a
qualificação positiva. Escritas usam a ordem de locks do plano e conservam a
janela parental original até o commit. Data, faixa, resultado e validade vêm do
perfil travado e da política educativa publicada. A validação comum de política
é compartilhada com a criação inicial, preservando seus protocolos distintos.

O ledger existente registra evidência, decisão e auditoria. Só uma declaração
anterior elegível pode ser substituída, atomicamente com sua sucessora. Nenhuma
migration nova foi necessária. O nonce pertence ao ator, perfil e comando
normalizado; não inclui SID ou relógio calculado. Replay autorizado devolve
recibo histórico mesmo após nova SID, mudança etária ou retirada da política,
sem renovar a avaliação. Nonces de revisão/revogação não são reaproveitados.

## Verificação e limites

SQL dirigido:12 testes/61 asserções após o caso adicional de nome histórico.
Antes desse ajuste de leitura, a regressão de identidade+aferição passou345/1949
e a criação familiar passou62/298. Não somar execuções sobrepostas como uma suíte.
O caso de INSERT vencido desfaz sucessora, revogação e auditoria; há prova de
duplicata concorrente, corrida real com edição de nascimento e B sem compra.

Core3/22, domínio18/48; transportes parentais34/254; UI parental40/155, incluindo
editor e páginas reais com transporte controlado. Gateway3/170. Revisão independente
encontrou404 desconhecido convertido em recusa; corrigido e coberto em GET/POST.
Navegador320/390/768/1280 passou no run46813740596/job143230101482 do012d8a408,
incluindo declaração explícita e releitura. Artifact15572811861 teve SHA256
7641bb7a00c92233cbf7e69dcfd97bb566821b24c58359552c6bbd3b131854a1 conferido;
inspecionadas capturas320/1280 e recibo320. O título do novo cartão foi então
alinhado ao sz-display dos demais cartões; o editor orienta a reconferência
atual após salvar e deixou de anunciar comunidade adulta fora desta proposta.
Esses ajustes visuais/textuais exigem nova execução. A tipagem de dois fixtures
Core apontada no CI foi corrigida pelos tipos reais, sem casts. Novos tipos
e teste controlado não substituem o percurso Next/Auth implantado.

Qualificação posterior doab6137c0f: quatro grupos de tipos46816115730 aprovados
e interfaces46816115705 aprovadas. Artifact15572363901 teve SHA256
83399dbe4cd1c3533995c4a24ac5ad6cb5d28cf7333fd9b0cbf253f255d947c2 conferido;
cadastro320/1280 inspecionados após os ajustes de título/copy. Essa qualificação
fecha a pendência visual desses ajustes; CI global e implantação continuam
independentes. A SQL/imagemAuth de012 continuam evidência da fonte correspondente,
sem alterações posteriores de runtime nesses produtores.

O bloco ainda depende de qualificação remota e do aceite integrado. Não aprova
política operacional nem ativa recursos sociais. Corte A1+A2, critérios046002/003,
A8, teste remoto A→B e limpeza continuam separados e pendentes.
