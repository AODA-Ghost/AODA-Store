# Arquivo visual AODA

Esta pasta constitui o **caminho de ativos dentro do código**. O ficheiro `index.ts` exporta a marca, os nomes de imagem, a sequência ordenada das 21 fotografias entregues para a coleção e os cinco elementos de identidade AODA. Os binários não são colocados no repositório; cada entrada aponta para a cópia persistente da biblioteca externa, o que preserva a publicação e a cópia de segurança dos originais.

```ts
import { aodaAsset, aodaBrandArchiveAsset, aodaCollectionAsset } from "@/assets";

const logotipo = aodaAsset("wordmark");
const terceiraImagemDaColecao = aodaCollectionAsset(3);
const simboloDaMarca = aodaBrandArchiveAsset(2);
```

Para uma nova imagem enviada pelo Estúdio, use `assetUrl(urlDaImagem)`. A sequência completa encontra-se em `AODA_COLLECTION_SEQUENCE`; os elementos de marca estão em `AODA_BRAND_ARCHIVE_SEQUENCE`.
