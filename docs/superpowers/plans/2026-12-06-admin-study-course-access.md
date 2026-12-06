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
- [ ] Acrescentar fato do papel no produtor/schema, conservando contratos antigos sem o campo.
- [ ] Coleção e detalhe usam a mesma regra administrativa; fonte comercial permanece nula para
  acesso interno. Não materializar matrícula, pagamento ou licença em banco.
- [ ] Testes positivos, papel revogado, outro ator/pagador, expiração, fonte indisponível e
  ausência de privilégio por claim; SQL/HTTP Auth real e leitores Members com fatos de perfil.
- [ ] Checagem de tipos e builds remotos; publicar produtor Auth antes do consumidor Members. O produtor só devolve o fato extra
  quando solicitado explicitamente: demais consumidores estritos continuam recebendo sua resposta
  anterior sem o campo, inclusive no caso de conta da equipe.
- [ ] Conferir não só200: coleção contém cursos, detalhe contém módulos/aulas e aula abre,
  nas duas contas afetadas. Regularização adicional de histórico exige preview específico.
- [ ] Integrar local/remoto preservando outras frentes; atualizar registro do aceite real.

Produção fora deste incidente. Objetivos completos continuam no plano2026-12-06-objetivos-semanticos.
