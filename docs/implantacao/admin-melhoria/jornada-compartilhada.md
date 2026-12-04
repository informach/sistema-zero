# Jornada do Criador: autoria única e três destinos de consumo

Diretriz reafirmada pela direção em 04/12/2026. Este documento registra a regra de produto,
o desenho necessário e os bloqueios confirmados no código. A unificação não foi entregue
pelas 17 correções do Admin no commit `cf19cb6e0`.

Dependência obrigatória de corte: [continuidade dos compradores da comunidade adulta no
Família](./transicao-comunidade-adulta.md). A direção confirmou apenas cursos avulsos adultos
em produção, sem assinantes da comunidade. A fonte única precisa preservar os direitos e o
histórico dessas compras; renomear ou retirar cursos antigos não comprova a migração.

## Regra de produto

| Conteúdo | Autoria | Disponibilização |
|---|---|---|
| Jornada do Criador | Uma definição publicada, com os mesmos cursos, aulas, blocos e vídeos | Kids; Família, para o adulto que aprende; Escola, para formação dos professores |
| Curso específico para pais | Um curso próprio, fora da Jornada compartilhada | Aplicativo Família |
| Curso específico para professores | Um curso próprio, fora da Jornada compartilhada | Aplicativo Escola |
| Conteúdo específico infantil fora da Jornada | Um curso próprio | Aplicativo Kids, conforme a oferta |

Compartilhar a Jornada significa reutilizar os mesmos registros e revisões, inclusive os
mesmos IDs de curso e aula. O upload é realizado uma vez. Arquivar ou corrigir conteúdo e
publicar revisão também são operações únicas. Os aplicativos conservam suas identidades
visuais e experiências de navegação.

Cada pessoa conserva o seu progresso. O perfil infantil aprende com sua identidade de
estudante; o adulto aprende com a própria conta. O mesmo adulto mantém seu progresso da
Jornada ao usar outro aplicativo em que esteja legitimamente autorizado. Formação pedagógica
específica da Escola permanece em cursos específicos, sem fabricar outra identidade pessoal.

Destinos Kids/Família/Escola são aplicativos de consumo. Staging e produção continuam sendo
ambientes de implantação, com promoção controlada; isso não cria uma autoria por aplicativo.

## Organização da autoria no Admin

1. **Jornada do Criador** abre um único editor, independente da lente Família/Kids do painel.
   A estrutura pedagógica, cursos, aulas, materiais e revisão publicados pertencem à mesma fonte.
2. **Prévias Kids, Família e Escola** mostram apresentações da mesma revisão. Prévia editorial
   não grava progresso, XP, certificado ou direito de aluno. Escola em preparação deve estar
   identificada assim, sem sugerir aplicativo ou licença já disponíveis.
3. No cadastro, a origem fica explícita: **curso da Jornada compartilhada** ou **curso específico
   de um aplicativo**. A seleção é validada no servidor e precisa ser consistente com o currículo
   publicado e a política de distribuição. Um campo livre do navegador não concede acesso.
4. A publicação da Jornada mostra quais destinos consomem a revisão e o impacto da mudança.
   Mantém qualificação editorial, preparação da coorte, preservação de conquistas, confirmação
   e publicação atômica. Não pede três publicações ou três uploads.
5. Cursos específicos aparecem no espaço de autoria do seu destino. O Admin distingue o público
   comercial e a formação pedagógica da identidade editorial da Jornada.
6. O fluxo de cópia independente de cursos não é usado para compartilhar a Jornada. Alterações
   de ordem, capa ou vitrine não geram curso, matrícula, cobrança ou progresso duplicados.

## Fonte e responsabilidades

| Dimensão | Fonte e regra |
|---|---|
| Conteúdo | Members mantém a árvore canônica curso → módulos → aulas → blocos → referências de mídia. |
| Currículo | Uma definição versionada e publicada da Jornada referencia esses IDs; configurações de apresentação não guardam cópias editáveis do currículo. |
| Motor | Reaproveitar `CreatorJourneyCurriculumSchema`, `projectCreatorJourney` e a projeção comum já existentes no Core. |
| Distribuição | Política explícita separa conteúdo compartilhado e cursos exclusivos; catálogo, consulta direta e materiais usam a mesma regra no servidor. |
| Identidade | Auth e os contratos nativos atestam pessoa, tipo de sujeito, geração e sessão atuais. Curso ou aplicativo não escolhem o dono do progresso. |
| Licença | Usar a autorização vigente de cada recurso, preservando V1 com comparação em sombra para cursos até o corte comercial qualificado. Onde a decisão positiva já está ativa, exigir sua fonte, finalidade e vigência. Conteúdo compartilhado não cria matrícula, vaga ou uso livre de ferramenta. |
| Aprendizagem | Fatos, projetos, conclusões, conversas, avaliações, certificados e efeitos pertencem ao sujeito qualificado. Trocar pagador ou aplicativo não muda esse dono. |
| Escola | Preparar o contrato de consumo da fonte comum. A abertura depende da fonte real de autorização escolar, na fase Escola. |

Os BFFs dos aplicativos consultam a autoridade central de conteúdo do Members pelo Gateway.
Core compartilha contratos e o motor determinístico; os módulos de apresentação e player
podem ser reaproveitados. Nenhum aplicativo mantém uma cópia editável do currículo nem lê
diretamente o banco de outro serviço. Os três destinos usam as mesmas revisões de conteúdo
e recebem respostas qualificadas para o sujeito e a licença daquela execução.

O papel global **Professor** do Admin é uma permissão de autoria e revisão de conteúdo.
Ele não representa automaticamente o docente de uma escola e não concede licença para estudar.
A leitura escolar deverá comprovar a identidade própria do adulto e a autorização de formação
correspondente. Nenhuma fonte escolar é presumida enquanto não existir.

## Bloqueios confirmados na estrutura atual

| Ponto | Evidência | Ajuste necessário |
|---|---|---|
| Duas autorias planejadas | `members/src/application/creator-journey/creator-journey-seed.ts` percorre Kids/adult, deriva IDs de `audience:key` e cria sufixo `-adulto`. | Planejar uma árvore canônica, sem geração duplicada por público. |
| Dois currículos mutáveis | `kids_journey_policy` e `adult_journey_policy` guardam o corpo da definição. | Separar a fonte curricular única das regras de apresentação e projeção individual. |
| Editor alternado por público | `admin/src/components/admin/nav.ts` e as páginas de Jornada encaminham para políticas distintas. | Um editor e prévias do mesmo currículo. |
| Catálogo e elegibilidade binários | `Course.audience/learner`, `course.repository.ts`, `learner-courses.service.ts` e `core/src/journey/creator-curriculum.ts`. | Distribuição e elegibilidade explícitas, sem converter autoria compartilhada em cópia. |
| Autorização bloqueia leitura cruzada | `learning-course-authorization.ts` e `learning-lesson-authorization.ts`. | Autorizar o recurso canônico pelo sujeito e pela licença atual, conservando exclusividade dos demais cursos. |
| Identidade inferida do curso | `learning-lesson-context.ts`, `learning-course-progress.reader.ts` e leitores de seção, opiniões e certificados. | Usar o sujeito factual explícito, sem derivar namespace do público do curso. |
| Chaves físicas ainda colidem | `learning_lesson_subjects` usa `(subject_id, lesson_id)`; fatos de posição, conclusão e entregas também têm chaves sem `subject_kind`. | Suportar fisicamente namespace e geração/proveniência, em todos os fatos envolvidos. |
| Efeitos dependem da classificação antiga | Recompensas e recados ainda consultam `audience/learner`. | Qualificar efeitos e contexto de ajuda com a mesma identidade e execução autorizadas. |
| Distribuição comercial antiga | Catalog tem público Kids/adult e fulfillment legado por slug. | Referenciar o recurso canônico e sua distribuição sem conceder licença por slug ou tag. |

O caso de teste obrigatório é um adulto e um perfil com o mesmo UUID estudando **a mesma aula**.
O binding atual recusa corretamente a ambiguidade; remover essa recusa perderia integridade.
A chave física completa precisa chegar a posição, seção, quiz, entrega, evidência, conclusão,
opinião, certificado e leitores. Alterar somente o binding deixaria as outras colisões abertas.

`learner='parents'` hoje identifica curso de acompanhamento parental, com regras próprias e
fora da Jornada. Ele não representa o adulto aprendendo criação. A Jornada compartilhada
mantém sua natureza de criação e seus recursos pedagógicos em cada execução autorizada.

## Sequência segura para a implementação

1. Inventariar políticas, cursos gerados, revisões, compras, fatos e projetos existentes na
   staging atualizada. Escolher os recursos canônicos com evidência, sem alterar produção.
2. Definir e aplicar as chaves nativas completas e a conversão histórica qualificada, com
   migrations oficiais, testes de colisão e recibos idempotentes. Preservar datas e autoria.
   Histórico ambíguo fica pendente; não inferir o aluno pelo pagador, vitrine ou guarda atual.
3. Extrair a autoridade curricular única e a política de distribuição, reaproveitando os
   motores e protocolos existentes. Preparar impacto para crianças e adultos antes de publicar.
4. Atualizar conjuntamente catálogo, autorização, progresso, execução, projetos, entregas,
   ferramentas contextuais, conclusão, recompensas e certificados. Revalidar no servidor e na
   transação dos efeitos. Revogação ou expiração conserva os gates existentes.
5. Substituir a autoria duplicada no Admin pelo editor comum e cadastro de destinos. Migrar
   referências de cópias antigas somente com equivalência explicitamente comprovada. Preservar
   compras e histórico dos IDs antigos; título, slug ou vídeo igual não bastam como prova.
6. Integrar Kids e Família aos mesmos leitores. Preparar e testar o contrato do futuro Escola,
   mantendo a licença escolar indisponível até sua fonte real existir.
7. Conferir fontes e aplicativos reais, autorização por ID direto, concorrência, retirada,
   retomada e aparência por espaço. Publicar com gates e evidências do commit composto.

## Aceite da Jornada compartilhada

- Uma edição e uma publicação mantêm os mesmos IDs/revisões/mídias nos três contratos de leitura.
- Cada aplicativo lê a mesma fonte central; não há outra biblioteca de cursos da Jornada por app.
- Cursos específicos ficam fora dos outros destinos, inclusive em consulta por ID, material,
  ferramenta contextual ou exportação.
- O pai aprende sem cadastrar filho nem usar identidade infantil emprestada.
- Adulto e perfil de UUID igual avançam independentemente na mesma aula e no mesmo bloco.
- A mesma pessoa retoma seu progresso ao mudar entre aplicativos autorizados, sem recompensa dupla.
- Preview editorial e papel Professor não concedem aprendizagem ou licença escolar.
- Histórico ambíguo não é reatribuído automaticamente. Exclusão, revogação e segurança continuam
  interrompendo efeitos sem ampliar prazos ou criar fontes positivas artificiais.
- Ajuda, comunidades e publicações conservam seu contexto e público; compartilhar curso não
  mistura conversas privadas ou espaços infantis/adultos.

O trabalho de unificação deve ser coordenado com a frente Família. Este documento é a fonte da
diretriz e dos aceites; não é evidência de migração, implantação ou consumo escolar concluídos.
