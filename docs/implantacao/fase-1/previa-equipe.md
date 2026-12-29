# Prévia de aprendizagem pela equipe

A prévia usa a fonte privada `/auth/internal/staff-learning-preview`. A finalidade
é `learning_preview`, com ator e SID próprios e alvo discriminado `lesson` ou
`course`. Members conserva o alvo e a janela originais ao conferir o conteúdo.
A fonte não publica licença, progresso, tentativa, conclusão, mensagem ou prêmio.

O Auth verifica o papel global atual, conta ativa, senha preparada, SID regular,
refresh vivo e ausência de suporte, desktop ou perfil infantil. Reaproveita a
primitiva factual `readCurrentStaffSession`; a autoridade de conversa, guarda ou
direitos administrativos não substitui esta finalidade. A transação é RR somente
de leitura e a janela começa antes de obter a conexão.

A validade termina no menor prazo entre2s, a família de sessão e o último refresh
regular ainda vivo daquele SID. O mesmo predicado define existência e prazo do
refresh; tokens revogados, rotacionados ou com perfil não estendem a prova. Perda
de papel ou encerramento exige nova leitura e recusa a prévia mesmo que um JWT
anterior ainda diga equipe. O consumidor confere correlação, relógio e prazo no
retorno, sem renovar a prova recebida.

A rota exige token interno configurado e recusa Authorization ou X-Auth de
browser. Ela é composta no servidor Auth e na composição real, sem expor uma
rota pública do Gateway. Usa as variáveis privadas Auth/Members já existentes.
Não há migration ou dado retroativo.

Provas dirigidas: AuthSQL14/80, incluindo quatro casos da nova fonte e regressão
das autoridades administrativas/conversas. O teste do refresh250ms reproduziu
prova2s antes da correção e passou após o ajuste da primitiva compartilhada.
A fonte HTTP usa repositório e PostgreSQL reais; testes não substituem aceite dos
consumidores nativos, CI do novo SHA ou conferência em staging. As bases GUID dos
testes foram removidas. Nenhuma sessão ou conta real foi alterada.
