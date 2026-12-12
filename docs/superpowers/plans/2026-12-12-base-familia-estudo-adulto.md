# Estudo dos adultos pela Base Família

Parte da revisão integral já autorizada. A Base inclui dois adultos e duas vagas
de dependentes. Hoje a entrega adulta lê matrículas legadas por conta, enquanto a
compra nova concede recursos à família. A identidade adulta não pode ocupar uma
vaga de filho nem receber uma matrícula sintética para contornar essa diferença.

## Desenho

O Auth fornece, por solicitação explícita na leitura privada da própria sessão,
os vínculos financeiros atuais da conta. Conta, família, versões da família e do
vínculo, começo e fim pertencem ao mesmo snapshot e à janela física original.
O fato não contém guarda, consentimento ou licença. Sem vínculo, a lista é vazia;
fonte indisponível nunca se torna lista vazia. A leitura é limitada e não faz uma
consulta por família. Convite pendente, vínculo futuro, encerrado ou família
fechada não contam. A capacidade de dois adultos continua na regra própria de
participação da família; não é derivada do número de responsáveis de um perfil.
Operações de recuperação do próprio acervo não solicitam fatos comerciais;
preservar a identidade não pode depender da disponibilidade da assinatura.
Nas ferramentas, a consulta comercial pede o inventário na mesma RPC nominal.
Nos cursos e nas aulas, uma licença individual positiva continua independente:
a fonte familiar só é consultada quando o legado não cobre o pedido. Essa leitura
reutiliza a sessão financeira embutida quando presente; caso contrário faz uma
única RPC própria, antes do SQL, e intersecta seu prazo com a janela física já
capturada. Ela nunca renova a identidade ou muda o sujeito da aula. Curso da
instituição e oficina ao vivo permanecem fora dessa união familiar. Uma concessão
de catálogo exige publicação atual; uma concessão direta continua independente.
O período comercial é projetado das fontes e vínculos efetivos, sem confundir o
fim da assinatura com os dois segundos da prova factual.
Um fim de vínculo conhecido encerra somente a licença ligada àquela família;
não encurta a prova de identidade ou corta outra fonte financeira independente.

A sessão regular e a seleção do perfil histórico reutilizam a mesma função de
fatos e a mesma estrutura da sessão. O protocolo é opt-in para preservar
consumidores estritos durante a implantação. O capturador do Core confere o eco
do pedido e sela também essas versões; não renova a janela ao ler no Members.

O Members combina o vínculo financeiro factual com concessões reais da Base,
seus recursos, ações, versões, estado e período. A consulta e a aceitação usam a
mesma regra e os mesmos locks estáveis das fontes, sem RPC dentro da transação.
Benefício comercial não concede acesso a dados de criança. A licença não muda
o sujeito físico dos fatos de aula ou das criações. As matrículas individuais
legadas continuam como fontes positivas próprias e independentes.

Recursos avulsos, extras de filhos, assentos de oficina e contratos de escola
não se transformam em Base por coincidência de pagador. A classificação da Base
e dos recursos permanece no domínio compartilhado. A lista de cursos é uma
projeção das fontes reais, com progresso do sujeito selecionado; nenhum INSERT
de matrícula ou alocação decorre de uma consulta.

## Execução e prova

- [x] Contratos opt-in de vínculo financeiro e casos negativos de correlação,
  duplicidade e prazo no Core.
- [x] Leitura Auth única e limitada, usada pela sessão própria e pelo perfil
  histórico, com SQL real: adulto principal/segundo adulto, convite pendente,
  retirada, família encerrada, sessão revogada, fim do vínculo e orçamento.
- [x] Captura e selo originais; nenhum novo RPC para a família depois dos locks.
- [ ] Cobertura nativa adulta por Base no Members, com fonte/período/ação reais;
  ferramentas, cursos, materiais e listagem usam a mesma decisão.
- [x] Provas SQL de licença real para os dois adultos, zero vagas infantis e
  zero matrículas fictícias; perda do vínculo ou licença encerra acesso novo.
- [ ] Manter recuperação do próprio histórico e continuidade paga separadas.
- [ ] Compor com seleção explícita por contexto/aba no BFF; não usar cookie global
  para trocar o sujeito de estudo das demais abas.
- [ ] Qualificar o SHA final, implantar pelo fluxo oficial e conferir staging.

Este plano não declara a implementação ou o aceite geral concluídos.
