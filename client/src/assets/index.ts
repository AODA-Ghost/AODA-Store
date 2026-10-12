/**
 * Caminho lógico para o arquivo visual AODA.
 *
 * Os ficheiros binários estão incluídos em `client/public/assets/` e são servidos
 * localmente pela aplicação. Use `aodaAsset("nome")` ou `assetUrl("/assets/ficheiro.jpg")`
 * para obter a URL de cada imagem.
 */
export {
  AODA_ASSET_PATHS,
  AODA_BRAND_ARCHIVE_SEQUENCE,
  AODA_COLLECTION_SEQUENCE,
  aodaAsset,
  aodaBrandArchiveAsset,
  aodaCollectionAsset,
  assetUrl,
} from "@/lib/assets";
export type { AodaAssetName } from "@/lib/assets";
