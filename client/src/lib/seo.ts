import { useEffect } from "react";

export type ProductSchemaInput = {
  name: string;
  description: string;
  image: string;
  category: string;
  price: number;
  url: string;
  sku?: string;
  stock?: number;
};

export type PageMetaInput = {
  title: string;
  description: string;
  canonical: string;
  image?: string;
  type?: string;
};

export function getPageMeta({ title, description, canonical, image, type = "website" }: PageMetaInput) {
  return {
    title: title.includes("AODA") ? title : `${title} | AODA`,
    description,
    canonical,
    image: image ?? "https://www.aoda-store.com/og-image.jpg",
    type,
  };
}

export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "AODA",
    url: "https://www.aoda-store.com",
    logo: "https://www.aoda-store.com/aoda-favicon.png",
    sameAs: [
      "https://www.instagram.com/aoda.g/",
      "https://web.facebook.com/profile.php?id=61571257089588",
    ],
    email: "aoda.g@outlook.pt",
    telephone: "+244956308694",
    contactPoint: [{
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "aoda.g@outlook.pt",
      telephone: "+244956308694",
      areaServed: "AO",
      availableLanguage: ["pt", "en"],
    }],
    description: "AODA é uma casa de moda, objetos e identidade contemporânea em Luanda.",
  };
}

export function buildProductSchema({
  name,
  description,
  image,
  category,
  price,
  url,
  sku,
  stock,
}: ProductSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    image,
    sku: sku ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    category: {
      "@type": "Thing",
      name: category,
    },
    brand: {
      "@type": "Brand",
      name: "AODA",
    },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "AOA",
      price: Number(price).toString(),
      availability: stock && stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
}

export function setPageMeta(meta: PageMetaInput, schema?: Record<string, unknown> | Record<string, unknown>[]) {
  if (typeof document === "undefined") return;

  const head = document.head;
  const resolvedImage = meta.image ?? "https://www.aoda-store.com/og-image.jpg";
  const resolvedType = meta.type ?? "website";

  const ensureMeta = (selector: string, attributeName: string, attributeValue: string) => {
    let element = head.querySelector(selector) as HTMLMetaElement | null;
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attributeName, attributeValue);
      head.appendChild(element);
    }
    return element;
  };

  document.title = meta.title;

  const description = ensureMeta('meta[name="description"]', "name", "description");
  description.setAttribute("content", meta.description);

  const ogTitle = ensureMeta('meta[property="og:title"]', "property", "og:title");
  ogTitle.setAttribute("content", meta.title);

  const ogDescription = ensureMeta('meta[property="og:description"]', "property", "og:description");
  ogDescription.setAttribute("content", meta.description);

  const ogType = ensureMeta('meta[property="og:type"]', "property", "og:type");
  ogType.setAttribute("content", resolvedType);

  const ogImage = ensureMeta('meta[property="og:image"]', "property", "og:image");
  ogImage.setAttribute("content", resolvedImage);

  const ogUrl = ensureMeta('meta[property="og:url"]', "property", "og:url");
  ogUrl.setAttribute("content", meta.canonical);

  const twitterTitle = ensureMeta('meta[name="twitter:title"]', "name", "twitter:title");
  twitterTitle.setAttribute("content", meta.title);

  const twitterDescription = ensureMeta('meta[name="twitter:description"]', "name", "twitter:description");
  twitterDescription.setAttribute("content", meta.description);

  const twitterImage = ensureMeta('meta[name="twitter:image"]', "name", "twitter:image");
  twitterImage.setAttribute("content", resolvedImage);

  const canonicalLink = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (canonicalLink) {
    canonicalLink.setAttribute("href", meta.canonical);
  } else {
    const link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    link.setAttribute("href", meta.canonical);
    head.appendChild(link);
  }

  const existingScripts = head.querySelectorAll('script[data-seo-schema]');
  existingScripts.forEach((element) => element.remove());

  if (schema) {
    const payload = Array.isArray(schema) ? schema : [schema];
    payload.forEach((item, index) => {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-seo-schema", `schema-${index}`);
      script.textContent = JSON.stringify(item);
      head.appendChild(script);
    });
  }
}

export function SeoMeta({
  title,
  description,
  canonical,
  image,
  type = "website",
  schema,
}: PageMetaInput & { schema?: Record<string, unknown> | Record<string, unknown>[] }) {
  useEffect(() => {
    setPageMeta({ title, description, canonical, image, type }, schema);
  }, [title, description, canonical, image, type, schema]);

  return null;
}
