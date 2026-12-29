# Conferência do acesso pelo aluno em staging

12 de dezembro de 2026. A conferência anterior no Admin comprovava cadastro e publicação, mas não comprovava o acesso no Kids. O relato da titular revelou essa lacuna.

## Atividades

O link de matemática enviado pela titular aponta para uma atividade publicada, na revisão atual e com variante doméstica interativa. A auditoria real registrou a recusa `ACTIVITY_ACCESS_DENIED`, motivo `not_covered`. O perfil não tinha concessão de catálogo.

O perfil pertence à própria conta superadmin ativa que opera o Admin. As aulas já têm uma regra de acesso da equipe; as bibliotecas exigem direitos positivos. Pela API oficial, foram concedidos direitos de homologação do catálogo digital familiar aos dois perfis ativos dessa conta, até 11/12/2027. A concessão cobre cursos e bibliotecas familiares durante a vigência, incluindo matemática e educação financeira. A identidade real da titular fica registrada. Não houve compra, assinatura ou identidade inventada.

Essa configuração resolve o acesso desses perfis administrativos de teste. Não implementa uma política automática e permanente para qualquer conta com papel administrativo. Contas comuns continuam sujeitas às suas licenças e aos controles dos responsáveis.

## Cursos

O catálogo financeiro da Faísca tinha seis aulas cadastradas; o de matemática tinha doze. Nenhuma aparecia no Kids porque as aulas não estavam publicadas. Publicar apenas o catálogo deixou o aluno diante de uma lista vazia.

As 127 aulas dos nove cursos financeiros e as doze de matemática da Faísca foram publicadas como avisos de preparação, usando o mecanismo existente `coming_soon`. Não há gravações disponíveis. O player informa que a aula está em preparação e impede sua conclusão. Os avisos não contam como aulas assistidas nem substituem os vídeos.

O operador usa as APIs oficiais, guarda uma cópia privada de recuperação antes de alterar o rascunho e restaura o documento integral depois de publicar o aviso. A releitura de todas as 139 aulas confirmou os planos de vídeo, roteiros, blocos, materiais e critérios originais preservados. O vídeo planejado não foi trocado definitivamente por um aviso no rascunho de produção.

A trava de sequência desses dez cursos foi desativada em staging para permitir a revisão de todas as aulas pendentes. Quando as gravações forem publicadas, reavaliar a sequência de cada curso antes de lançá-lo para os alunos.

## Conferência real no Kids

A titular entrou no Admin. Sua sessão real autorizou, pelo fluxo oficial do Auth, um aparelho temporário de teste para o próprio perfil Faísca. O código foi resgatado pelas rotas normais do Kids; não houve fabricação de token, identidade ou sessão.

- O link exato de matemática abriu a ficha e mostrou “Continuar de onde parei”. A tentativa existente também foi aberta para leitura no player, sem enviar respostas ou alterar seu estado.
- Uma atividade de cada uma das quatro bibliotecas financeiras da Faísca abriu sem recusa: básico, intermediário, avançado e desafio. Uma tentativa financeira existente também abriu no player. Não se afirma execução completa de todas as atividades do acervo.
- O curso financeiro mostrou seis links de aula; o de matemática mostrou doze. A última aula de cada um abriu com o aviso de preparação, sem bloqueio de sequência ou erro de JavaScript.
- As páginas dos dois cursos foram conferidas em 1366 e 390 pixels. Não houve rolagem horizontal na largura móvel.
- Nenhuma resposta ou conclusão de aprendizagem foi enviada. Ao abrir os dois players, o navegador não fez requisições de alteração às rotas de bibliotecas. As leituras autenticadas podem gerar os registros normais de acesso da plataforma.

A evidência pública está no [recibo de staging](RECIBO-STAGING.json), nos campos `kidsLearnerReadback` e `pendingLessonsReadback`. Capturas, dados pessoais e cópias integrais permanecem fora do Git, na pasta privada `.cache/olitef`. O aparelho temporário de teste foi desconectado pelo fluxo oficial ao final da conferência; a sessão original da titular foi preservada.

## Reexecução e produção

O operador [aulas-em-preparacao.ts](../_producao/aulas-em-preparacao.ts) aceita `read`, `publish` e `verify`, seguidos do UUID e do slug do curso. Exige o recibo local da identidade real autorizada e só executa no serviço Members do ambiente Railway staging. Use `verify` para conferir a fonte contra a cópia anterior. Não apague essa cópia nem a substitua por uma leitura posterior à publicação.

A publicação dos vídeos reais, a escolha de quem apresenta as aulas e a escuta editorial continuam pendentes. A ausência de gravação não foi resolvida com mídia fictícia. O fluxo completo de estudo em vídeo ainda não está pronto.

## Verificação remota desta correção

Fonte `7ee34b7b5b27a3e2fe959722e2882597a8c59673`: [CI focado aprovado](https://github.com/informach/sistema-zero/actions/runs/49052533066) e [publicação de homologação aprovada](https://github.com/informach/sistema-zero/actions/runs/49052532272). Foram 60 testes aprovados, zero falha, e tipos do Members conferidos. A regressão inclui a recusa de conclusão de aulas com aviso de preparação. O resultado não representa aprovação do CI global de uma integração futura nem vídeos produzidos.
