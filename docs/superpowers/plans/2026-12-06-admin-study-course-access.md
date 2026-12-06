# Acesso integral do admin na autorização nova dos cursos

Prioridade urgente durante a implementação de objetivos. Regra explicitada pela Helena:
admin equivale a matrícula sem prazo, com acesso integral, inclusive no perfil de estudo
selecionado. Não reativar leitores antigos, rollback da migração ou compra/assinatura fictícia.

## Evidência

Fonte ativa304507dd7d. Helena/André e Júlio/Lipe: Jornada200 após a revisão explícita;
coleção de cursos200 vazia; detalhe `cade-todo-mundo`403 convertido pelo Kids em404.
Curso Kids existe/publicado; as contas da equipe não têm matrícula comercial ativa.
`LearningOwnIdentityService` conserva Study como perfil, corretamente. A autorização de cursos
perdeu a permissão administrativa ao passar a exigir origem comercial para todos os perfis.

## Desenho

O produtor Auth já verifica a Study atual, custódia, ator e janela. Acrescentar nesse contrato
privado `teamAccess` opcional, somente quando a autoridade de cursos pede `includeTeamAccess:true`, com conta do ator, papel atual e versão do usuário, lidos na mesma
RR. Não derivar do pagador, criador, UUID do perfil ou claim do browser. Excluir conta em remoção.
O consumidor novo usa essa prova para o acesso interno sem prazo. A identidade/perfil, progresso,
origem financeira e geração não mudam. A permissão vale só na janela curta atual do Auth.

## Passos e aceite

- [x] Reproduzir no serviço ativo; guardar diagnóstico privado sem projeto de aluno no GitHub.
- [x] Prova RED remota47656130706:10 regressões passam, novo caso administrativo falha.
- [x] Acrescentar fato do papel no produtor/schema, conservando contratos sem o campo por padrão.
- [x] Coleção e detalhe usam a mesma regra administrativa; fonte comercial permanece nula para
  acesso interno. Não materializar matrícula, pagamento ou licença em banco.
- [x] Testes positivos, papel revogado, outro ator/pagador, expiração, fonte indisponível e
  ausência de privilégio por claim; SQL/HTTP Auth real e leitores Members com fatos de perfil.
- [x] Checagem de tipos remota e primeira publicação Auth→Members, run47658183998. O produtor só devolve o fato extra
  quando solicitado explicitamente: demais consumidores estritos continuam recebendo sua resposta
  anterior sem o campo, inclusive no caso de conta da equipe.
- [x] Conferir não só200: coleção contém cursos, detalhe contém módulos/aulas e aula abre,
  nas duas contas afetadas. Regularização adicional de histórico exige preview específico.
- [x] Integrar local/remoto preservando outras frentes; atualizar registro do aceite API real.

Produção fora deste incidente. Objetivos completos continuam no plano2026-12-06-objetivos-semanticos.

## Seguimento do aceite real

A primeira publicação desobstruiu a coleção, mas não encerrou o incidente: o emissor mantém
intencionalmente o papel da equipe na Study. O detalhe tratava esse papel como pedido de prévia
regular e devolvia403 ao perfil. A primeira consulta direta usou papel comum de aluno e não
capturou essa condição; o teste novo reproduziu a falha no run47659399245.

A candidata `dbbf780bbaf02ac6b61340ae7cbad221496356c0` exige SID regular para o caminho de prévia.
Study conserva o sujeito e consulta sua permissão factual, mesmo com papel administrativo no token.
Na aula, o acesso da equipe também conserva origem comercial nula. Qualificação47659739081:
96 testes e tipos Auth/Members passaram. Segunda publicação manual somente Members:47660187073.
Auth já contém o produtor compatível e não precisa de outra implantação.
Essa publicação terminouSUCCESS; aceite API com papel real confirmou12 consultas200 em três
Study disponíveis. Aceite visual confirmado pela Helena: curso e primeira aula abrem após
recarregar a navegação que ainda guardava a resposta anterior. A árvore local integrada passou98
testes e ambos os typechecks no run47659884227; merge781c6d6e72 conserva a mesma árvore de produto.

O segundo perfil tinha ainda uma aula com três fatos tipados e sem vínculo de sujeito/aula.
A classificação oficial, precedida de prévia lida, criou o vínculo e a decisão de revisão;
hashes dos fatos antes/depois idênticos. Coleções de ambas as contas retornaram oito cursos.
Aceite final e recibos em `docs/qa/2026-12-06-admin-study-courses-staging.md`.
