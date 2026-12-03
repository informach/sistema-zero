# Jogos no relatório semanal por finalidade própria

**Objetivo:** fornecer ao relatório semanal os jogos publicados de cada filho atualmente autorizado, sem sessão parental artificial, inferência financeira ou adoção de histórico sem classificação.

**Desenho aprovado:** Core tem dois subpaths próprios; Auth oferece uma façade exata de `ParentReportDeliveryRepository.authorize`, com a mesma elegibilidade/coorte completa e resposta mínima; Hub requalifica essa fonte e lê o batch numa única transação somente leitura RR. A projeção showcase existente será extraída e compartilhada. Não há DDL, licença ou envio nesta unidade.

## Restrições

- Coorte completa de até100 perfis, com identidade infantil, criador histórico, geração UTC6, versão e basis; guardião com geração UTC6.
- Janela original de até2s desde antes do RPC, monotônica e não renovada; timeout SQL restante e verificação após a transação.
- Auth admite somente `hub-parent-report` na rota nova. As rotas existentes continuam restritas a Members.
- Members→Hub usa `parentReportHmacSecret` dedicado, consumer `members`, método/caminho/corpo assinados; sem headers humanos; no-store antes do parse.
- Adulto com UUID igual é outro namespace; o encerramento do criador A não encerra P. B atual é requalificado; C não é inferido como guardião.
- Espaços institucionais excluídos; legado ambíguo continua `classification_pending`; paginação e `hasMore` explícitos, sem corte global de inventário.
- Nenhum env/DI compartilhado nesta unidade. Root integra consumo Members, builder, aceite, fonte/configuração e probe real.

## Arquivos e etapas

- [x] Core: `parent-report-delivery/games.ts`, `hub-subject-report/weekly-parent.ts`, testes e dois exports parciais.
- [x] Auth: façade mínima em `application/internal/parent-report-games.service.ts` e rota própria `interfaces/http/routes/parent-report-games.routes.ts`; testes de fonte/HTTP. A façade recebe a porta existente, não duplica `eligible()` nem SQL.
- [x] Hub: porta, authority HTTP, serviço, reader batch, rota e factory opcionais próprios.
- [x] Extração literal de `subject-report.reader.ts` para `subject-showcase-projection.ts`; budget antes de cada consulta de `projectGeneralSubjects`.
- [x] Provar RED significativo antes do fix; unit/HTTP dirigidos, depois bancoGUID15480 em janela serial combinada.
- [x] Provas: tuplas divergentes, coorte incompleta, B/A/C, UUID igual, geração nova, indisponibilidade versus recusa, legado pendente, instituição, cursor UTC6, expiração durante SQL e após retorno, regressão da projeção interativa.
- [x] Congelar manifesto/repasse para revisão Root; sem commit/push, build ou typecheck local.

## Limites de aceite

As provas de porta isolada não qualificam Auth real. O produtor de banco existente é reutilizado, mas a integração operacional e a reconstrução final do e-mail permanecem com Root. Um batch expirado falha sem retornar coleção vazia; uma página válida pode ser parcial e deve dizer isso.

## Evidência final

Core5/17; Auth unit/HTTP7/34; Hub unit/HTTP11/55; Auth SQL/HTTP11/50; Hub SQL12/33 (6batch+6regressões). RED SQL0/1 reproduziu perda do jogo anterior por truncamento de microssegundos; os únicos dois parâmetros de período passaram a ISO `::timestamptz`. O contrato compara instantes até microssegundos sem `Date` truncar o recorte. Teste RR real mostra os dois filhos na mesma fotografia anterior à publicação concorrente. Biome21 arquivos limpo. Root informou probe TCP integrado1/9 com ACK perdido e Message/outbox únicos, sem SMTP; essa prova é externa à execução desta unidade.
