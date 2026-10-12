import { describe, expect, it } from "vitest";
import { AODA_ASSET_PATHS, aodaAsset, assetUrl } from "../client/src/lib/assets";

describe("ativos AODA locais sem domínio configurado", () => {
  it("mantém caminhos locais relativos ao servidor atual", () => {
    expect(assetUrl("/manus-storage/exemplo.jpg")).toBe("/manus-storage/exemplo.jpg");
    expect(aodaAsset("heroStillLife")).toMatch(/^\/assets\//);
    expect(AODA_ASSET_PATHS.favicon).toBe("/aoda-favicon.png");
  });
});
