# Moedas no caminho — farol com estilos livres (05/12/2026)

Estado: correção em qualificação; publicação ainda pendente.

## Causa e escopo

Na Aula 1, parte “Os avisos do baú”, o objetivo `farol` comparava um sufixo de imagem exclusivo do
farol listrado aceso. Projetos com o farol de madeira, pedra ou colorido corretamente aceso eram
reprovados. A investigação de produção encontrou oito objetivos aprovados e somente esse
reprovado. Os dados do aluno e seu projeto ficam fora do repositório e das provas no GitHub.

A regra nova conserva id, rótulo, navegação até a chave e até o farol, tempo e os demais objetivos.
Confere a imagem acesa de qualquer um dos quatro estilos oficiais. Faróis apagados, imagens
estranhas e ausência de imagem continuam reprovando. O código lê o nome da imagem no motor (`farol.imageName`), confere a chave e exige
uma imagem presente. Usa a regra `behavior` que já existe no executor publicado. Não é necessário implantar editor, serviço, runtime ou migration.

## Qualificação e preservação

- Fonte: `qa/moedas-criterios.ts`; manifesto da Aula 1 atualizado somente no objetivo `farol`.
- Prova vermelha com o critério antigo e o caso madeira acesa, seguida das provas corrigidas.
- Testes do predicado com as oito imagens oficiais (quatro acesas/quatro apagadas) e imagens
  inválidas; conferência da igualdade entre gerador e manifesto.
- Chromium/motor oficial no GitHub: quatro estilos, funcionando, sem acender e sem pegar a chave.
  Os outros objetivos da montagem continuam conferidos pelo mesmo executor.
- Publicação pelo Admin interno com CAS do rascunho e validação oficial. Recusar mudanças não
  publicadas de outra frente e conferir o estado exato antes de escrever. Guardar backup privado
  dos documentos de cada destino antes de editar.
- Alterar somente a regra desse objetivo nos destinos correspondentes, conservando ids de
  cursos/aulas/partes/blocos, vídeos, capas, legendas, materiais/PDF, projetos e os demais critérios.
- Conferir o documento efetivamente publicado e executar o ensaio oficial com o projeto que
  demonstrou a falha, sem escrever progresso, concluir aula ou premiar em nome da criança.
- Recuperação: documentos anteriores e revisões em backup privado. Se for preciso reverter,
  restaurar somente a regra por CAS; não sobrescrever trabalho posterior de autoria ou do aluno.
- Nenhum processo pesado local: testes, navegador e execução ficam no GitHub ou serviço remoto.

## Evidências

Registrar o SHA, workflow, versões publicadas e o ensaio após a publicação antes de encerrar.
