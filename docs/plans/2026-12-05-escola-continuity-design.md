# Continuidade e autorização da Escola

> **Passagem em 05/12:** Helena pediu fechar o lote técnico atual, integrá-lo à staging local e
> parar para outra frente continuar. O desenho abaixo continua válido; o estado executado,
> os limites e os próximos cortes estão na [passagem de trabalho](2026-12-05-escola-continuity-handoff.md).

Desenho aprovado por Helena em 05/12/2026, após a análise dos três limites da E5/E6.
Implementação isolada em `D:/sz-escola-continuity-20261205`, baseada na staging local
`391dce6e04324568bd0f2608a3594b24822acf69`. A frente Escola continua trabalhando na A2 em outra
worktree; não alterar seu WIP. A base contém lotes locais ainda não enviados/aceitos: sua presença
em candidata de teste não autoriza publicação desses lotes. Sem produção ou dados de clientes.

## 1. Identidade e acesso comercial

Assumir um perfil da escola comprova custódia, não compra, vaga familiar ou licença. A origem de
admissão comercial é persistida pelo Auth: perfis sujeitos a alocação nunca herdam concessão ampla
da conta. A propriedade do perfil e a capacidade comercial são independentes. Não rejeitar o
resgate por plano cheio nem tirar vaga de outra criança.

Usar fontes e alocações existentes no Members, conferindo recurso, ação, vigência, revisão,
beneficiário e alocação. A união conserva curso avulso, bolsa e contrato escolar nos seus escopos;
curso avulso não libera ferramenta livre. Os leitores legados precisam de uma fronteira explícita
de transição; não inferir direito por ordem de criação, pela presença de matrícula escolar ativa,
pelo pagador atual ou pela mera existência de outra concessão.

Perfis legados conservam as fontes históricas até sua migração qualificada. Perfis escolares novos
e perfis admitidos por fonte usam alocação explícita. A decisão do modelo é do produtor Auth,
nunca de campo recebido do navegador. Autoridades indisponíveis respondem indisponibilidade,
sem conceder e sem alegar que a família precisa comprar. Uma opção de vaga exige autoridade
atual para gerir a fonte e acompanhar a criança; operação idempotente e concorrência na fonte.

## 2. Aprendizagem e trabalhos sem conta familiar

O sujeito é `learner_profile`, identificado pelo perfil real. A proveniência conserva a escola,
a matrícula e a revisão atribuída, com atestado atual da sessão do crachá. Não criar conta
fictícia, usar a conta da professora como dona ou tratar o id da escola como id de conta.

Expandir os contratos e os fatos para representar explicitamente a custódia institucional sem
conta criadora; o ramo adulto continua exigindo conta. Reutilizar os gravadores e critérios
canônicos: tentativas de quiz, partes, posição, projetos, objetivos, entregas e conclusão. A
família que assume o perfil reabre o mesmo projeto e os mesmos fatos, sem copiá-los ou trocar sua
proveniência. Exposição dos fatos à escola e à família conserva as autorizações e as escolhas de
compartilhamento; custódia nova não reescreve história.

O contexto escolar só abre os recursos concedidos no contrato/atividade, não os destinos livres,
outros perfis, outros alunos ou o suporte parental. Sessão e licença são revalidadas nas operações;
nenhum resultado enviado pelo projeto substitui critério conferido pelo servidor. Manter a recusa
de conclusão para critérios ainda não satisfeitos, sem o bloqueio genérico apenas por haver editor.

## 3. Mural com autoridade atual e aprovação

Substituir a contenção por fonte privada atual, autenticada entre serviços: Auth atesta a sessão,
perfil ou equipe; Institutions atesta matrícula, turma/segmento, função, estado e permissão do mural.
Claims antigas não bastam. A sessão do crachá pode agir somente pelo próprio perfil na escola atual.
Mantêm-se fora os tipos de instituição retirados da proposta (clínica/parceira).

A política cobre lista, detalhe, busca, anexos, comentários, reações, notificações, publicação e
moderação. Participantes veem somente seu segmento autorizado; docentes somente o alcance atual
atribuído, com coordenação/gestão no alcance da escola. Aprovação por professora/coordenação é
vinculada à revisão/hash do jogo. Nova versão exige nova aprovação e não herda aprovação anterior.
Links diretos respeitam a política efetiva de visibilidade, inclusive conteúdo anterior.

## Transição e aceite

Expansão antes dos consumidores e abertura só após qualificação. Gerar migrations pelos scripts
oficiais em runner GitHub; conferir o journal atual antes da geração, sem editar snapshots ou
migrations publicadas. Não transformar este trabalho em migração geral da Jornada ou remoção
adulta. Nenhum backfill por dono atual ou aproximação de datas.

Provas remotas obrigatórias: plano cheio sem herança; vaga escolhida e última vaga concorrente;
escola encerrada e assinatura familiar independente; curso avulso sem ferramenta; crachá de A
sem dados de B; criar/salvar/reabrir/responder/concluir; assumir e continuar; aprovação por versão,
atualização e retirada de vínculo; falhas de Auth/Institutions/Members; regressão dos consumidores.
Nenhum build, banco descartável, suíte ou renderização pesada local.
