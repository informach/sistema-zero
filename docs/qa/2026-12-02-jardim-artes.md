# Jardim Secreto — revisão e publicação das artes

Pedido: publicar em produção o regador e as flores refeitos no ediSVG, incluindo
experiência, projetos inicial/final, exemplos, PDF e animação do módulo.

## Fonte e limites

- Autoria local: `02ee35c68c6f801563f314aa2ccf225a5944ea3e` e `232d43551be5da07cc417fb88a1bdff2fa7ab492`.
- Base produtiva preservada: `d022acfa0ce4a9a12477b763afe7045b36cafea4`.
- Os arquivos incorporados da Aula 1 usam as mesmas três artes novas. Os exemplos
  2D recebem identidades na revisão 1; as identidades anteriores são imutáveis.
- A Aula 2, os projetos e os modelos 3D são preservados.
- Os quizzes antigos `jardim-height`, `jardim-memory` e `jardim-view` não aparecem
  nos manifestos atuais. Foram retirados da autoria na limpeza anterior. A cópia
  local `jardim-quiz.generated.ts` não justifica reabrir essas cenas em produção.
- O manifesto global de animações recebe somente o artefato Jardim; os outros
  cursos conservam seus registros produtivos. A receita e a fonte editável do
  módulo acompanham a exportação, com hashes de integridade.
- O conteúdo-fonte do caderno acompanha o PDF: o arquivo local já refletia a
  missão vigente, e a cópia em main ainda tinha instruções e quiz anteriores.
- Vídeos finais existentes são conservados. A regravação da Aula 1 com as artes
  novas é uma entrega editorial posterior, já registrada na autoria.

## Conferências e operação

A revisão encontrou uma regressão real no objetivo de florescer: o trecho final
dos SVGs codificados passou a ser compartilhado pelas duas flores. O projeto
correto foi reprovado no navegador remoto; uma regressão mínima confirmou
13 testes aprovados e 1 falha antes da correção. O critério agora lê
`flor.imageName`, identidade semântica já fornecida pelo motor produtivo, e os
oito critérios incorporados ao manifesto foram atualizados. Não foi ampliado
nenhum limite do executor. Projetos guardados com as artes anteriores conservam
os mesmos nomes de imagem e recebem uma prova de continuidade separada.

Em 02/12, a leitura remota inicial confirmou o PDF novo no Kids de staging e o
PDF anterior no Kids de produção. Os dois ambientes têm duas aulas publicadas,
dez vídeos finais e 41 blocos. Foram guardadas cópias dos documentos, rascunhos,
IDs de vídeo e metadados dos quatro contextos antes de qualquer atualização.

As prévias duráveis de cópia ao adulto de staging e promoção ao Kids de produção
mantêm um módulo e duas aulas, sem arquivar aulas ou módulos.

A qualificação dirigida executa testes dos projetos e da missão, prova de
integridade da animação, jogo 2D real, controle negativo sem memória, regressão
3D e renderização do PDF exato. Testes e navegadores rodam no GitHub. Localmente
somente inspeção, Git, edição e chamadas operacionais remotas.

## Publicação e aceite dos dados

Os quatro contextos foram conferidos em 02/12/2026 às 20:10 UTC: Kids e adulto
de staging e de produção. A atualização está publicada nos quatro.

| Operação | Trabalho durável | Resultado |
| --- | --- | --- |
| Atualizar adulto de staging | `88c99f71-6377-43b4-b6ed-2e81c23b4b1d` | 41/41, concluído |
| Promover Kids para produção | `1ff694a4-4e55-4809-b515-e05e5311c811` | 67/67, concluído |
| Atualizar adulto de produção | `b29a5222-05a1-4566-aba7-3b96705abbc8` | 41/41, concluído |

- [Qualificação completa](https://github.com/informach/sistema-zero/actions/runs/46957455433): 14 testes, jogo novo 2D, negativo sem memória, regressão 3D, projeto antigo e PDF aprovados. Fonte funcional: `1689121e5fafc0055cfec56243d6b019ea12b04b`.
- [Reprodução anterior à correção](https://github.com/informach/sistema-zero/actions/runs/46956032388): 13 testes aprovados e a regressão da flor reprovada, como esperado.
- Fontes integradas em staging pelo merge `8281b910f0bc794274eb611c2993f3613097bb9f`, preservando a frente remota até `ecc6a5d1b4089e956c6bf771d4ded10516108112`. A cópia local recebeu a mesma correção.
- Cada aula 2D publicada tem seis cópias de cada arte nova e oito critérios semânticos. Os IDs dos cursos, módulos e aulas são os mesmos de antes; nenhum foi arquivado.
- O PDF de 26 páginas tem 1.905.441 bytes e SHA-256 `22bd0dd7c22a1cdd1595c02e0fca63e99b7300d2a88a38e3575eef7dcb3dfd19`, conferido lendo os objetos privados dos quatro contextos. A animação também corresponde à exportação atual.
- Os programas dos projetos e os modelos 3D mantêm os mesmos hashes. São dez vídeos finais por curso, com as mesmas durações. O operador criou/reutilizou as cópias de mídia próprias de produção; o adulto usa as do Kids produtivo.
- A base do Zappy está em dia nos quatro contextos: sem vídeo sem transcrição, sem fontes com erro e com o caderno reconhecido.
- Os comandos operacionais existentes da staging acompanham os arquivos para permitir repetir e conferir a entrega, incluindo os passos `caderno` e `republicar`, sem recolocar vídeos provisórios. Não há mudança no código das aplicações, em infraestrutura ou em outros cursos.

Os recibos de cada ambiente estão na pasta do curso. O [PR320](https://github.com/informach/sistema-zero/pull/320) integra as fontes à main pelo fluxo protegido de CI completo; a publicação dos dados usa o operador existente e não requer redeploy das aplicações.

Limite do aceite visual: o PDF e os jogos foram observados nas renderizações do GitHub. A conexão às abas locais estava indisponível e elas foram preservadas; não se alega navegação manual no Kids produtivo nesta rodada. O aceite dos dados publicados usou a API real, os arquivos do R2 e os documentos publicados de cada público.

Pendência editorial fora desta mudança: regravação dos vídeos da Aula 1 com as artes novas. Os vídeos finais atuais continuam disponíveis.
