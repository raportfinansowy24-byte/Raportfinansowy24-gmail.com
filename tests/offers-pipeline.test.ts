import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  OFFER_STALE_THRESHOLD_MS,
  PASAZ_ORIGIN,
  classifyOfferFreshness,
  extractDataKeyFromHtml,
  fetchOffersFromPanel,
  isAllowedPartnerUrl,
  mergeAndDeduplicateOffers,
  parseCampaignCardHtml,
} from "../src/server/scraper.js";
import {
  createOfferCatalogService,
  filterOffersByProfile,
} from "../src/server/router.js";
import { applyPostbackToStore, type ClickRecord } from "../src/server/tracker.js";

const FIXTURE_CATEGORY_PAGES: Record<string, string> = {
  "konta-osobiste": `
    <html><body>
      <div id="category-campaigns" data-key="accounts_key_01"></div>
    </body></html>
  `,
  "kredyty-hipoteczne": `
    <html><body>
      <div id="category-campaigns" data-key="mortgage-key_02"></div>
    </body></html>
  `,
  "konta-oszczednosciowe": `
    <html><body>
      <div id="category-campaigns" data-key="savings_key_03"></div>
    </body></html>
  `,
};

const FIXTURE_CARD_ACCOUNT = `
  <article class="product">
    <h3 class="product__name"><a href="#">Bank Testowy – Konto Osobiste <script>alert(1)</script></a></h3>
    <p class="product__description">Rachunek dla klientów indywidualnych z bankowością mobilną.</p>
    <ul class="product__features">
      <li>Prowadzenie konta 0 zł</li>
      <li>Karta debetowa wg tabeli opłat</li>
    </ul>
    <div class="product__params">
      <div class="param">
        <span class="param__label">Prowadzenie</span>
        <span class="param__value">0 zł</span>
      </div>
    </div>
    <a class="btn" data-href="https://tmlead.pl/redirect/999000_1001">Sprawdź</a>
  </article>
`;

const FIXTURE_CARD_MORTGAGE = `
  <article class="product">
    <div class="product__legal" data-title="Bank Przykładowy – Kredyt Hipoteczny"></div>
    <ul class="product__features">
      <li>Wkład własny wg regulaminu banku</li>
    </ul>
    <div class="product__params">
      <div class="param">
        <span class="param__label">RRSO</span>
        <span class="param__value">7,95%</span>
      </div>
    </div>
    <a class="btn" data-href="https://tmlead.pl/redirect/999000_2002">Szczegóły</a>
  </article>
`;

const FIXTURE_CARD_FOREIGN_HOST = `
  <article class="product">
    <h3 class="product__name"><a href="#">Podejrzana oferta</a></h3>
    <a class="btn" data-href="https://evil.example.org/redirect/999000_9999">Sprawdź</a>
  </article>
`;

const FIXTURE_CARD_JS_SCHEME = `
  <article class="product">
    <h3 class="product__name"><a href="#">Atak XSS</a></h3>
    <a class="btn" data-href="javascript:alert(1)">Sprawdź</a>
  </article>
`;

describe("extractDataKeyFromHtml", () => {
  it("odczytuje poprawne data-key z wielu stron kategorii", () => {
    assert.equal(
      extractDataKeyFromHtml(FIXTURE_CATEGORY_PAGES["konta-osobiste"]),
      "accounts_key_01"
    );
    assert.equal(
      extractDataKeyFromHtml(FIXTURE_CATEGORY_PAGES["kredyty-hipoteczne"]),
      "mortgage-key_02"
    );
    assert.equal(
      extractDataKeyFromHtml(FIXTURE_CATEGORY_PAGES["konta-oszczednosciowe"]),
      "savings_key_03"
    );
  });

  it("zwraca null dla zmienionego HTML lub niebezpiecznego klucza", () => {
    assert.equal(extractDataKeyFromHtml("<html><body>Brak kontenera</body></html>"), null);
    assert.equal(
      extractDataKeyFromHtml('<div id="category-campaigns" data-key="../admin?x=1"></div>'),
      null
    );
  });
});

describe("isAllowedPartnerUrl", () => {
  it("akceptuje wyłącznie zaufane hosty partnerskie z poprawnym protokołem", () => {
    assert.equal(isAllowedPartnerUrl("https://tmlead.pl/redirect/999000_1001"), true);
    assert.equal(isAllowedPartnerUrl("https://toomasz-money.oferty-kredytowe.pl/test"), true);
    assert.equal(isAllowedPartnerUrl("https://evil.example.org/redirect/1_2"), false);
    assert.equal(isAllowedPartnerUrl("http://127.0.0.1:3000/api/go"), false);
    assert.equal(isAllowedPartnerUrl("http://localhost/admin"), false);
    assert.equal(isAllowedPartnerUrl("javascript:alert(1)"), false);
    assert.equal(isAllowedPartnerUrl("data:text/html,hi"), false);
    assert.equal(isAllowedPartnerUrl("https://user:pass@tmlead.pl/redirect/1_2"), false);
  });
});

describe("parseCampaignCardHtml", () => {
  const nowIso = "2026-12-19T12:00:00.000Z";

  it("wyciąga nazwę, cechy, parametry, kategorię i dokładny URL bez wymyślania RRSO/dat", () => {
    const offer = parseCampaignCardHtml(
      FIXTURE_CARD_ACCOUNT,
      "konta-osobiste",
      `${PASAZ_ORIGIN}/konta-osobiste`,
      nowIso
    );
    assert.ok(offer);
    assert.equal(offer.id, "m2m-1001");
    assert.equal(offer.category, "konta-osobiste");
    assert.equal(offer.url, "https://tmlead.pl/redirect/999000_1001");
    assert.equal(offer.params?.prowadzenie, "0 zł");
    assert.equal(offer.params?.rrso, undefined);
    assert.equal(offer.promoEndsAt, undefined);
    assert.equal(offer.lastSyncedAt, nowIso);
    assert.equal(offer.syncStatus, "synced");
    assert.ok(!offer.name.includes("<script>"));
    assert.deepEqual(offer.features, [
      "Prowadzenie konta 0 zł",
      "Karta debetowa wg tabeli opłat",
    ]);
  });

  it("odrzuca karty z obcym hostem lub niepoprawnym schematem linku", () => {
    assert.equal(
      parseCampaignCardHtml(FIXTURE_CARD_FOREIGN_HOST, "konta-osobiste", PASAZ_ORIGIN, nowIso),
      null
    );
    assert.equal(
      parseCampaignCardHtml(FIXTURE_CARD_JS_SCHEME, "konta-osobiste", PASAZ_ORIGIN, nowIso),
      null
    );
  });
});

describe("mergeAndDeduplicateOffers", () => {
  it("deduplikuje tę samą kampanię z wielu kategorii i zlicza duplikaty", () => {
    const nowIso = "2026-12-19T12:00:00.000Z";
    const first = parseCampaignCardHtml(FIXTURE_CARD_ACCOUNT, "konta-osobiste", `${PASAZ_ORIGIN}/konta-osobiste`, nowIso)!;
    const second = parseCampaignCardHtml(FIXTURE_CARD_ACCOUNT, "konta-oszczednosciowe", `${PASAZ_ORIGIN}/konta-oszczednosciowe`, nowIso)!;
    const { offers, duplicated } = mergeAndDeduplicateOffers([first, second]);

    assert.equal(offers.length, 1);
    assert.equal(duplicated, 1);
    assert.deepEqual(offers[0].categories.sort(), ["konta-osobiste", "konta-oszczednosciowe"]);
  });
});

describe("fetchOffersFromPanel (odpowiedzi puste, błędny JSON, HTML, timeout, HTTP 500)", () => {
  it("obsługuje poprawne odpowiedzi, deduplikację i pomija błędne linki", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith("/konta-osobiste")) {
        return new Response(FIXTURE_CATEGORY_PAGES["konta-osobiste"], { status: 200 });
      }
      if (url.endsWith("/konta-oszczednosciowe")) {
        return new Response(FIXTURE_CATEGORY_PAGES["konta-oszczednosciowe"], { status: 200 });
      }
      if (url.endsWith("/kredyty-hipoteczne")) {
        return new Response(FIXTURE_CATEGORY_PAGES["kredyty-hipoteczne"], { status: 200 });
      }
      if (url.endsWith("/get-category-campaigns/accounts_key_01")) {
        return new Response(
          JSON.stringify([FIXTURE_CARD_ACCOUNT, FIXTURE_CARD_FOREIGN_HOST, FIXTURE_CARD_JS_SCHEME]),
          { status: 200 }
        );
      }
      if (url.endsWith("/get-category-campaigns/savings_key_03")) {
        return new Response(JSON.stringify([FIXTURE_CARD_ACCOUNT]), { status: 200 });
      }
      if (url.endsWith("/get-category-campaigns/mortgage-key_02")) {
        return new Response(JSON.stringify([FIXTURE_CARD_MORTGAGE]), { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    };

    const result = await fetchOffersFromPanel({
      fetchImpl: mockFetch,
      categories: ["konta-osobiste", "konta-oszczednosciowe", "kredyty-hipoteczne"],
      nowIso: "2026-12-19T12:00:00.000Z",
    });

    assert.equal(result.offers.length, 2);
    assert.equal(result.stats.duplicated, 1);
    assert.equal(result.stats.skipped, 2);
    assert.equal(result.stats.errors, 0);
  });

  it("obsługuje pustą tablicę, niepoprawny JSON, zmieniony HTML, timeout i HTTP 500 bez rzucania wyjątku", async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith("/konta-osobiste")) {
        return new Response("<html><body>no data key</body></html>", { status: 200 });
      }
      if (url.endsWith("/kredyty-gotowkowe")) {
        return new Response("Server Error", { status: 500 });
      }
      if (url.endsWith("/kredyty-hipoteczne")) {
        return new Response(FIXTURE_CATEGORY_PAGES["kredyty-hipoteczne"], { status: 200 });
      }
      if (url.endsWith("/get-category-campaigns/mortgage-key_02")) {
        return new Response("{invalid json", { status: 200 });
      }
      if (url.endsWith("/chwilowki")) {
        throw new Error("timeout");
      }
      if (url.endsWith("/pozyczki")) {
        return new Response('<div id="category-campaigns" data-key="empty_key"></div>', { status: 200 });
      }
      if (url.endsWith("/get-category-campaigns/empty_key")) {
        return new Response("[]", { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    };

    const result = await fetchOffersFromPanel({
      fetchImpl: mockFetch,
      categories: [
        "konta-osobiste",
        "kredyty-gotowkowe",
        "kredyty-hipoteczne",
        "chwilowki",
        "pozyczki",
      ],
      nowIso: "2026-12-19T12:00:00.000Z",
    });

    assert.equal(result.offers.length, 0);
    assert.equal(result.stats.errors, 4);
    assert.equal(result.stats.categoriesFailed, 4);
  });
});

describe("katalog, snapshot, świeżość i brak ofert zastępczych", () => {
  it("klasyfikuje świeżość na podstawie centralnego progu 24h", () => {
    const baseMs = Date.parse("2026-12-19T12:00:00.000Z");
    const freshIso = new Date(baseMs - OFFER_STALE_THRESHOLD_MS + 60_000).toISOString();
    const staleIso = new Date(baseMs - OFFER_STALE_THRESHOLD_MS - 60_000).toISOString();

    assert.equal(classifyOfferFreshness(freshIso, baseMs), "fresh");
    assert.equal(classifyOfferFreshness(staleIso, baseMs), "stale");
    assert.equal(classifyOfferFreshness(null, baseMs), "unknown");
  });

  it("zachowuje ostatni poprawny snapshot przy błędzie synchronizacji i nie dodaje ofert statycznych", async () => {
    let shouldFail = false;
    let clockMs = Date.parse("2026-12-19T12:00:00.000Z");
    const validOffer = parseCampaignCardHtml(
      FIXTURE_CARD_ACCOUNT,
      "konta-osobiste",
      `${PASAZ_ORIGIN}/konta-osobiste`,
      new Date(clockMs).toISOString()
    )!;

    const service = createOfferCatalogService({
      persistToDisk: false,
      now: () => clockMs,
      fetcher: async () => {
        if (shouldFail) {
          throw new Error("pasaz_offline");
        }
        return {
          offers: [validOffer],
          stats: {
            fetched: 1,
            skipped: 0,
            duplicated: 0,
            errors: 0,
            categoriesProcessed: 1,
            categoriesFailed: 0,
          },
          categoryErrors: [],
          completedAt: new Date(clockMs).toISOString(),
        };
      },
    });

    const first = await service.syncOffersCatalog();
    assert.equal(first.success, true);
    assert.equal(first.offerCount, 1);
    assert.equal(service.getCatalogSnapshot().freshnessStatus, "fresh");

    // Przesuwamy zegar o >24h i symulujemy awarię źródła
    shouldFail = true;
    clockMs += OFFER_STALE_THRESHOLD_MS + 5 * 60_000;
    const second = await service.syncOffersCatalog();
    const snap = service.getCatalogSnapshot();

    assert.equal(second.success, false);
    assert.equal(second.preservedPrevious, true);
    assert.equal(snap.offers.length, 1);
    assert.equal(snap.offers[0].id, "m2m-1001");
    assert.equal(snap.syncStatus, "error");
    assert.equal(snap.freshnessStatus, "stale");
    assert.equal(snap.isStale, true);
    assert.equal(snap.offers[0].freshnessStatus, "stale");
  });

  it("zwraca pustą tablicę zamiast oferty zastępczej Stop Komornik przy braku dopasowania", () => {
    const validOffer = parseCampaignCardHtml(
      FIXTURE_CARD_ACCOUNT,
      "konta-osobiste",
      `${PASAZ_ORIGIN}/konta-osobiste`,
      "2026-12-19T12:00:00.000Z"
    )!;
    const matched = filterOffersByProfile([validOffer], { goal: "house" });
    assert.deepEqual(matched, []);
  });

  it("zwraca undefined z routeOffer dla usuniętego Stop Komornik i rozdziela prywatny link Revolut jako independent_direct", async () => {
    const service = createOfferCatalogService({
      persistToDisk: false,
      fetcher: async () => ({
        offers: [],
        stats: {
          fetched: 0,
          skipped: 0,
          duplicated: 0,
          errors: 1,
          categoriesProcessed: 1,
          categoriesFailed: 1,
        },
        categoryErrors: [],
        completedAt: "2026-12-19T12:00:00.000Z",
      }),
    });
    assert.equal(await service.routeOffer("direct-stop-komornik"), undefined);
    assert.equal(await service.routeOffer("downsell-stop-komornik"), undefined);

    // Pasaż Tomasz Money nie przyjmuje revolut.com ani nie zawiera Revolut w snapshot
    assert.equal(isAllowedPartnerUrl("https://revolut.com/referral/?referral-code=test"), false);
    assert.equal(service.getCatalogSnapshot().offers.length, 0);

    // Ale routeOffer rozwiązuje prywatny link właściciela jako osobne źródło independent_direct
    const revolut = await service.routeOffer("revolut-direct-owner");
    assert.ok(revolut);
    assert.equal(revolut.sourceType, "independent_direct");
    assert.equal(
      revolut.url,
      "https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect"
    );
  });
});

describe("postback idempotencja i autoryzacja", () => {
  it("odrzuca brak sekretu środowiska oraz błędny sekret, a potem idempotentnie zapisuje prowizję", () => {
    const store = new Map<string, ClickRecord>();
    store.set("click-1", {
      id: "click-1",
      offer_id: "m2m-1001",
      offer_name: "Bank Testowy",
      category: "konta-osobiste",
      source: "home",
      ip_address: "unknown",
      user_agent: "test",
      created_at: "2026-12-19T12:00:00.000Z",
      status: "click",
      payout: null,
      approved_at: null,
      converted_at: null,
    });

    const missingEnv = applyPostbackToStore(store, "click-1", "120", "secret", undefined);
    assert.equal(missingEnv.result.status, 503);
    assert.equal(missingEnv.mutated, false);

    const badSecret = applyPostbackToStore(store, "click-1", "120", "wrong", "real-secret");
    assert.equal(badSecret.result.status, 401);
    assert.equal(badSecret.mutated, false);

    const approved = applyPostbackToStore(store, "click-1", "", "real-secret", "real-secret", "approved");
    assert.equal(approved.result.status, 200);
    assert.equal(approved.result.conversionType, "approved");
    assert.equal(approved.mutated, true);

    const confirmed = applyPostbackToStore(store, "click-1", "150,50", "real-secret", "real-secret", "conversion");
    assert.equal(confirmed.result.status, 200);
    assert.equal(confirmed.result.conversionType, "conversion");
    assert.equal(confirmed.result.payout, 150.5);
    assert.equal(confirmed.mutated, true);

    // Ponowne wywołanie nie powinno nadpisać ani podwójnie policzyć
    const duplicate = applyPostbackToStore(store, "click-1", "999", "real-secret", "real-secret", "conversion");
    assert.equal(duplicate.result.status, 200);
    assert.equal(duplicate.result.duplicate, true);
    assert.equal(duplicate.result.payout, 150.5);
    assert.equal(duplicate.mutated, false);
  });
});
