/** Resolve ativos AODA sempre pelo servidor atual, sem domínio configurado manualmente. */
const stored = (filename: string) => `/assets/${filename}`;

export function assetUrl(path: string) {
  return path;
}

/**
 * Fonte única para cada ficheiro visual usado no frontend.
 * Os nomes semânticos evitam URLs de imagens dispersas pelos componentes.
 */
export const AODA_ASSET_PATHS = {
  favicon: "/aoda-favicon.png",
  wordmark: stored("aoda-wordmark-dark_574df274.png"),
  wordmarkArchive: stored("aoda-wordmark-dark_7b0cee05.png"),
  wordmarkSource: stored("aoda-wordmark-source_d1b65072.jpg"),
  arcSymbol: stored("aoda-arc-symbol_446cfe69.png"),
  mascotSource: stored("aoda-mascot-source_75a3fb49.jpg"),
  modelLogin: stored("aoda-model-login_0a6b8b70.jpg"),
  characterLogin: stored("aoda-character-login_0af49e73.jpg"),
  heroStillLife: stored("aoda-hero-still-life_135e8f23.jpg"),
  heroNature: stored("hero_nature_73790e3c.jpg"),
  heroNatureCatalog: stored("hero_nature_73790e3c.jpg"),
  heroUrban: stored("hero_urban_dcc731f6.jpg"),
  heroUrbanArchive: stored("hero_urban_927f8d8b.jpg"),
  capeEditorial: stored("aoda-cape-editorial_d68e7b41.jpg"),
  objectsEditorial: stored("objects-aoda-dark.jpg"),
  objectsDark: stored("objects-aoda-dark.jpg"),
  objectsLight: stored("objects-aoda-light.jpg"),
  sacolasProduct1: stored("sacolas-product-4-1.jpg"),
  sacolasProduct2: stored("sacolas-product-4-2.jpg"),
  sacolasProduct3: stored("Sacolas-product-4-3.jpg"),
  product6Editorial: stored("casacos-product-6.jpg"),
  product9Editorial: stored("casacos-product-9.jpg"),
  tshirtTealFront: stored("tshirt-teal-front_4011e20e.jpg"),
  tshirtDuo: stored("tshirt-duo_89ed3832.jpg"),
  tshirtBacks: stored("tshirt-backs_40d2e509.jpg"),
  poloDuo: stored("polo-duo_37e9f514.jpg"),
  product1: stored("product-1_90833847.jpg"),
  product1Archive: stored("product-1_90833847.jpg"),
  product2: stored("product-2_140cd037.jpg"),
  product2Archive: stored("product-2_140cd037.jpg"),
  product3: stored("product-3_c00b123e.jpg"),
  product3Archive: stored("product-3_c00b123e.jpg"),
  casacosProduct2: stored("casacos-product-2.jpg"),
  product4: stored("casacos-product-4.jpg"),
  product4Archive: stored("casacos-product-4.jpg"),
  product5: stored("product-5_c64d0269.jpg"),
  product5Archive: stored("product-5_c64d0269.jpg"),
  product6: stored("product-6_61c7dae2.jpg"),
  product6Archive: stored("casacos-product-6.jpg"),
  product7Archive: stored("product-7_aeb3f506.jpg"),
  product8: stored("product-8_43c8af02.jpg"),
  product8Archive: stored("product-8_43c8af02.jpg"),
  product9: stored("product-9_a11e7db6.jpg"),
  product9Archive: stored("casacos-product-9.jpg"),
  product10: stored("product-10_47d61e8f.jpg"),
  product10Archive: stored("product-10_47d61e8f.jpg"),
  product11: stored("product-11_0414af0b.jpg"),
  product11Archive: stored("product-11_0414af0b.jpg"),
  product12: stored("product-12_bfe740e2.jpg"),
  product12Archive: stored("product-12_bfe740e2.jpg"),
  photo2: stored("photo_2_2026-06-22_22-55-12_869c7917.jpg"),
  photo2Archive: stored("photo_2_2026-06-22_22-55-12_869c7917.jpg"),
  photo3: stored("photo_3_2026-06-22_22-55-12_5dc5cbf0.jpg"),
  photo3Archive: stored("photo_3_2026-06-22_22-55-12_5dc5cbf0.jpg"),
  photo4: stored("photo_4_2026-06-22_22-55-12_141f2de4.jpg"),
  photo4Archive: stored("photo_4_2026-06-22_22-55-12_141f2de4.jpg"),
  photo6: stored("photo_6_2026-06-22_22-55-12_7872ff57.jpg"),
  photo6Archive: stored("photo_6_2026-06-22_22-55-12_7872ff57.jpg"),
  photo7: stored("photo_7_2026-06-22_22-55-12_6b964ae5.jpg"),
  photo7Archive: stored("photo_7_2026-06-22_22-55-12_6b964ae5.jpg"),
  photo8: stored("photo_8_2026-06-22_22-55-12_9b6ac5a2.jpg"),
  photo8Archive: stored("photo_8_2026-06-22_22-55-12_9b6ac5a2.jpg"),
  contactSheet: stored("contact-sheet_3c9844cd.jpg"),
} as const;

export type AodaAssetName = keyof typeof AODA_ASSET_PATHS;

/** Devolve a URL resolvida para um ativo AODA nomeado. */
export function aodaAsset(name: AodaAssetName) {
  return assetUrl(AODA_ASSET_PATHS[name]);
}

/** Elementos de identidade AODA, guardados separadamente da sequência fotográfica da coleção. */
export const AODA_BRAND_ARCHIVE_SEQUENCE = [
  { order: 1, name: "Favicon", path: AODA_ASSET_PATHS.favicon },
  { order: 2, name: "Símbolo de arcos", path: AODA_ASSET_PATHS.arcSymbol },
  { order: 3, name: "Wordmark AODA", path: AODA_ASSET_PATHS.wordmark },
  { order: 4, name: "Fonte do wordmark", path: AODA_ASSET_PATHS.wordmarkSource },
  { order: 5, name: "Fonte da personagem", path: AODA_ASSET_PATHS.mascotSource },
] as const;

/** Resolve um ativo da sequência de identidade por ordem. */
export function aodaBrandArchiveAsset(order: number) {
  const asset = AODA_BRAND_ARCHIVE_SEQUENCE.find((item) => item.order === order);
  return asset ? assetUrl(asset.path) : undefined;
}

/** Fotografias AODA ordenadas como foram arquivadas no projeto. */
export const AODA_COLLECTION_SEQUENCE = [
  { order: 1, name: "Folha de contacto", path: AODA_ASSET_PATHS.contactSheet },
  { order: 2, name: "Hero natureza", path: AODA_ASSET_PATHS.heroNature },
  { order: 3, name: "Hero urbano", path: AODA_ASSET_PATHS.heroUrbanArchive },
  { order: 4, name: "Foto 2", path: AODA_ASSET_PATHS.photo2Archive },
  { order: 5, name: "Foto 3", path: AODA_ASSET_PATHS.photo3Archive },
  { order: 6, name: "Foto 4", path: AODA_ASSET_PATHS.photo4Archive },
  { order: 7, name: "Foto 6", path: AODA_ASSET_PATHS.photo6Archive },
  { order: 8, name: "Foto 7", path: AODA_ASSET_PATHS.photo7Archive },
  { order: 9, name: "Foto 8", path: AODA_ASSET_PATHS.photo8Archive },
  { order: 10, name: "Produto 1", path: AODA_ASSET_PATHS.product1Archive },
  { order: 11, name: "Produto 2", path: AODA_ASSET_PATHS.product2Archive },
  { order: 12, name: "Produto 3", path: AODA_ASSET_PATHS.product3Archive },
  { order: 13, name: "Produto 4", path: AODA_ASSET_PATHS.product4Archive },
  { order: 14, name: "Produto 5", path: AODA_ASSET_PATHS.product5Archive },
  { order: 15, name: "Produto 6", path: AODA_ASSET_PATHS.product6Archive },
  { order: 16, name: "Produto 7", path: AODA_ASSET_PATHS.product7Archive },
  { order: 17, name: "Produto 8", path: AODA_ASSET_PATHS.product8Archive },
  { order: 18, name: "Produto 9", path: AODA_ASSET_PATHS.product9Archive },
  { order: 19, name: "Produto 10", path: AODA_ASSET_PATHS.product10Archive },
  { order: 20, name: "Produto 11", path: AODA_ASSET_PATHS.product11Archive },
  { order: 21, name: "Produto 12", path: AODA_ASSET_PATHS.product12Archive },
] as const;

/** Resolve uma fotografia da sequência de arquivo para uso em componentes. */
export function aodaCollectionAsset(order: number) {
  const asset = AODA_COLLECTION_SEQUENCE.find((item) => item.order === order);
  return asset ? assetUrl(asset.path) : undefined;
}
