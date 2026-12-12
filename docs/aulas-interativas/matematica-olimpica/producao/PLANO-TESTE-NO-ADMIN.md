# Teste das atividades cadastradas no Admin

Objetivo autorizado: cadastrar toda a preparação em staging e permitir que a equipe a teste pela plataforma. O cadastro já usa as APIs de autoria e a matriz, mas a prévia editorial existente é uma validação de publicação, sem controles para jogar.

## Desenho e decisão

Reutilizar os campos interativos do player em uma página autenticada de teste é a menor mudança que permite experimentar o conteúdo salvo. Publicar atividades para contas de aluno exigiria aprovação editorial e alteraria o catálogo; manter uma prévia apenas em arquivos locais não atende ao teste em staging. O teste da equipe não escreve tentativa, progresso, recompensa ou aprovação.

O servidor lê o rascunho pelas APIs existentes, que conferem sessão e papel. O GET projeta somente o conteúdo do aluno. O POST recebe versão, variante, etapa e estado limitados; lê novamente o rascunho e usa a definição salva para avaliar. Não recebe gabarito do cliente. Versão alterada ou etapa de outra variante é recusada. O avaliador privado fica no servidor.

A interface mantém os tokens do Admin e oferece escolher variante/etapa, ouvir instruções, manipular os mesmos controles do player, conferir e reiniciar. O teste é explicitamente da equipe; a conferência de uma etapa isolada não simula conclusão de uma prova nem altera a política reservada do aluno. Um índice por biblioteca oferece links diretos a todas as atividades, com paginação. Esses links ficam também nos itens da trilha e no editor do rascunho.

## Plano de execução

- [x] Implementar os handlers de leitura/conferência com dependência de leitura autorizada; testar recusa de sessão, versão antiga, estado fora do contrato, gabarito enviado pelo cliente e projeção sem solução.
- [x] Montar páginas de biblioteca e atividade com os componentes reais de campos interativos, representação e voz; manter estado somente no teste, tratar erros e mudanças de etapa.
- [x] Acrescentar links na trilha e no rascunho para abrir o conteúdo correto, sem depender de buscar entre milhares de atividades.
- [x] Conferir TypeScript, testes focais e ausência de avaliador privado no bundle; integrar em staging preservando as outras frentes.
- [x] Implantar o Admin manualmente, conforme autorização expressa do usuário, e executar as interações de peças, resposta objetiva, laboratório e simulado no ambiente real. Registrar limites e recibos.
