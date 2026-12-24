# Carinhas por código

O Pinta e o Molda guardam a configuração no documento da criação. Para usar as expressões no jogo, adicione o personagem atualizado aos materiais do projeto. A ordem é `normal`, `feliz`, `triste`, `bravo` e `surpreso`.

## Studio Pro para web

Com um sprite que tenha carinha ou um modelo 3D, o projeto inclui o módulo gerado `public/studio-assets/carinhas.js`. Abra o projeto pelo servidor de desenvolvimento. Em JavaScript, carregue o módulo e o manifesto uma vez.

```js
const pasta = '/studio-assets/'
const { default: caras } = await import(/* @vite-ignore */ pasta + 'carinhas.js')
const { assets } = await fetch(pasta + 'manifest.json').then(r => r.json())
```

Nos projetos que já carregam `sz-assets.js`, inclusive os convertidos dos blocos, a mesma API está em `window.SZCarinhas`. Uma extensão web pode consultar essa API sem instalar o Cena Viva. Exporte o projeto inteiro para preservar o manifesto e os arquivos.

### Desenho do Pinta

```js
const item = assets.find(a => a.sprite?.faceRows)
if (item) {
  const img = new Image()
  img.src = item.url
  await img.decode()
  // ctx é o contexto 2D do seu canvas. O quadro zero é o primeiro.
  caras.desenhar(ctx, item, img, 'feliz', 10, 10, 96, 96, 0)
}
```

Em um motor com renderização própria, use `caras.quadro(item, img, 'triste', 0)` para obter `sx`, `sy`, `sw` e `sh`. No Jogo 2D, atribua `personagem.carinha = 'feliz'` ao sprite com a imagem ou animação do Pinta. O quadro de movimento continua independente da expressão. Uma folha 2D tem cinco faixas verticais de `sprite.faceRows` linhas. Preserve os metadados ao copiar uma folha. Um PNG estático avulso não contém o manifesto.

### Modelo do Molda

```js
// Use a raiz que seu carregador GLB já colocou em cena.
caras.modelo(gltf.scene, 'surpreso')
caras.modelo(gltf.scene, 'normal')
// Ao retirar o modelo, antes de descartar o restante dos materiais
caras.liberar(gltf.scene)
```

A primeira troca cria materiais independentes para as carinhas daquela instância. Crie as cópias a partir do modelo original. Aplique a expressão em cada raiz e libere os recursos de cada uma no descarte. A função usa a marcação do GLB do Molda. O consumidor deve preservar os extras de nó.

## Outras extensões

Cada extensão pode escolher como disparar a troca e como mostrar uma emoção sem rosto configurado. `quadro` devolve `null` e `desenhar` ou `modelo` devolvem `false` quando não há vínculo utilizável. O Cena Viva usa o balão nesse caso. Uma expressão desconhecida volta à normal. Em extensões próprias, use a API na mudança de estado e no desenho do quadro. A disponibilidade da API não cria blocos automaticamente em cada extensão.
