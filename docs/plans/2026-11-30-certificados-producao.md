# Certificados em produção — prioridade de 30/11/2026

A usuária priorizou a publicação do código de certificados. Depois da implantação, os dados serão ajustados **um curso por vez, em produção e staging**, conforme sua indicação. Não copiar configurações da staging nem publicar cursos automaticamente.

## Fonte e escopo

- Origem staging: b7ab9bbcfebf894cde5f20fba6b8c5a9cc9e6a60 e ea044b05450f25cd638137d27652288eb43d4128.
- Integração isolada parte da candidata CT03 7df4bdde26c57ab1e47dc51ff812861b38bdfdd7, que preserva main e campanhas.
- Carga horária de 1 a 200 horas no curso; novas emissões guardam a carga da emissão. Certificados anteriores sem carga gravada passam a apresentar a carga atual do curso.
- Empresa emissora e ministrante com formação/registro; PDF e validação seguem as edições do bloco, conforme decisão já registrada na staging.
- PDF v3 usa impressão da carga/configuração na chave do cache para refletir alterações posteriores sem servir permanentemente o PDF anterior.
- Leitores históricos permanecem compatíveis. A emissão e o PDF novos serão o caminho ativo único.

## Migração

A produção termina na migração 0176; a staging já contém 0177–0183 de outras frentes e 0184 do certificado. A promoção seletiva não pode importar esse journal ou snapshot completo.

Gerar com o script db:generate do Members **no GitHub**, sobre o schema da candidata e a linhagem 0176. Conferir que o SQL altera apenas courses.workload_hours, certificates_issued.workload_hours e os dois checks. Não editar SQL gerado manualmente.

A preparação remota 46496072067 gerou 0177_certificate_workload com SQL idêntico aos quatro ALTERs de certificados da staging. A migration customizada0176 já tinha aplicado pinta_recovery, mas não possuía snapshot; o metadado ausente foi reconstruído do0175 e do DDL0176, sem alterar SQL histórico. O snapshot177 difere somente nas duas colunas e dois checks do certificado. Tipos dos seis pacotes e contratos passaram em46495261326. [Recibo](../qa/certificados-2026-11-30/preparacao.json).

A geração seletiva cria uma divergência de numeração em relação à staging. Antes de integrar futuramente as migrações de outras frentes, reconciliar explicitamente journal, snapshots e timestamps: não reaplicar a carga horária nem permitir que migrações anteriores à marca d'água sejam silenciosamente ignoradas. Esta promoção não atualiza a branch staging nem seu banco.

A migração é aditiva: padrão 1 no curso e nulo na emissão histórica. Não preencher emissões antigas com um valor fixo, pois devem acompanhar o curso. Não apagar colunas ou dados para retornar uma aplicação.

## Qualificação e implantação

- [x] Localizar os dois commits e preservar a CT03 e as campanhas.
- [x] Integrar apenas os patches de certificados; preservar as implementações atuais nos conflitos.
- [x] Gerar e revisar migração/snapshot e aplicar o formato exato do GitHub.
- [x] Qualificar regras, formulário, PDF/cache, HTTP de emissão/importação e PostgreSQL real, incluindo linhas anteriores. Rodadas46495261326 e46496072067 aprovadas.
- [x] Aprovar tipos, CI oficial integral e configuração na fonte final exata, além da qualificação CT03.
- [x] Fazer merge protegido com prova fresca dos 19 gatilhos nativos desligados.
- [x] Publicar pelo workflow canônico: Gateway; Members/Auth e Comunidade/Kids; Admin por último. Members novo e migração precisam estar disponíveis antes de promover conteúdos com workloadHours.
- [x] Conferir fontes, saúde, retirada dos predecessores, rotas publicadas e recibos. Preservar Python ativo e Jornada.
- [x] Atualizar os dois planos canônicos e registrar o resultado efetivamente observado.

Toda instalação, teste, geração, build e renderização roda no GitHub. A estação local serve somente para edição, Git e consultas leves. A aba original do Pinta permanece preservada.

## Depois do código: um curso por vez

1. Aguardar a usuária informar o curso, a carga, assinaturas, papéis, formação e registro.
2. Ler a situação atual correspondente em produção e staging antes de preparar a alteração.
3. Ajustar somente o curso indicado nos dois ambientes pelos fluxos de autoria existentes, preservando seus demais conteúdos e progresso.
4. Conferir o PDF e a validação, incluindo um certificado já emitido quando disponível. Registrar valores anteriores/aplicados e resultado, sem expor dados pessoais no recibo público.
5. Só depois seguir ao próximo curso indicado.

LG03 e a criação/publicação de aulas continuam na fase final. Arquipélago/LG10 permanece por último.


## Primeiro curso indicado — Frustrações

Como ajudar seu filho autista a lidar com frustrações e evitar crises, slug como-ajudar-seu-filho-autista-nas-frustracoes. A usuária forneceu uma referência completa, a assinatura PNG original da Vivianne e um novo fundo PNG. Corrigiu expressamente a carga para **1hora**, em lugar das2horas mostradas na referência. Helena Oliveira assina pela empresa; Vivianne Lima C. Moura é a ministrante, com Psicóloga Infantil / Neuropsicóloga e CRP-04/19096. Nome, datas, série e QR continuam dinâmicos por emissão.

Código implantado em produção pela PR307 e três ondas canônicas concluídas. O primeiro curso já está publicado em produção com1hora e os dois arquivos enviados pela usuária, otimizados pelo upload normal do Admin sem corte. A verificação integral da publicação confirmou que somente o certificado mudou; não houve emissão, revogação nem alteração de progresso. O PDF com as URLs reais passou no GitHub46519935012 e foi conferido visualmente. Staging ainda pendente: Members/Admin ativos8ad59ead não contêm os novos campos, e a frente de Famílias e Escolas está sendo concluída por outra sessão. Preservar essa frente; não repetir as operações de produção já confirmadas. [Recibo de produção](../qa/certificados-2026-11-30/primeiro-curso-producao.json). [Pedido e hashes](../qa/certificados-2026-11-30/primeiro-curso-pedido.json).

## Segundo curso indicado — Transformando o vilão em aliado

Pedido da usuária:2horas; Júlio Felipe pela Informach; Helena Oliveira como ministrante, formação Engenheira de software. Adaptar o fundo ao padrão visual aprovado em Frustrações, mantendo título/identidade próprios, área dinâmica livre e tema de criação com tecnologia.

- [x] Localizar o curso existente, ler e preservar curso/rascunho/publicação; não criar outro curso. Produção3edc936c-5b72-4dd9-9c33-0b66e44d5a8b, Aula70947bc6e-ec79-4a8b-a390-e58764ab4cf6, certificado5281d22e-75e1-590c-a29d-6e11f9eddd34. Rascunho e publicação diferem somente em plannedVideos.
- [x] Preparar o fundo com geração remota image_gen, preservar as assinaturas oficiais existentes e enviar pelo upload normal do Admin, sem recorte. Fundo canônico: docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/certificado.png; PNG1491x1055, SHA 09c50823fa6e810ad5e4e2f253e99892e27b5076d970d7659316af5dccf52dbf. URL finaladacc917-97ca-488b-9798-52ffc538dd3f.webp. A primeira composição foi descartada da configuração ativa; a ilustração esquerda foi reduzida para liberar a legenda institucional.
- [x] Qualificar PDF real remoto com2horas, Júlio/company e Helena/instructor/Engenheira de software; conferir render visual. Branch QA exclusiva, nenhum código de produto modificado.
- [x] Atualizar somente workloadHours do curso e o bloco de certificado pelo fluxo de autoria normal, com revisão/operação, validar, publicar e conferir que os demais blocos, vídeos e presente ficaram idênticos.
- [x] Registrar aceite, PDF e configuração aplicada em produção: [recibo](../qa/certificados-2026-11-30/vilao-producao.json), [PDF remoto46533824241](https://github.com/informach/sistema-zero/actions/runs/46533824241). Somente o certificado e a carga2horas mudaram; curso e demais campos da aula preservados.
- [ ] Ajuste equivalente da staging: aguarda conclusão/implantação compatível da frente Famílias e Escolas já confirmada pela usuária. Produção concluída e disponível.

Nenhuma emissão, revogação, concessão de acesso ou progresso. A alteração é de configuração do certificado do curso existente. [Pedido e imagem](../qa/certificados-2026-11-30/vilao-pedido.json).

### Correção visual solicitada — Helena, Dedé e plataforma real

A usuária recusou as ilustrações genéricas da composição anterior. Usar as identidades oficiais de Helena e Dedé, com seus rostos, cabelo, óculos e roupas oficiais, e uma captura real do Estúdio/Chave do Farol como referência da tela à direita. Referências e hashes registrados em vilao-pedido.json; imagem editada remotamente com image_gen. A carga2horas e as assinaturas corretas permanecem. A substituição será somente baseImageUrl do bloco existente, com CAS, validação/publicação e comparação integral. Conferir o PDF no GitHub antes da publicação. Nunca apresentar arte fictícia do editor como captura de produto.

Correção concluída em produção: somente baseImageUrl alterado, publicaçãof4fda0138b5f67785c8445b75fe5d638bb37890100007b341e5a56900f03fd4e. PDF46533824241 aprovado e visualmente conferido; configuração exatamente igual à publicada. Curso,2horas, assinaturas, vídeos e presente inalterados. A tela na composição é adaptada da captura real, sem alegação de print original intacto. Recibo principal atualizado; a composição genérica anterior foi substituída.

### Carga do certificado já emitido — correção confirmada

A usuária informou o númeroSZ-2026-45XYSCZ6MYM30JY2 com1hora. Reproduzido na validação pública: o curso estava2horas, mas esse registro foi emitido às21:50:43UTC, antes da edição do curso às21:58UTC, e guardou o snapshot1. A prévia sintética2horas não comprovava esse registro real.

Corrigido somente workload_hours desse certificado de1para2 em transação com curso/ID/série/carga anterior conferidos e comparação integral das demais colunas. Mesmo número, titular, datas e estado; nenhuma emissão, revogação ou progresso. Validação pública confirmou2horas em30/11 às23:17:29UTC. A conferência agregada não encontrou outro certificado ativo desse curso com1hora; o registro legado nulo já segue2horas do curso. O cachev3 leva a carga na chave e seleciona PDF novo no próximo download. [Recibo](../qa/certificados-2026-11-30/vilao-carga-corrigida.json).

Nos próximos cursos, conferir também a carga resolvida dos certificados existentes, além do curso e da prévia. Se houver snapshot incorreto, corrigir somente o valor explicitamente autorizado, preservando os demais dados da credencial.
