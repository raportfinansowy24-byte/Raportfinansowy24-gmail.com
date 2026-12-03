import fs from "node:fs/promises";
import path from "node:path";
import type { Request, Response } from "express";

const SITE_ORIGIN = "https://raport-finansowy24.pl";
const SITE_NAME = "RaportFinansowy24";
const DEFAULT_IMAGE = `${SITE_ORIGIN}/og-image.png`;

export type SeoRoute = {
  canonicalPath: string;
  title: string;
  description: string;
  eyebrow: string;
  heading: string;
  intro: string;
  sections: Array<{ heading: string; paragraphs: string[]; links?: Array<{ label: string; href: string }> }>;
  faqs: Array<{ question: string; answer: string }>;
};

const routes: Record<string, SeoRoute> = {
  "/": {
    canonicalPath: "/",
    title: "Kredyty, konta i oszczędności – RaportFinansowy24",
    description: "Porównuj kredyty, konta bankowe i sposoby oszczędzania. Skorzystaj z kalkulatorów rat, hipoteki i celu oszczędnościowego RaportFinansowy24.",
    eyebrow: "Porównywarka finansowa online",
    heading: "Podejmuj decyzje finansowe na podstawie liczb",
    intro: "RaportFinansowy24 łączy kalkulatory, porównania ofert i praktyczne wyjaśnienia w jednym miejscu. Sprawdź koszt kredytu, porównaj konto bankowe albo policz, jak dojść do wybranego celu oszczędnościowego.",
    sections: [
      { heading: "Kalkulatory dopasowane do konkretnej decyzji", paragraphs: ["Wynik kalkulatora jest punktem wyjścia do dalszego porównania. Zmieniaj kwotę, okres i wkład własny, aby zobaczyć, jak parametry wpływają na ratę oraz całkowity koszt."], links: [{ label: "Kalkulator kredytu gotówkowego", href: "/loan" }, { label: "Kalkulator kredytu hipotecznego", href: "/mortgage" }, { label: "Kalkulator oszczędzania", href: "/savings" }] },
      { heading: "Porównuj nie tylko reklamowaną stawkę", paragraphs: ["Przed złożeniem wniosku sprawdź także prowizję, warunki bezpłatności, wymagane wpływy, ubezpieczenia i zasady wcześniejszej spłaty. Warunki ofert mogą się zmieniać, dlatego przed decyzją zawsze zapoznaj się z dokumentami banku."], links: [{ label: "Ranking kont bankowych", href: "/konta" }] },
    ],
    faqs: [
      { question: "Czy kalkulatory RaportFinansowy24 są bezpłatne?", answer: "Tak. Podstawowe kalkulatory i porównania są dostępne bez opłat oraz bez obowiązku składania wniosku." },
      { question: "Czy porównanie jest wiążącą ofertą banku?", answer: "Nie. Wyniki mają charakter informacyjny. Ostateczne warunki ustala bank po analizie wniosku i dokumentów." },
    ],
  },
  "/loan": {
    canonicalPath: "/loan",
    title: "Kalkulator kredytu gotówkowego i raty – RaportFinansowy24",
    description: "Oblicz ratę i całkowity koszt kredytu gotówkowego. Porównaj kwotę, okres, oprocentowanie i RRSO przed złożeniem wniosku.",
    eyebrow: "Kredyt gotówkowy",
    heading: "Kalkulator raty kredytu gotówkowego",
    intro: "Wprowadź kwotę i okres spłaty, aby oszacować miesięczną ratę oraz koszt finansowania. Kalkulator pomaga porównać scenariusze, ale nie zastępuje indywidualnej oceny zdolności kredytowej.",
    sections: [
      { heading: "Na co zwrócić uwagę przy porównaniu kredytu?", paragraphs: ["Sama rata nie pokazuje pełnego kosztu. Porównaj RRSO, prowizję, odsetki, ubezpieczenie i zasady nadpłaty. Dłuższy okres obniża miesięczne obciążenie, lecz zwykle zwiększa sumę odsetek."], links: [{ label: "Sprawdź kredyt hipoteczny", href: "/mortgage" }, { label: "Zobacz konto osobiste", href: "/konta" }] },
      { heading: "Bezpieczne korzystanie z kalkulatora", paragraphs: ["Wpisuj kwoty, które odpowiadają Twojemu budżetowi. Zostaw rezerwę na wzrost kosztów życia i nie traktuj maksymalnej dostępnej kwoty jako rekomendacji."],
      },
    ],
    faqs: [
      { question: "Co najbardziej wpływa na ratę kredytu?", answer: "Największe znaczenie mają kwota, okres spłaty, oprocentowanie oraz dodatkowe koszty, takie jak prowizja i ubezpieczenie." },
      { question: "Czy niższa rata oznacza tańszy kredyt?", answer: "Nie zawsze. Przy dłuższym okresie rata może być niższa, ale całkowita kwota do spłaty często rośnie." },
    ],
  },
  "/konta": {
    canonicalPath: "/konta",
    title: "Ranking kont bankowych i konta za 0 zł – RaportFinansowy24",
    description: "Porównaj konta osobiste: opłaty za prowadzenie i kartę, warunki premii, bankomaty, aplikację oraz oprocentowanie oszczędności.",
    eyebrow: "Konta bankowe",
    heading: "Porównaj konto bankowe według realnych kosztów",
    intro: "Dobrego konta nie wybiera się wyłącznie po haśle „0 zł”. Sprawdź, jakie wpływy i płatności trzeba wykonać, aby uniknąć opłat, oraz czy funkcje rachunku pasują do Twojego sposobu korzystania z bankowości.",
    sections: [
      { heading: "Jak czytać porównanie kont?", paragraphs: ["Zwróć uwagę na opłatę za konto, kartę, wypłaty z bankomatów i przelewy. Jeśli interesuje Cię premia, sprawdź termin promocji, wymagane transakcje oraz sposób wypłaty nagrody."], links: [{ label: "Policz oszczędzanie", href: "/savings" }, { label: "Przejdź do kredytów", href: "/loan" }] },
      { heading: "Metodyka i aktualność danych", paragraphs: ["Oferty na stronie są uporządkowane według podstawowych kosztów, bonusów i warunków aktywności. Przed otwarciem rachunku sprawdź aktualną tabelę opłat, regulamin promocji i informacje na stronie banku. Materiał ma charakter informacyjny, a nie rekomendacji inwestycyjnej."],
      },
    ],
    faqs: [
      { question: "Czy konto za 0 zł jest zawsze bezpłatne?", answer: "Nie. Często bezpłatność karty lub wypłat zależy od liczby transakcji, wpływu wynagrodzenia albo wieku klienta." },
      { question: "Czy można mieć więcej niż jedno konto osobiste?", answer: "Tak, ale warto sprawdzić opłaty i warunki każdego rachunku, aby dodatkowe konto nie generowało niepotrzebnych kosztów." },
    ],
  },
  "/mortgage": {
    canonicalPath: "/mortgage",
    title: "Kalkulator kredytu hipotecznego i porównanie ofert – RaportFinansowy24",
    description: "Oblicz ratę hipoteki, sprawdź wpływ wkładu własnego i okresu spłaty oraz porównaj najważniejsze parametry ofert kredytów mieszkaniowych.",
    eyebrow: "Kredyt hipoteczny",
    heading: "Kalkulator kredytu hipotecznego",
    intro: "Oszacuj ratę kredytu mieszkaniowego i sprawdź, jak zmienia ją wartość nieruchomości, wkład własny, okres spłaty oraz oprocentowanie. Następnie porównaj oferty według kosztu i warunków dodatkowych.",
    sections: [
      { heading: "Co przygotować przed wnioskiem hipotecznym?", paragraphs: ["Zacznij od budżetu i bezpiecznej raty, a nie od maksymalnej kwoty kredytu. Przygotuj informacje o dochodach, zobowiązaniach, wkładzie własnym i nieruchomości. Bank może wymagać dokumentów potwierdzających źródło oraz stabilność dochodu."], links: [{ label: "Porównaj konta bankowe", href: "/konta" }, { label: "Sprawdź kredyt gotówkowy", href: "/loan" }] },
      { heading: "Rata to nie cały koszt hipoteki", paragraphs: ["W porównaniu uwzględnij RRSO, marżę, prowizję, koszt wyceny, ubezpieczenia oraz warunki konta lub dodatkowych produktów. Przy oprocentowaniu zmiennym sprawdź także, jak wzrost stóp może wpłynąć na budżet."],
      },
    ],
    faqs: [
      { question: "Jaki wkład własny jest potrzebny?", answer: "Minimalny wkład zależy od banku i profilu transakcji. W praktyce oferta może wymagać 10% lub 20% wartości nieruchomości, a dodatkowe zabezpieczenia wpływają na warunki." },
      { question: "Czy kalkulator pokazuje decyzję kredytową?", answer: "Nie. Kalkulator przedstawia symulację. Decyzja zależy między innymi od dochodów, historii kredytowej, zobowiązań i wyceny nieruchomości." },
    ],
  },
  "/savings": {
    canonicalPath: "/savings",
    title: "Kalkulator oszczędzania i celu finansowego – RaportFinansowy24",
    description: "Policz, ile możesz odłożyć na wybrany cel. Zobacz wpływ kapitału początkowego, miesięcznej wpłaty, czasu i oprocentowania.",
    eyebrow: "Oszczędzanie",
    heading: "Kalkulator celu oszczędnościowego",
    intro: "Ustal kwotę celu, kapitał początkowy, miesięczną wpłatę i czas. Symulacja pokaże, jak regularność oszczędzania oraz założone oprocentowanie wpływają na końcowy kapitał.",
    sections: [
      { heading: "Jak zaplanować oszczędzanie?", paragraphs: ["Najpierw określ konkretny cel i termin. Następnie dobierz miesięczną kwotę, która nie narusza poduszki finansowej. Wynik traktuj jako scenariusz, bo oprocentowanie, podatki i inflacja mogą się zmieniać."], links: [{ label: "Porównaj konta bankowe", href: "/konta" }, { label: "Wróć do strony głównej", href: "/" }] },
      { heading: "Regularność ma znaczenie", paragraphs: ["Stała wpłata po wypłacie pomaga ograniczyć wpływ przypadkowych wydatków. Warto co kilka miesięcy sprawdzić postęp i skorygować cel, kwotę lub termin."] },
    ],
    faqs: [
      { question: "Czy wynik uwzględnia inflację?", answer: "Symulacja pokazuje nominalny kapitał według przyjętych parametrów. Aby ocenić siłę nabywczą, trzeba dodatkowo uwzględnić inflację." },
      { question: "Czy oprocentowanie jest gwarantowane?", answer: "Nie. Wartość w kalkulatorze jest założeniem scenariusza, a rzeczywiste oprocentowanie zależy od wybranego produktu i jego regulaminu." },
    ],
  },
};

const aliases: Record<string, string> = {
  "/hipoteka": "/mortgage", "/kredyt-hipoteczny": "/mortgage", "/banki": "/konta", "/konta-bankowe": "/konta", "/o-nas": "/about", "/about-us": "/about", "/spolka": "/firma", "/krs": "/firma", "/analiza-firmy": "/firma", "/funnel": "/protokol", "/lejek": "/protokol", "/audyt": "/protokol",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));
}

function absoluteUrl(routePath: string): string { return `${SITE_ORIGIN}${routePath === "/" ? "/" : routePath}`; }

export function getSeoRoute(requestPath: string): SeoRoute | null {
  const rawPathname = requestPath.split("?")[0];
  const pathname = rawPathname === "/" ? "/" : rawPathname.replace(/\/$/, "") || "/";
  const canonicalPath = aliases[pathname] || pathname;
  if (routes[canonicalPath]) return routes[canonicalPath];
  if (["/about", "/firma", "/protokol"].includes(canonicalPath)) {
    return { canonicalPath, title: `${canonicalPath === "/about" ? "O nas" : canonicalPath === "/firma" ? "Analiza firmy" : "Protokół finansowy"} – RaportFinansowy24`, description: "Poznaj narzędzia i materiały finansowe RaportFinansowy24.", eyebrow: "RaportFinansowy24", heading: "Narzędzia finansowe online", intro: "Skorzystaj z praktycznych narzędzi RaportFinansowy24 i przejdź do wybranego modułu.", sections: [{ heading: "Przejdź dalej", paragraphs: ["Wybierz kalkulator lub porównanie, aby przeanalizować swoją sytuację."], links: [{ label: "Strona główna", href: "/" }, { label: "Konta bankowe", href: "/konta" }, { label: "Kredyt hipoteczny", href: "/mortgage" }] }], faqs: [] };
  }
  return null;
}

function jsonLd(route: SeoRoute): string {
  const graph: unknown[] = [{ "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, url: SITE_ORIGIN, name: SITE_NAME, inLanguage: "pl-PL" }, { "@type": "WebPage", "@id": `${absoluteUrl(route.canonicalPath)}#webpage`, url: absoluteUrl(route.canonicalPath), name: route.title, description: route.description, isPartOf: { "@id": `${SITE_ORIGIN}/#website` }, inLanguage: "pl-PL" }];
  if (route.faqs.length) graph.push({ "@type": "FAQPage", mainEntity: route.faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) });
  graph.push({ "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Strona główna", item: SITE_ORIGIN }, ...(route.canonicalPath !== "/" ? [{ "@type": "ListItem", position: 2, name: route.heading, item: absoluteUrl(route.canonicalPath) }] : [])] });
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
}

function seoBody(route: SeoRoute): string {
  const sections = route.sections.map((section) => `<section><h2>${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}${section.links ? `<p class="seo-links">${section.links.map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`).join(" · ")}</p>` : ""}</section>`).join("");
  const faq = route.faqs.length ? `<section><h2>Najczęstsze pytania</h2>${route.faqs.map((item) => `<details><summary>${escapeHtml(item.question)}</summary><p>${escapeHtml(item.answer)}</p></details>`).join("")}</section>` : "";
  return `<main class="seo-content" aria-label="Informacje o stronie"><div class="seo-content__inner"><p class="seo-eyebrow">${escapeHtml(route.eyebrow)}</p><h1>${escapeHtml(route.heading)}</h1><p class="seo-intro">${escapeHtml(route.intro)}</p>${sections}${faq}<p class="seo-disclaimer">Informacje mają charakter edukacyjny i nie stanowią oferty ani porady finansowej. Warunki produktów sprawdź w dokumentach właściwego banku.</p></div></main>`;
}

export function renderSeoDocument(template: string, route: SeoRoute | null, status = 200): string {
  const isNotFound = !route;
  const metadata = route || { canonicalPath: "/", title: "Nie znaleziono strony – RaportFinansowy24", description: "Wybrana strona nie istnieje. Przejdź do strony głównej RaportFinansowy24.", heading: "Nie znaleziono strony", intro: "Wybrany adres nie prowadzi do dostępnej strony.", eyebrow: "Błąd 404", sections: [{ heading: "Wróć do narzędzi", paragraphs: ["Skorzystaj ze strony głównej, aby znaleźć kalkulator lub porównanie."], links: [{ label: "Strona główna", href: "/" }] }], faqs: [] };
  const seoStyles = `<style id="seo-content-styles">.seo-content{background:#09090b;color:#e4e4e7;border:1px solid rgba(255,255,255,.08);border-radius:24px;margin:12px auto 24px;width:100%;max-width:1152px}.seo-content__inner{padding:28px 24px}.seo-content h1{color:#fff;font-size:clamp(1.8rem,4vw,2.8rem);line-height:1.12;margin:.35rem 0 1rem}.seo-content h2{color:#fff;font-size:1.15rem;margin:1.8rem 0 .55rem}.seo-content p{color:#a1a1aa;line-height:1.7;max-width:78ch;margin:.45rem 0}.seo-eyebrow{color:#fb7185!important;font-size:.72rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase}.seo-intro{color:#d4d4d8!important;font-size:1.05rem;max-width:70ch!important}.seo-links a{color:#fb7185;margin-right:.35rem}.seo-content details{border-top:1px solid rgba(255,255,255,.09);padding:.75rem 0}.seo-content summary{color:#f4f4f5;cursor:pointer;font-weight:600}.seo-disclaimer{border-top:1px solid rgba(255,255,255,.09);font-size:.78rem;margin-top:2rem;padding-top:1rem}</style>`;
  const head = `${seoStyles}<title>${escapeHtml(metadata.title)}</title><meta name="description" content="${escapeHtml(metadata.description)}"><meta name="robots" content="${isNotFound ? "noindex,follow" : "index,follow"}"><link rel="canonical" href="${absoluteUrl(metadata.canonicalPath)}"><meta property="og:type" content="website"><meta property="og:site_name" content="${SITE_NAME}"><meta property="og:title" content="${escapeHtml(metadata.title)}"><meta property="og:description" content="${escapeHtml(metadata.description)}"><meta property="og:url" content="${absoluteUrl(metadata.canonicalPath)}"><meta property="og:image" content="${DEFAULT_IMAGE}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(metadata.title)}"><meta name="twitter:description" content="${escapeHtml(metadata.description)}"><meta name="twitter:image" content="${DEFAULT_IMAGE}"><script type="application/ld+json">${jsonLd(metadata)}</script>`;
  const body = seoBody(metadata);
  return template.replace(/<title>[\s\S]*?<\/title>/i, "").replace(/<meta name="description"[^>]*>/i, "").replace(/<div id="root"><\/div>/i, `${body}<div id="root"></div>`).replace("</head>", `${head}</head>`).replace("<body", `<body data-seo-status="${status}"`);
}

export function sendRobots(res: Response) { res.type("text/plain").send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`); }

export function sendSitemap(res: Response) { const paths = Object.keys(routes); res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((routePath) => `<url><loc>${absoluteUrl(routePath)}</loc></url>`).join("")}</urlset>`); }

export async function loadHtmlTemplate(isProd: boolean): Promise<{ template: string; transform?: (html: string, url: string) => Promise<string> }> {
  if (isProd) return { template: await fs.readFile(path.join(process.cwd(), "dist", "index.html"), "utf8") };
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
  return { template: await fs.readFile(path.join(process.cwd(), "index.html"), "utf8"), transform: (html, url) => vite.transformIndexHtml(url, html) };
}

export async function sendSeoPage(req: Request, res: Response, isProd: boolean): Promise<boolean> {
  const route = getSeoRoute(req.path);
  if (!route && req.path !== "/") return false;
  const loaded = await loadHtmlTemplate(isProd);
  const transformed = loaded.transform ? await loaded.transform(loaded.template, req.originalUrl) : loaded.template;
  res.status(route ? 200 : 404).send(renderSeoDocument(transformed, route, route ? 200 : 404));
  return true;
}
