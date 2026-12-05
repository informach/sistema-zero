# Continuidade imediata após verificar o projeto

Escopo autorizado em 05/12: objetivos das duas crianças e lentidão primeiro, produção e
código nas duas stagings; investigação de salvamento fica para depois.

A API já confirma a evidência e devolve `sectionProgress`, mas o cartão o descartava e
só pedia refresh. A navegação dependia de outra leitura completa. A correção usa o recibo
confirmado na mesma renderização; o refresh continua em segundo plano. Não conclui a aula,
não infere aprovação do código e não remove nenhuma regra do servidor.

Alternativas consideradas: esperar o refresh mantém a demora; desbloqueio otimista antes da
resposta é inadequado; usar a resposta autoritativa elimina a dependência adicional.

O recibo só vale para a mesma revisão e sequência de seções. Perfil e aula são donos do
componente; edição, substituição do editor e retirada da verificação continuam abortando
respostas antigas. Nova leitura do servidor substitui o recibo. Controle de abertura da
professora continua prevalecendo nas salas ao vivo. A conclusão final mantém suas regras.

Verificação: testemunha antes da correção e testes após a correção no GitHub, incluindo
resposta antiga, falha, perfil diferente, revisão diferente e nova leitura do servidor.
Fonte de ambas as stagings antes da publicação; CI completo da candidata e implantação
pelo controlador existente. A otimização do executor 3D tem medição e qualificação separadas.
