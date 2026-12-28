/** A mesma composição ilustra a edição móvel e o formulário A4. */
import { capaCss, cenaDaCapa } from './capa'

const imagens = await Bun.stdin.json()
process.stdout.write(
  JSON.stringify({
    imagem: cenaDaCapa(imagens).replace('<svg ', '<svg class="cena-familia" '),
    estilo: capaCss,
  }),
)
