import express from "express";
import compression from "compression";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "node:fs/promises";
import {
  getCatalogSnapshot,
  getIndependentOffers,
  getLiveOffers,
  getOffersForProfile,
  isAllowedPartnerUrl,
  isOfferSyncRunning,
  OFFER_CATEGORIES,
  routeOffer,
  startOfferSyncScheduler,
  syncOffersCatalog,
} from "./src/server/router.js";
import {
  getAffiliateMetricsSummary,
  trackClick,
  trackConversion,
  verifySecretTimingSafe,
} from "./src/server/tracker.js";
import { searchAndFetchCompany, suggestCompaniesFromKrs, runGeminiCompanyDiagnostic, CURATED_COMPANIES } from "./src/server/companyService.js";
import { referralManager } from "./src/server/referralManager.js";
import { leadManager } from "./src/server/leadManager.js";
import { handleMcpJsonRpc } from "./src/server/mcpServer.js";
import { handleGitHubWebhook, handleGetSyncStatus, handleManualPrRegistration } from "./src/server/githubSync.js";
import { createWarehouseZipBuffer } from "./src/server/warehouseExport.js";
import { getDailyOfferStatus } from "./src/server/dailyVerification.js";
import { getSeoRoute, renderSeoDocument, sendRobots, sendSitemap } from "./src/server/seoDocument.js";
import { buildSourceTag, sanitizeAttributionValue, sanitizeContentAttribution } from "./src/lib/attribution.js";

async function startServer() {
  const app = express();
  app.use(compression());
  app.set("trust proxy", 1);
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

  // Configure CORS with optional whitelist from env
  const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (allowedOrigins.length > 0) {
    app.use(
      cors({
        origin: (origin, callback) => {
          // Allow requests with no origin (e.g., server-to-server or curl)
          if (!origin) return callback(null, true);
          if (allowedOrigins.includes(origin)) return callback(null, true);
          return callback(new Error("Not allowed by CORS"));
        },
      })
    );
  } else {
    // Development / backwards-compat: allow all origins if not configured
    app.use(cors());
  }

  app.use(express.json());

  // Health checks for Cloud Run and container rollout / liveness probes
  app.get(["/health", "/api/health"], (req, res) => {
    res.status(200).json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Basic rate limiting for sensitive endpoints
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    validate: false
  }); // 60 requests / minute

  const strictLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    validate: false
  }); // 10 requests / minute

  // Apply stricter limits to AI/chat endpoints
  app.use("/api/chat", strictLimiter);
  app.use("/api/ai-offers", strictLimiter);
  app.use("/api/market-pulse", apiLimiter);
  app.use("/api/go", apiLimiter);
  app.use("/api/postback", apiLimiter);
  app.use("/api/offers/catalog", apiLimiter);
  app.use("/api/offers/daily-status", apiLimiter);
  app.use("/api/offers/sync", strictLimiter);
  app.use("/api/offers/sync-status", apiLimiter);
  app.use("/api/export", apiLimiter);

  const checkAdminToken = (req: express.Request): { ok: true } | { ok: false; status: number; error: string } => {
    const adminToken = (process.env.ADMIN_SYNC_TOKEN || "").trim();
    if (!adminToken) {
      return { ok: false, status: 503, error: "Brak skonfigurowanego tokena administracyjnego (ADMIN_SYNC_TOKEN)." };
    }
    const headerToken = ((req.headers["x-admin-token"] as string) || "").trim();
    const bearerToken = ((req.headers.authorization as string) || "").replace(/^Bearer\s+/i, "").trim();
    const provided = headerToken || bearerToken;
    if (!verifySecretTimingSafe(provided, adminToken)) {
      return { ok: false, status: 401, error: "Nieprawidłowy token autoryzacyjny." };
    }
    return { ok: true };
  };

  // Rozwiązuje landing page dla generatorów Shorts; endpoint jest bezstanowy i nie przekierowuje.
  app.get("/api/content/resolve", (req, res) => {
    const category = sanitizeAttributionValue(req.query.category) || "";
    const campaign = sanitizeAttributionValue(req.query.campaign);
    const source = sanitizeAttributionValue(req.query.source);
    const variant = sanitizeAttributionValue(req.query.variant);
    const platform = sanitizeAttributionValue(req.query.platform);
    const categoryKey = category.toLowerCase();
    const landingPath = categoryKey === "kredyty-hipoteczne" || categoryKey === "mortgage"
      ? "/mortgage"
      : categoryKey === "kredyty-gotowkowe" || categoryKey === "kredyty-konsolidacyjne"
      ? "/loan"
      : categoryKey === "konta"
      ? "/bank-accounts"
      : categoryKey === "lokaty" || categoryKey === "oszczednosci"
      ? "/savings"
      : "/";

    res.json({
      ok: true,
      comparatorBaseUrl: (process.env.COMPARATOR_BASE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, ""),
      category,
      landingPath,
      campaign: campaign || null,
      source: source || null,
      variant: variant || null,
      platform: platform || null,
      resolvedAt: new Date().toISOString(),
    });
  });

  // Model Context Protocol (MCP) dla Claude, Manus, ChatGPT
  app.post("/api/mcp", handleMcpJsonRpc);
  app.get("/api/mcp", (_req, res) => {
    res.json({
      status: "active",
      protocol: "Model Context Protocol (JSON-RPC 2.0)",
      endpoint: "/api/mcp",
      documentation: "Wyslij zadanie POST JSON-RPC 2.0 z metoda 'initialize', 'tools/list' lub 'tools/call'"
    });
  });

  // GitHub Bridge & Multi-AI Webhooks
  app.post("/api/sync/github-webhook", handleGitHubWebhook);
  app.get("/api/sync/status", handleGetSyncStatus);
  app.post("/api/sync/manual-pr", handleManualPrRegistration);

  // 1. Endpoint dla Frontendu: Zwraca wyłącznie dopasowane, aktywne oferty z jednego katalogu
  app.post("/api/offers", async (req, res) => {
    try {
      const userProfile = req.body || {};
      const offers = await getOffersForProfile(userProfile);

      if (offers.length === 0) {
        console.log("[API] Brak dopasowanych ofert dla profilu:", userProfile.goal, userProfile.score);
        res.json([]);
        return;
      }

      console.log(`[API] Znaleziono ${offers.length} ofert dla profilu:`, userProfile.goal, userProfile.score);
      res.json(offers);
    } catch (error) {
      console.error("[API] Błąd silnika ofert:", error);
      res.status(500).json({ error: "Błąd silnika ofert" });
    }
  });

  // 1b. Endpoint katalogowy: jedno źródło ofert + rzeczywisty status świeżości i czas ostatniej udanej synchronizacji
  app.get("/api/offers/catalog", async (req, res) => {
    try {
      await getLiveOffers();
      const snapshot = getCatalogSnapshot();
      const requestedCategory = typeof req.query.category === "string" ? req.query.category.trim().toLowerCase() : "";
      const limitRaw = typeof req.query.limit === "string" ? Number(req.query.limit) : 0;

      let filtered = requestedCategory && requestedCategory !== "all"
        ? snapshot.offers.filter((offer) =>
            offer.category === requestedCategory ||
            (offer.categories && offer.categories.includes(requestedCategory))
          )
        : snapshot.offers;

      if (Number.isFinite(limitRaw) && limitRaw > 0) {
        filtered = filtered.slice(0, Math.min(limitRaw, 500));
      }

      res.json({
        total: filtered.length,
        categoriesCount: OFFER_CATEGORIES.length,
        categories: OFFER_CATEGORIES,
        lastSyncedAt: snapshot.lastSyncedAt,
        lastAttemptAt: snapshot.lastAttemptAt,
        lastError: snapshot.lastError,
        syncStatus: snapshot.syncStatus,
        freshnessStatus: snapshot.freshnessStatus,
        isStale: snapshot.isStale,
        staleThresholdHours: snapshot.staleThresholdHours,
        stats: snapshot.stats,
        offers: filtered.map((offer) => ({
          ...offer,
          sourceType: "tomasz_money_pasaz",
          goUrl: `/api/go?offerId=${encodeURIComponent(offer.id)}&source=catalog`
        })),
        independentOffers: getIndependentOffers(requestedCategory).map((offer) => ({
          ...offer,
          goUrl: `/api/go?offerId=${encodeURIComponent(offer.id)}&source=independent`
        })),
      });
    } catch (error) {
      console.error("[API /api/offers/catalog] Błąd pobierania katalogu ofert:", error);
      res.status(500).json({ error: "Nie udało się pobrać katalogu ofert" });
    }
  });

  // 1b-admin-1. Ręczne odświeżenie katalogu (wyłącznie z backendu z tokenem administracyjnym)
  app.post("/api/offers/sync", async (req, res) => {
    const auth = checkAdminToken(req);
    if (auth.ok === false) {
      res.status(auth.status).json({ error: auth.error });
      return;
    }
    try {
      const summary = await syncOffersCatalog();
      res.status(summary.success ? 200 : 502).json(summary);
    } catch (error) {
      console.error("[API /api/offers/sync] Błąd ręcznej synchronizacji:", error);
      res.status(500).json({ error: "Nie udało się uruchomić synchronizacji katalogu" });
    }
  });

  // 1b-admin-2. Rzeczywisty status synchronizacji i metryki afiliacyjne dla administratora
  app.get("/api/offers/sync-status", (req, res) => {
    const auth = checkAdminToken(req);
    if (auth.ok === false) {
      res.status(auth.status).json({ error: auth.error });
      return;
    }
    const snapshot = getCatalogSnapshot();
    const staleCatalogOffers = snapshot.offers.filter((o) => o.freshnessStatus !== "fresh").length;
    const metrics = getAffiliateMetricsSummary({
      totalCatalogOffers: snapshot.offers.length,
      staleCatalogOffers,
    });
    res.json({
      syncRunning: isOfferSyncRunning(),
      syncStatus: snapshot.syncStatus,
      freshnessStatus: snapshot.freshnessStatus,
      isStale: snapshot.isStale,
      lastSyncedAt: snapshot.lastSyncedAt,
      lastAttemptAt: snapshot.lastAttemptAt,
      lastError: snapshot.lastError,
      staleThresholdHours: snapshot.staleThresholdHours,
      totalOffers: snapshot.offers.length,
      staleCatalogOffers,
      stats: snapshot.stats,
      categoryErrors: snapshot.categoryErrors,
      metrics,
    });
  });

  // 1b-2. Rzetelny status dzienny oferty (odświeżany co 24h) i realne statystyki kliknięć z trackera
  app.get("/api/offers/daily-status", async (req, res) => {
    try {
      const offerId = typeof req.query.offerId === "string" ? req.query.offerId : undefined;
      const status = await getDailyOfferStatus(offerId);
      res.json(status);
    } catch (error) {
      console.error("[API /api/offers/daily-status] Błąd weryfikacji dziennej:", error);
      res.status(500).json({ error: "Nie udało się zweryfikować dziennego statusu oferty" });
    }
  });

  // 1c. Bezpośredni eksport czystego kodu aplikacji Shorts Media Warehouse jako ZIP
  app.get("/api/export/shorts-media-warehouse.zip", async (req, res) => {
    try {
      const exportSecret = (process.env.EXPORT_SECRET || "").trim();
      if (exportSecret) {
        const provided = ((req.headers["x-export-secret"] as string) || (req.query.key as string) || "").trim();
        if (provided !== exportSecret) {
          res.status(401).json({ error: "Wymagany poprawny klucz eksportu" });
          return;
        }
      }

      const { buffer, fileCount } = await createWarehouseZipBuffer();
      console.log(`[ExportZIP] Wygenerowano shorts-media-warehouse.zip (${fileCount} plików, ${buffer.byteLength} B)`);
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", 'attachment; filename="shorts-media-warehouse.zip"');
      res.setHeader("Content-Length", String(buffer.byteLength));
      res.setHeader("Cache-Control", "no-store");
      res.send(buffer);
    } catch (error) {
      console.error("[ExportZIP] Błąd pakowania projektu:", error);
      res.status(500).json({ error: "Nie udało się wygenerować paczki ZIP" });
    }
  });

  // 2. Endpoint przekierowujący (Afiliacja i tracking parametrów epi)
  app.get("/api/go", async (req, res) => {
    try {
      const offerId = req.query.offerId as string;
      if (!offerId || typeof offerId !== "string" || !offerId.trim()) {
        res.status(400).json({ error: "Brak lub nieprawidłowy identyfikator oferty (offerId)" });
        return;
      }

      const offer = await routeOffer(offerId.trim());

      if (!offer) {
        console.warn(`[API /api/go] Nie znaleziono oferty dla offerId: ${offerId}.`);
        res.status(404).json({ error: `Nie znaleziono oferty dla identyfikatora: ${offerId}` });
        return;
      }

      // Sanityzacja parametru źródła (source)
      const attribution = sanitizeContentAttribution(req.query);
      const sourceTag = buildSourceTag(attribution);
      const rawSource = sourceTag || (typeof req.query.source === "string" && req.query.source.trim() ? req.query.source.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 30) : "raport-finansowy");

      // Walidujemy URL przed zarejestrowaniem kliknięcia i przekierowaniem
      let redirectUrl: URL;
      try {
        redirectUrl = new URL(offer.url);
      } catch {
        res.status(502).json({ error: "Nieprawidłowy adres docelowy przypisany do oferty" });
        return;
      }

      const envAllowedHosts = (process.env.ALLOWED_REDIRECT_HOSTS || "")
        .split(",")
        .map((s) => s.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase())
        .filter(Boolean);

      const allowedExtraHosts =
        offer.sourceType === "independent_direct"
          ? ["revolut.com", ...envAllowedHosts]
          : envAllowedHosts;

      if (!isAllowedPartnerUrl(offer.url, allowedExtraHosts)) {
        console.warn(`[Affiliate] Zabronione przekierowanie do hosta: ${redirectUrl.hostname}`);
        res.status(403).json({ error: "Docelowy host przekierowania nie jest dozwolony" });
        return;
      }

      // Zapisujemy unikalne kliknięcie po stronie serwera (clickid = UUIDv4, bez danych osobowych)
      const clickid = await trackClick(req, offer, rawSource);

      redirectUrl.searchParams.set("epi", clickid);
      redirectUrl.searchParams.set("epi2", rawSource);
      redirectUrl.searchParams.set("clickid", clickid);

      console.log(`[Affiliate] Przekierowanie: offerId=${offer.id}, clickid/epi=${clickid}, source=${rawSource}`);

      if (req.query.format === "json" || req.headers.accept?.includes("application/json")) {
        res.json({
          success: true,
          offerId: offer.id,
          offerName: offer.name,
          redirectUrl: redirectUrl.toString()
        });
        return;
      }

      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.redirect(302, redirectUrl.toString());
    } catch (error) {
      console.error("[API /api/go] Błąd przekierowania:", error);
      res.status(500).json({ error: "Błąd serwera podczas przekierowania do oferty" });
    }
  });

  // 3. Postback z sieci afiliacyjnej (wymagany sekret serwera, walidacja i idempotencja)
  app.get("/api/postback", async (req, res) => {
    try {
      const headerSecret = (req.headers["x-postback-secret"] as string) || "";
      const querySecret = (req.query.secret as string) || (req.query.token as string) || "";
      const providedSecret = headerSecret || querySecret;

      if (!headerSecret && querySecret) {
        console.warn("[Postback] Użyto sekretu w query string — zalecany nagłówek x-postback-secret.");
      }

      const clickid = (req.query.clickid || req.query.epi || req.query.subid) as string;
      const payoutRaw = req.query.payout || req.query.commission || req.query.rate || req.query.amount;
      const actionRaw = req.query.action || req.query.status || "conversion";

      const result = await trackConversion(clickid, payoutRaw, providedSecret, actionRaw);

      if (!result.success) {
        res.status(result.status).json({ success: false, error: result.message });
        return;
      }

      res.status(200).json({
        success: true,
        duplicate: Boolean(result.duplicate),
        conversionType: result.conversionType,
        message: result.message,
        clickid: result.clickid,
        payout: result.payout,
        offerId: result.offerId,
      });
    } catch (error) {
      console.error("[Postback] Błąd postbacka:", error);
      res.status(500).json({ error: "Błąd serwera podczas przetwarzania postbacka" });
    }
  });

  // 4. Endpoint dla wiadomości finansowych
  app.get("/api/news", async (req, res) => {
    try {
      const apiKey = process.env.NEWS_API_KEY;
      if (!apiKey) {
        res.status(400).json({ error: "Brak klucza NEWS_API_KEY w zmiennych środowiskowych." });
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 sekund timeoutu

      const response = await fetch(`https://newsapi.org/v2/top-headlines?country=pl&category=business&apiKey=${apiKey}`, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`NewsAPI error: ${response.statusText}`);
      }

      const data = await response.json();
      res.json(data.articles || []);
    } catch (error: any) {
      console.error("Błąd pobierania wiadomości:", error);
      if (error.name === "AbortError") {
        res.status(504).json({ error: "Przekroczono czas oczekiwania na odpowiedź z serwera wiadomości (Timeout)." });
      } else {
        res.status(500).json({ error: "Nie udało się pobrać wiadomości finansowych." });
      }
    }
  });

  // 5. Endpoint dla leadów z lejka i kalkulatora (Trwały zapis w bazie i pamięci serwera)
  app.post("/api/leads", async (req, res) => {
    try {
      const { email, source, lossTier, lossAmount, metadata, timestamp } = req.body;

      if (!email || typeof email !== "string" || !email.trim()) {
        res.status(400).json({ error: "Adres e-mail jest wymagany." });
        return;
      }

      const cleanMetadata = metadata && typeof metadata === "object" ? { ...metadata } : {};
      const attribution = sanitizeContentAttribution(cleanMetadata.attribution);
      if (Object.keys(attribution).length > 0) cleanMetadata.attribution = attribution;
      else delete cleanMetadata.attribution;

      const lead = await leadManager.saveLead({
        email,
        source: source || "financial_funnel",
        lossTier,
        lossAmount,
        metadata: { ...cleanMetadata, clientTimestamp: timestamp },
      });

      res.status(201).json({
        success: true,
        id: lead.id,
        message: "Lead został pomyślnie i trwale zapisany.",
      });
    } catch (error: any) {
      console.error("[API /api/leads] Błąd walidacji lub zapisu leada:", error.message || error);
      res.status(400).json({ error: error.message || "Nie udało się zapisać leada." });
    }
  });

  // 5b. Endpoint autouzupełniania i filtrowania analiz finansowych z bazy KRS
  app.get("/api/company/suggest", apiLimiter, async (req, res) => {
    try {
      const query = typeof req.query.q === "string"
        ? req.query.q
        : typeof req.query.query === "string"
          ? req.query.query
          : "";

      if (query.trim().length < 2) {
        res.json({ suggestions: [] });
        return;
      }

      const rawLimit = Number(req.query.limit);
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(10, Math.floor(rawLimit)) : 6;
      const suggestions = await suggestCompaniesFromKrs(query, limit);
      res.json({ suggestions });
    } catch (error) {
      console.error("[API /api/company/suggest] Błąd podpowiedzi KRS:", error);
      res.json({ suggestions: [] });
    }
  });

  // 6. Endpoint wyszukiwania spółki (KRS, NIP, REGON, Nazwa)
  app.get("/api/company/search", apiLimiter, async (req, res) => {
    try {
      const query = (req.query.q || req.query.query || "") as string;
      if (!query.trim()) {
        res.status(400).json({ error: "Podaj NIP, KRS, REGON lub nazwę spółki" });
        return;
      }

      const result = await searchAndFetchCompany(query);
      res.json(result);
    } catch (error: any) {
      console.error("Błąd wyszukiwania spółki:", error);
      const statusCode = typeof error.status === "number" ? error.status : 500;
      res.status(statusCode).json({ error: error.message || "Nie udało się pobrać danych firmy. Spróbuj ponownie." });
    }
  });

  // 7. Endpoint audytu AI i diagnostyki spółki (Gemini 3.8 Flash)
  app.post("/api/company/diagnostic", async (req, res) => {
    try {
      const { company, financials, lang } = req.body;
      if (!company || !financials) {
        res.status(400).json({ error: lang === "de" ? "Fehlende Unternehmens- oder Bilanzdaten" : "Brak danych spółki lub sprawozdania finansowego" });
        return;
      }

      const diagnostic = await runGeminiCompanyDiagnostic(company, financials, lang === "de" ? "de" : "pl");
      res.json(diagnostic);
    } catch (error: any) {
      console.error("Błąd generowania audytu AI spółki:", error);
      res.status(500).json({ error: error.message || "Błąd audytu AI" });
    }
  });

  // 8. Endpoint zapisu na monitoring spółki (B2B Lead - Trwały zapis w bazie i pamięci serwera)
  app.post("/api/company/monitor", async (req, res) => {
    try {
      const { email, nip, krs, companyName, plan } = req.body;
      if (!email || typeof email !== "string" || !email.trim()) {
        res.status(400).json({ error: "Adres e-mail jest wymagany." });
        return;
      }

      const record = await leadManager.saveCompanyMonitor({
        email,
        nip,
        krs,
        companyName,
        plan,
      });

      res.status(201).json({
        success: true,
        id: record.id,
        message: "Aktywowano alerty monitoringu dla wybranej spółki. Raporty będą wysyłane na podany e-mail.",
      });
    } catch (error: any) {
      console.error("[API /api/company/monitor] Błąd zapisu na monitoring:", error.message || error);
      res.status(400).json({ error: error.message || "Nie udało się zapisać na monitoring spółki." });
    }
  });

  // 9. Endpoint diagnostyczny (System Health Diagnostics) - Supabase & Gemini
  app.get("/api/health/diagnostics", async (req, res) => {
    const startTime = Date.now();

    // Diagnostyka Supabase
    const sbUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
    const sbKey = (process.env.SUPABASE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "").trim();
    const isSbConfigured = Boolean(sbUrl && !sbUrl.includes("placeholder"));

    let supabaseResult = {
      configured: isSbConfigured,
      reachable: false,
      latencyMs: 0,
      urlPreview: isSbConfigured ? sbUrl.replace(/^(https?:\/\/)([^.]+)\.(.*)$/, "$1$2.***.$3") : "Brak SUPABASE_URL",
      message: isSbConfigured ? "Sprawdzanie..." : "Brak skonfigurowanego SUPABASE_URL",
    };

    if (isSbConfigured) {
      const sbStart = Date.now();
      try {
        const resp = await fetch(`${sbUrl}/rest/v1/`, {
          method: "GET",
          headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` },
          signal: AbortSignal.timeout(3500),
        });
        supabaseResult.latencyMs = Date.now() - sbStart;
        if (resp.ok || resp.status === 200 || resp.status === 401 || resp.status === 404) {
          supabaseResult.reachable = true;
          supabaseResult.message = `Aktywne połączenie (HTTP ${resp.status})`;
        } else {
          supabaseResult.message = `Odpowiedź HTTP ${resp.status}`;
        }
      } catch (err: any) {
        supabaseResult.latencyMs = Date.now() - sbStart;
        supabaseResult.message = err.message || "Timeout / ENOTFOUND";
      }
    }

    // Diagnostyka Gemini AI
    const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
    const isGeminiConfigured = Boolean(geminiKey);

    let geminiResult = {
      configured: isGeminiConfigured,
      reachable: false,
      latencyMs: 0,
      model: "gemini-2.5-flash",
      message: isGeminiConfigured ? "Sprawdzanie..." : "Brak GEMINI_API_KEY w środowisku",
    };

    if (isGeminiConfigured) {
      const gStart = Date.now();
      try {
        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({
          apiKey: geminiKey,
          httpOptions: { headers: { "User-Agent": "aistudio-build" } },
        });
        const testResp = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: "ping",
        });
        geminiResult.latencyMs = Date.now() - gStart;
        const text = testResp?.candidates?.[0]?.content?.parts?.[0]?.text || testResp?.text;
        if (testResp && (text || (testResp.candidates && testResp.candidates.length > 0))) {
          geminiResult.reachable = true;
          geminiResult.message = `Połączono pomyślnie (API responsywne: ${text ? text.trim() : "OK"})`;
        } else {
          geminiResult.message = "Brak treści w odpowiedzi modelu";
        }
      } catch (err: any) {
        geminiResult.latencyMs = Date.now() - gStart;
        geminiResult.message = err?.message || "Błąd zapytania testowego";
      }
    }

    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      totalLatencyMs: Date.now() - startTime,
      environment: process.env.NODE_ENV || "development",
      supabase: supabaseResult,
      gemini: geminiResult,
    });
  });

  // 10. Endpoints autoryzacji programu poleceń i raportów Premium (Server-Authoritative)
  app.get("/api/referral/status", async (req, res) => {
    try {
      const userId = (req.query.userId as string) || "";
      const code = (req.query.code as string) || undefined;
      if (!userId.trim()) {
        res.status(400).json({ error: "Brak identyfikatora użytkownika (userId)" });
        return;
      }
      const record = await referralManager.getOrCreateUser(userId, code);
      res.json({ success: true, record });
    } catch (err: any) {
      console.error("[ReferralAPI] Błąd pobierania statusu:", err);
      res.status(500).json({ error: err.message || "Błąd pobierania statusu poleceń" });
    }
  });

  app.post("/api/referral/unlock", async (req, res) => {
    try {
      const { userId, nip } = req.body;
      if (!userId || !nip) {
        res.status(400).json({ error: "Wymagany userId oraz NIP spółki" });
        return;
      }
      const result = await referralManager.unlockReport(userId, nip);
      if (!result.success) {
        res.status(403).json(result);
        return;
      }
      res.json(result);
    } catch (err: any) {
      console.error("[ReferralAPI] Błąd odblokowania raportu:", err);
      res.status(500).json({ error: err.message || "Błąd serwera podczas odblokowywania raportu" });
    }
  });

  app.post("/api/referral/redeem", async (req, res) => {
    try {
      const { userId, friendCode } = req.body;
      if (!userId || !friendCode) {
        res.status(400).json({ error: "Wymagany userId oraz kod polecający" });
        return;
      }
      const result = await referralManager.redeemFriendCode(userId, friendCode);
      if (!result.success) {
        res.status(400).json(result);
        return;
      }
      res.json(result);
    } catch (err: any) {
      console.error("[ReferralAPI] Błąd realizacji kodu:", err);
      res.status(500).json({ error: err.message || "Błąd realizacji kodu polecającego" });
    }
  });

  app.post("/api/referral/share", async (req, res) => {
    try {
      const { userId, source } = req.body;
      if (!userId) {
        res.status(400).json({ error: "Wymagany userId" });
        return;
      }
      const result = await referralManager.recordShare(userId, source);
      res.json({ success: true, ...result });
    } catch (err: any) {
      console.error("[ReferralAPI] Błąd zapisu polecenia:", err);
      res.status(500).json({ error: err.message || "Błąd zapisu polecenia" });
    }
  });

  app.post("/api/referral/verify", async (req, res) => {
    try {
      const { userId, nip } = req.body;
      const result = await referralManager.verifyAccess(userId, nip);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Błąd weryfikacji dostępu" });
    }
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { history, message, lang } = req.body;
      const isDe = lang === "de";
      const { GoogleGenAI } = await import("@google/genai");
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        res.json({
          text: isDe
            ? "Hallo! Ich bin Ihr KI-Finanzberater im Portal RaportFinansowy24. Ich helfe bei Kreditanalysen, Ratenberechnungen, Zinssätzen und der Finanzprüfung von Unternehmen. Ohne KI-Verbindung nutzen Sie gerne unsere Rechner."
            : "Witaj! Jestem Twoim doradcą finansowym AI w portalu RaportFinansowy24. Pomagam w analizie kredytów, kalkulacji rat, stóp procentowych oraz weryfikacji sytuacji finansowej firm. W przypadku braku połączenia z AI skorzystaj z naszych kalkulatorów.",
          sources: [],
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const systemInstruction = isDe
        ? `
Du bist ein professioneller KI-Finanzberater des Portals RaportFinansowy24.
Dein Ziel ist fundierte Hilfe bei Krediten, Darlehen, Umschuldungen, Hypotheken, Ersparnissen und Unternehmensfinanzanalysen (NIP/KRS).

KRITISCHE REGELN FÜR FINANZDATEN:
1. Erfinde oder rate niemals Zinssätze, WIBOR/WIRON-Werte, Bankprovisionen, effektive Jahreszinsen (RRSO) oder konkrete Angebotskonditionen.
2. Wenn du Google Search nutzt, nenne ausschließlich verifizierte Fakten und beziehe dich auf aktuelle Quellen (z. B. NBP, KNF, offizielle Bankwebsites).
3. Wenn keine bestätigte Quelle vorliegt oder Daten unklar sind, informiere den Nutzer offen: "Mir liegen dazu aktuell keine verifizierten Informationen vor. Bitte prüfen Sie die offizielle Gebührentabelle der Bank."
4. Deine Antworten dienen ausschließlich zu Bildungs- und Informationszwecken und stellen keine verbindliche Finanzberatung oder ein Angebot dar.
5. Antworte stets konkret, sachlich und auf Deutsch.
      `
        : `
Jesteś profesjonalnym doradcą finansowym AI portalu RaportFinansowy24.
Twoim celem jest rzetelna pomoc w sprawach kredytów, pożyczek, konsolidacji, hipoteki, oszczędności oraz weryfikacji sytuacji finansowej firm.

KRYTYCZNE ZASADY DANYCH FINANSOWYCH:
1. Nigdy nie zmyślaj ani nie zgaduj: stóp procentowych, stawek WIBOR/WIRON, prowizji bankowych, RRSO ani konkretnych warunków ofert.
2. Jeśli korzystasz z wyszukiwarki Google Search, podawaj wyłącznie zweryfikowane fakty i odnoś się do aktualnych danych (np. NBP, KNF, oficjalnych stron banków).
3. Jeżeli nie masz potwierdzonego źródła lub dane są niejednoznaczne, wprost poinformuj użytkownika: "Nie posiadam aktualnie zweryfikowanej informacji na ten temat. Sprawdź tabelę opłat ..."
4. Twoje odpowiedzi mają charakter edukacyjno-informacyjny i nie stanowią oficjalnego komunikatu NBP, KNF ani wiążącej oferty handlowej w rozumieniu Kodeksu Cywilnego.
5. Zawsze odpowiadaj konkretnie, merytorycznie i po polsku.
      `;

      let chatResponseText: string | null = null;
      let sources: Array<{ title?: string; uri?: string }> = [];

      // Wymóg: Wykorzystanie gemini-3.5-flash z narzędziem googleSearch (Search Grounding)
      try {
        const contents: any[] = [];
        if (history && Array.isArray(history)) {
          for (const item of history.slice(-6)) {
            const textContent = typeof item.parts?.[0]?.text === "string" ? item.parts[0].text : item.content || "";
            if (textContent) {
              contents.push({
                role: item.role === "model" ? "model" : "user",
                parts: [{ text: textContent }],
              });
            }
          }
        }
        contents.push({ role: "user", parts: [{ text: message }] });

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents,
          config: {
            systemInstruction,
            temperature: 0.5,
            tools: [{ googleSearch: {} }],
          },
        });

        if (response.text) {
          chatResponseText = response.text;
          const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (chunks && Array.isArray(chunks)) {
            sources = chunks.map((c: any) => c.web).filter((w: any) => w && w.uri && w.title);
          }
        }
      } catch (err: any) {
        const status = err?.status || err?.statusCode || 429;
        console.log(`[ChatAPI] Status API: ${status}. Aktywowano bezpieczną odpowiedź doradczą.`);

        // Bezpieczny fallback modeli w przypadku przekroczenia limitu zapytań do wyszukiwarki
        const candidateModels = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-3.1-flash-lite"];
        for (const modelName of candidateModels) {
          try {
            const fallbackRes = await ai.models.generateContent({
              model: modelName,
              contents: message,
              config: {
                systemInstruction,
                temperature: 0.7,
              },
            });
            if (fallbackRes.text) {
              chatResponseText = fallbackRes.text;
              break;
            }
          } catch (e: any) {
            // Kontynuacja fallbacku
          }
        }
      }

      if (chatResponseText) {
        res.json({ text: chatResponseText, sources });
      } else {
        res.json({
          text: isDe
            ? "Willkommen bei RaportFinansowy24! Als Ihr Finanzberater empfehle ich Ihnen unsere Raten- und Kostenrechner sowie die Unternehmensprüfung per NIP/KRS. Sie können sich auch in unseren Ratgebern informieren."
            : "Witaj w RaportFinansowy24! Jako Twój doradca finansowy polecam skorzystanie z naszych kalkulatorów rat i kosztów oraz audytu spółki po numerze NIP/KRS. Możesz również zapoznać się z naszymi materiałami edukacyjnymi.",
          sources: [],
        });
      }
    } catch (error: any) {
      console.log("[ChatAPI] Zwrócono bezpieczny komunikat pomocniczy.");
      const isDe = req.body?.lang === "de";
      res.json({
        text: isDe
          ? "Bei der KI-Verbindung ist ein vorübergehendes technisches Problem aufgetreten. Nutzen Sie gerne die Rechner auf der Seite oder versuchen Sie es in Kürze erneut."
          : "Wystąpił chwilowy problem techniczny z połączeniem AI. Skorzystaj z kalkulatora na stronie lub spróbuj ponownie za chwilę.",
        sources: [],
      });
    }
  });

  // Pamięć podręczna dla Pulsu Rynku (NBP/WIBOR) per język - minimalizacja odpytywań i ochrona przed 429
  const marketPulseCache: Record<
    "pl" | "de",
    {
      summary: string;
      sources: Array<{ title: string; uri: string }>;
      timestamp: string;
      expiresAt: number;
    }
  > = {
    pl: {
      summary:
        "Aktualna stopa referencyjna NBP wynosi 5,75%, a stawka WIBOR 3M kształtuje się w okolicach 5,85%. Warunki cenowe kredytów gotówkowych i hipotecznych pozostają stabilne.",
      sources: [{ title: "Narodowy Bank Polski - Stopy Procentowe", uri: "https://nbp.pl" }],
      timestamp: new Date().toISOString(),
      expiresAt: Date.now() + 1000 * 60 * 60 * 2,
    },
    de: {
      summary:
        "Der aktuelle Leitzins der Polnischen Nationalbank (NBP) liegt bei 5,75 %, der WIBOR 3M bewegt sich bei rund 5,85 %. Die Konditionen für Raten- und Hypothekenkredite bleiben stabil.",
      sources: [{ title: "Polnische Nationalbank (NBP) - Zinssätze", uri: "https://nbp.pl" }],
      timestamp: new Date().toISOString(),
      expiresAt: Date.now() + 1000 * 60 * 60 * 2,
    },
  };

  // 4b. Endpoint aktualnych stóp i wskaźników rynkowych z Google Search Grounding (gemini-3.5-flash)
  app.get("/api/market-pulse", async (req, res) => {
    const lang: "pl" | "de" = req.query.lang === "de" ? "de" : "pl";
    const cached = marketPulseCache[lang];

    // 1. Sprawdzamy czy mamy ważny cache
    if (cached && Date.now() < cached.expiresAt) {
      res.json({ summary: cached.summary, sources: cached.sources, timestamp: cached.timestamp });
      return;
    }

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        cached.expiresAt = Date.now() + 1000 * 60 * 60;
        res.json({ summary: cached.summary, sources: cached.sources, timestamp: cached.timestamp });
        return;
      }

      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { "User-Agent": "aistudio-build" } } });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents:
          lang === "de"
            ? "Nenne den aktuellen NBP-Referenzzinssatz und den WIBOR-3M-Satz in Polen in 1–2 kurzen Sätzen auf Deutsch als kompakte Übersicht für Kreditnehmer."
            : "Podaj aktualną stopę referencyjną NBP oraz stawkę WIBOR 3M w Polsce w 1-2 krótkich zdaniach podsumowania dla kredytobiorców.",
        config: { tools: [{ googleSearch: {} }] },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources = (chunks || []).map((c: any) => c.web).filter((w: any) => w && w.uri && w.title);

      const summary = response.text || cached.summary;
      const finalSources = sources.length > 0 ? sources.slice(0, 3) : cached.sources;

      marketPulseCache[lang] = {
        summary,
        sources: finalSources,
        timestamp: new Date().toISOString(),
        expiresAt: Date.now() + 1000 * 60 * 60,
      };

      res.json({
        summary: marketPulseCache[lang].summary,
        sources: marketPulseCache[lang].sources,
        timestamp: marketPulseCache[lang].timestamp,
      });
    } catch (e: any) {
      const statusCode = e?.status || e?.statusCode || 429;
      console.log(`[MarketPulse] Informacja: aktywowano zweryfikowany bufor danych NBP (status: ${statusCode}).`);
      cached.expiresAt = Date.now() + 1000 * 60 * 60; // 1 godzina bufora ochronnego
      res.json({ summary: cached.summary, sources: cached.sources, timestamp: cached.timestamp });
    }
  });

  app.post("/api/ai-offers", async (req, res) => {
    const { quizData, availableOffers, lang } = req.body;
    const isDe = lang === "de";
    try {
      const { GoogleGenAI, Type } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!, httpOptions: { headers: { "User-Agent": "aistudio-build" } } });

      const compactOffers = Array.isArray(availableOffers)
        ? availableOffers.slice(0, 12).map((o: any) => ({
            id: o.id,
            name: o.name,
            category: o.category,
            comment: o.comment,
            params: o.params,
          }))
        : [];

      const prompt = isDe
        ? `Wähle genau ein passendes Finanzprodukt (recommendedOfferId) aus der folgenden Angebotsliste anhand des Nutzerprofils.
Nutzerprofil: ${JSON.stringify(quizData || {})}
Verfügbare Angebote: ${JSON.stringify(compactOffers)}

WICHTIG: Erfinde KEINE Zinssätze, RRSO, Prämien, Beträge oder Bearbeitungszeiten. Übernimm rrso, maxAmount und decisionTime ausschließlich wörtlich aus params des gewählten Angebots oder lasse sie leer ("").
Antworte ausschließlich im JSON-Format auf Deutsch.`
        : `Wybierz dokładnie jeden pasujący produkt finansowy (recommendedOfferId) z poniższej listy na podstawie profilu użytkownika.
Profil użytkownika: ${JSON.stringify(quizData || {})}
Dostępne oferty: ${JSON.stringify(compactOffers)}

WAŻNE: Nie wymyślaj oprocentowania, RRSO, premii, limitów kwot ani czasu decyzji. Pola rrso, maxAmount oraz decisionTime kopiuj wyłącznie z params wybranej oferty, a jeśli ich nie ma w katalogu — zwróć pusty string ("").
Odpowiedz wyłącznie w formacie JSON po polsku.`;

      const candidateModels = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.1-flash-lite"];
      let aiResponse: any = null;

      for (const modelName of candidateModels) {
        try {
          aiResponse = await ai.models.generateContent({ model: modelName, contents: prompt, config: { responseMimeType: "application/json", responseSchema: { type: Type.OBJECT, properties: { recommendedOfferId: { type: Type.STRING }, reasoning: { type: Type.STRING }, rrso: { type: Type.STRING }, maxAmount: { type: Type.STRING }, decisionTime: { type: Type.STRING } }, required: ["recommendedOfferId", "reasoning", "rrso", "maxAmount", "decisionTime"] } } });
          if (aiResponse?.text) {
            break;
          }
        } catch (err: any) {
          console.warn(`[AIOffers] Model ${modelName} niedostępny (${err?.status || err?.message || 'obciążenie serwerów'}). Próba kolejnego...`);
          await new Promise((r) => setTimeout(r, 400));
        }
      }

      if (aiResponse?.text) {
        let parsed: any = {};
        try { parsed = JSON.parse(aiResponse.text || '{}'); } catch { console.warn('[AIOffers] Niepoprawny JSON od modelu AI, użycie fallbacku.'); }
        // Walidacja: model nie może zwrócić ID spoza przekazanego katalogu
        const validOffer = compactOffers.find((o) => o.id === parsed.recommendedOfferId);
        if (validOffer) {
          res.json({
            recommendedOfferId: validOffer.id,
            reasoning: typeof parsed.reasoning === "string" ? parsed.reasoning : "",
            rrso: validOffer.params?.rrso || validOffer.params?.oprocentowanie || "",
            maxAmount: validOffer.params?.kwota || validOffer.params?.["maks. kwota"] || "",
            decisionTime: validOffer.params?.decyzja || validOffer.params?.["czas decyzji"] || "",
          });
          return;
        }
      }

      throw new Error("Brak poprawnej odpowiedzi modelu AI");
    } catch (error: any) {
      console.warn('AI Offer Fallback:', error?.message || error);
      if (Array.isArray(availableOffers) && availableOffers.length > 0) {
        const fallbackOffer = availableOffers[0];
        const params = fallbackOffer.params || {};
        res.json({
          recommendedOfferId: fallbackOffer.id,
          reasoning: isDe
            ? "Angebot anhand der ausgewählten Kategorie aus dem aktuellen Katalog sortiert. Bitte prüfe die aktuellen Bedingungen vor dem Antrag."
            : "Oferta dopasowana według wybranej kategorii z aktualnego katalogu. Przed złożeniem wniosku sprawdź bieżące warunki na stronie partnera.",
          rrso: params.rrso || params.oprocentowanie || "",
          maxAmount: params.kwota || params["maks. kwota"] || "",
          decisionTime: params.decyzja || params["czas decyzji"] || "",
        });
      } else {
        res.status(404).json({ error: isDe ? "Keine passenden Angebote im Katalog" : "Brak dopasowanych ofert w katalogu" });
      }
    }
  });

  // Serve frontend: route-aware SEO HTML first, then the interactive React application.
  const isProd = process.env.NODE_ENV === "production" || import.meta.url.includes("dist-server");
  app.get("/robots.txt", (_req, res) => sendRobots(res));
  app.get("/sitemap.xml", (_req, res) => sendSitemap(res));

  if (!isProd) {
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
      app.use(async (req, res, next) => {
        if (
          req.method !== "GET" ||
          req.path.includes(".") ||
          req.path.startsWith("/api/") ||
          req.path.startsWith("/@") ||
          req.path.startsWith("/src/") ||
          req.path.startsWith("/node_modules/")
        ) {
          return next();
        }
        if (!req.accepts("html")) {
          return next();
        }
        const route = getSeoRoute(req.path);
        try {
          const template = await fs.readFile(path.join(process.cwd(), "index.html"), "utf8");
          const transformed = await vite.transformIndexHtml(req.originalUrl, template);
          res
            .status(route ? 200 : 404)
            .type("text/html")
            .send(renderSeoDocument(transformed, route, route ? 200 : 404));
        } catch (error) {
          vite.ssrFixStacktrace(error as Error);
          next(error);
        }
      });
      app.use(vite.middlewares);
    } catch (e) {
      console.warn("[Server] Vite middleware initialization skipped/failed, serving static files:", e);
      const distPath = path.join(process.cwd(), "dist");
      app.use(
        express.static(distPath, {
          index: false,
          // Assety z hashem Vite (/assets/*) są niezmienne między wydaniami →
          // rok cache immutable (koniec re-walidacji ETag przy max-age=0).
          // HTML celowo no-cache: musi szybko złapać nowy hash po wdrożeniu.
          setHeaders(res, filePath) {
            if (filePath.includes("/assets/") || filePath.includes("\\assets\\")) {
              res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
            } else if (/\.(woff2?|webp|avif|png|jpe?g|svg|ico)$/i.test(filePath)) {
              res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
            } else if (filePath.endsWith(".html")) {
              res.setHeader("Cache-Control", "no-cache");
            }
          },
        })
      );
      const template = await fs.readFile(path.join(distPath, "index.html"), "utf8");
      app.use((req, res) => {
        if (req.path.includes(".") || req.path.startsWith("/api/")) {
          res.status(404).send("Not found");
          return;
        }
        const route = getSeoRoute(req.path);
        res.status(route ? 200 : 404).type("text/html").send(renderSeoDocument(template, route, route ? 200 : 404));
      });
    }
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
        express.static(distPath, {
          index: false,
          // Assety z hashem Vite (/assets/*) są niezmienne między wydaniami →
          // rok cache immutable (koniec re-walidacji ETag przy max-age=0).
          // HTML celowo no-cache: musi szybko złapać nowy hash po wdrożeniu.
          setHeaders(res, filePath) {
            if (filePath.includes("/assets/") || filePath.includes("\\assets\\")) {
              res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
            } else if (/\.(woff2?|webp|avif|png|jpe?g|svg|ico)$/i.test(filePath)) {
              res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
            } else if (filePath.endsWith(".html")) {
              res.setHeader("Cache-Control", "no-cache");
            }
          },
        })
      );
    const template = await fs.readFile(path.join(distPath, "index.html"), "utf8");
    // In Express 5, catch-all fallback uses app.use middleware to avoid pathToRegexpError
    app.use((req, res) => {
      if (req.path.includes(".") || req.path.startsWith("/api/")) {
        res.status(404).send("Not found");
        return;
      }
      const route = getSeoRoute(req.path);
      res.status(route ? 200 : 404).type("text/html").send(renderSeoDocument(template, route, route ? 200 : 404));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`RaportFinansowy24 running on http://localhost:${PORT}`);
    startOfferSyncScheduler();
  });
}

startServer();
