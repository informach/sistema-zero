# Próximo passo: a aula precisa pertencer ao curso anotado

O endpoint novo aceitava qualquer UUID em `lessonId`, incluindo aula de outro
curso, inexistente ou ainda não publicada. A aplicação agora consulta somente
os metadados da aula e recusa essas três situações antes da persistência.
O escritor reconfere a mesma coordenada na transação, com trava compartilhada
e orçamento original, para que a publicação não mude entre a checagem e a escrita.
A remoção da anotação e a nota geral sem aula continuam permitidas.

O caso novo falhou antes e passou depois. Os testes usam o capturador Core e
`LearningOwnIdentityService` reais sobre fatos Auth sintéticos declarados;
foram removidos os casts `as never` e `as unknown` que ocultavam um contexto
inválido na fixture anterior.4casos/14asserts passaram, com limite de persistência
em memória explícito. O repositório também deixou de forçar casts sobre o DTO
que o Drizzle já infere.

A prova PostgreSQL acrescentada em `learning-saved-courses.test.ts` cobre
gravação válida, outros curso/aula, despublicação, anotação anterior preservada
após recusa, outra conta, nota sem aula e remoção. Está incluída na QA remota;
não foi executada localmente nem deve ser declarada aprovada antes do resultado.

A primeira QA382/49054254709 encontrou na fixture SQL os timestamps obrigatórios
de módulo/aula ausentes. Eles foram preenchidos pelo relógio declarado da fixture,
sem mudar defaults ou constraints de produção. A nova execução SQL ainda deve passar.
