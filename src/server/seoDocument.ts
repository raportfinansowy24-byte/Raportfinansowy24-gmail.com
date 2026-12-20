import fsSync from "node:fs";
import path from "node:path";
import type { Response } from "express";
import { SEO_ROUTES, resolveSeoRoute, type SeoRoute } from "../seo/routeMeta.js";

const SITE_NAME = "RaportFinansowy24";

function getSiteOrigin(): string {
  const configured = (process.env.APP_URL || "").trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return "https://raport-finansowy24.pl";
}

function getOgImageUrl(siteOrigin: string): string | null {
  const candidate = path.join(process.cwd(), "public", "og-image.png");
  if (fsSync.existsSync(candidate)) {
    return `${siteOrigin}/og-image.png`;
  }
  return null;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char] || char;
  });
}

function absoluteUrl(siteOrigin: string, routePath: string): string {
  return `${siteOrigin}${routePath === "/" ? "/" : routePath}`;
}

export function getSeoRoute(requestPath: string): SeoRoute | null {
  return resolveSeoRoute(requestPath);
}

function buildJsonLd(siteOrigin: string, route: SeoRoute): string {
  const pageUrl = absoluteUrl(siteOrigin, route.canonicalPath);
  const graph: unknown[] = [
    {
      "@type": "WebSite",
      "@id": `${siteOrigin}/#website`,
      url: siteOrigin,
      name: SITE_NAME,
      inLanguage: "pl-PL",
    },
    {
      "@type": "WebApplication",
      "@id": `${siteOrigin}/#webapp`,
      name: SITE_NAME,
      url: siteOrigin,
      applicationCategory: "FinanceApplication",
      operatingSystem: "All",
      description: route.description,
      inLanguage: "pl-PL",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "PLN",
      },
    },
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: route.title,
      description: route.description,
      isPartOf: { "@id": `${siteOrigin}/#website` },
      inLanguage: "pl-PL",
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Strona główna", item: siteOrigin },
        ...(route.canonicalPath !== "/"
          ? [{ "@type": "ListItem", position: 2, name: route.heading, item: pageUrl }]
          : []),
      ],
    },
  ];

  if (route.canonicalPath.startsWith("/poradniki/")) {
    graph.push({
      "@type": "Article",
      headline: route.heading,
      description: route.description,
      inLanguage: "pl-PL",
      mainEntityOfPage: pageUrl,
      author: {
        "@type": "Organization",
        name: "Zespół RaportFinansowy24",
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        url: siteOrigin,
      },
    });
  }

  if (route.faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: route.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
    /</g,
    "\\u003c"
  );
}

function buildSeoBody(route: SeoRoute): string {
  const sections = route.sections
    .map(
      (section) =>
        `<section><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs
          .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
          .join("")}${
          section.links
            ? `<p class="seo-links">${section.links
                .map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`)
                .join(" · ")}</p>`
            : ""
        }</section>`
    )
    .join("");

  const faq = route.faqs.length
    ? `<section><h2>Najczęstsze pytania</h2>${route.faqs
        .map(
          (item) =>
            `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`
        )
        .join("")}</section>`
    : "";

  return `<main class="seo-content" aria-label="Informacje o stronie"><div class="seo-content__inner"><p class="seo-eyebrow">${escapeHtml(route.eyebrow)}</p><h1>${escapeHtml(route.heading)}</h1><p class="seo-intro">${escapeHtml(route.intro)}</p>${sections}${faq}<p class="seo-disclaimer">Informacje mają charakter edukacyjny i nie stanowią oferty ani porady finansowej. Warunki produktów sprawdź w dokumentach właściwego banku.</p></div></main>`;
}

export function renderSeoDocument(
  template: string,
  route: SeoRoute | null,
  status = 200
): string {
  const siteOrigin = getSiteOrigin();
  const ogImageUrl = getOgImageUrl(siteOrigin);
  const isNotFound = !route;
  const metadata: SeoRoute = route || {
    canonicalPath: "/",
    title: "Nie znaleziono strony – RaportFinansowy24",
    description:
      "Wybrana strona nie istnieje. Przejdź do strony głównej i kalkulatorów RaportFinansowy24.",
    heading: "Nie znaleziono strony",
    intro: "Wybrany adres nie prowadzi do dostępnej strony.",
    eyebrow: "Błąd 404",
    sections: [
      {
        heading: "Wróć do narzędzi",
        paragraphs: [
          "Skorzystaj ze strony głównej, aby znaleźć kalkulator lub porównanie.",
        ],
        links: [{ label: "Strona główna", href: "/" }],
      },
    ],
    faqs: [],
  };

  const pageUrl = absoluteUrl(siteOrigin, metadata.canonicalPath);

  const seoStyles = `<style id="seo-content-styles">.seo-content{background:#0B1733;color:#F1F5FF;border:1px solid rgba(255,255,255,.1);border-radius:20px;margin:12px auto 24px;width:100%;max-width:1152px}.seo-content__inner{padding:28px 24px}.seo-content h1{color:#fff;font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.12;margin:.35rem 0 1rem}.seo-content h2{color:#fff;font-size:1.15rem;margin:1.8rem 0 .55rem}.seo-content p{color:#A8B8D8;line-height:1.7;max-width:78ch;margin:.45rem 0}.seo-eyebrow{color:#22D3EE!important;font-size:.72rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase}.seo-intro{color:#C7D4EE!important;font-size:1.05rem;max-width:70ch!important}.seo-links a{color:#39FF88;margin-right:.35rem}.seo-content details{border-top:1px solid rgba(255,255,255,.09);padding:.75rem 0}.seo-content summary{color:#F1F5FF;cursor:pointer;font-weight:600}.seo-disclaimer{border-top:1px solid rgba(255,255,255,.09);font-size:.78rem;margin-top:2rem;padding-top:1rem}</style>`;

  const imageMeta = ogImageUrl
    ? `<meta property="og:image" content="${escapeHtml(ogImageUrl)}"><meta name="twitter:image" content="${escapeHtml(ogImageUrl)}">`
    : "";

  const head = [
    seoStyles,
    `<title>${escapeHtml(metadata.title)}</title>`,
    `<meta name="description" content="${escapeHtml(metadata.description)}">`,
    `<meta name="robots" content="${isNotFound ? "noindex,follow" : "index,follow"}">`,
    `<link rel="canonical" href="${escapeHtml(pageUrl)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${escapeHtml(metadata.title)}">`,
    `<meta property="og:description" content="${escapeHtml(metadata.description)}">`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}">`,
    `<meta name="twitter:card" content="${ogImageUrl ? "summary_large_image" : "summary"}">`,
    `<meta name="twitter:title" content="${escapeHtml(metadata.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(metadata.description)}">`,
    imageMeta,
    `<script type="application/ld+json">${buildJsonLd(siteOrigin, metadata)}</script>`,
  ].join("");

  // Wstawiamy semantyczną treść SEO wewnątrz #root, dzięki czemu roboty i przeglądarki bez JS widzą pełny dokument,
  // a React po hydratacji płynnie zastępuje zawartość #root interaktywnym interfejsem bez nakładania się bloków.
  const body = buildSeoBody(metadata);

  const cleanedTemplate = template
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta[^>]+name=["']description["'][^>]*>/gi, "")
    .replace(/<meta[^>]+name=["']robots["'][^>]*>/gi, "")
    .replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*>/gi, "")
    .replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>/gi, "")
    .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, "")
    .replace(/<style id="seo-content-styles">[\s\S]*?<\/style>/gi, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "");

  return cleanedTemplate
    .replace(/<div id="root"><\/div>/i, `<div id="root">${body}</div>`)
    .replace("</head>", `${head}</head>`)
    .replace("<body", `<body data-seo-status="${status}"`);
}

export function sendRobots(res: Response) {
  const siteOrigin = getSiteOrigin();
  res
    .type("text/plain")
    .send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${siteOrigin}/sitemap.xml\n`);
}

export function sendSitemap(res: Response) {
  const siteOrigin = getSiteOrigin();
  const paths = Object.keys(SEO_ROUTES);
  res.type("application/xml").send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths
      .map((routePath) => `<url><loc>${escapeHtml(absoluteUrl(siteOrigin, routePath))}</loc></url>`)
      .join("")}</urlset>`
  );
}
