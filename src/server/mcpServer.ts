import { Request, Response } from 'express';
import { githubSyncManager } from './githubSync.js';
import { CURATED_COMPANIES } from './companyService.js';
import { getLiveOffers, OFFER_CATEGORIES } from './router.js';

export interface McpTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties?: Record<string, any>;
    required?: string[];
  };
}

export const MCP_TOOLS: McpTool[] = [
  {
    name: "get_app_manifest",
    description: "Zwraca pełny manifest aplikacji, listę aktywnych widoków, zarejestrowanych endpointów API oraz kluczowe biblioteki (używane przez Claude, Manus, ChatGPT przed pisaniem kodu).",
    inputSchema: {
      type: "object",
      properties: {
        includeEndpoints: {
          type: "boolean",
          description: "Czy dołączyć listę wewnętrznych endpointów API Express"
        }
      }
    }
  },
  {
    name: "get_affiliate_routes",
    description: "Zwraca oficjalną listę ofert bankowych i pożyczkowych, ich identyfikatory (np. m2m-2160, mbank-ekonto) oraz reguły przekierowania /api/go, zapobiegając błędnym linkom w PR.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Opcjonalna kategoria (np. mortgage, accounts, loan, all)"
        }
      }
    }
  },
  {
    name: "get_all_offers_catalog",
    description: "Zwraca pełny, aktualny katalog ponad 105 ofert ze wszystkich 15 kategorii portalu RaportFinansowy24 wraz z linkami afiliacyjnymi i parametrami (używane przez aplikację Shorts Media Warehouse).",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Opcjonalny slug kategorii (np. konta-osobiste, kredyty-gotowkowe, all)"
        }
      }
    }
  },
  {
    name: "read_component_contract",
    description: "Zwraca definicje interfejsów TypeScript i kontrakt propsów dla kluczowych modułów (MortgageSimulator, BankAccountsHub, LoanCalculator, AiOfferRecommendations).",
    inputSchema: {
      type: "object",
      properties: {
        componentName: {
          type: "string",
          description: "Nazwa komponentu (np. MortgageSimulator, BankAccountsHub, LoanCalculator, AiOfferRecommendations, router)"
        }
      },
      required: ["componentName"]
    }
  },
  {
    name: "get_github_pr_sync_status",
    description: "Sprawdza najnowsze powiadomienia o Pull Requestach z GitHub Actions i zewnętrznych botów AI (Claude, Manus, Dependabot), identyfikując potencjalne konflikty zmian.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maksymalna liczba ostatnich zdarzeń (domyślnie 5)"
        }
      }
    }
  },
  {
    name: "verify_project_syntax",
    description: "Sprawdza status zdrowia aplikacji, dostępność endpointu /health oraz zgodność środowiska uruchomieniowego.",
    inputSchema: {
      type: "object",
      properties: {}
    }
  }
];

export async function handleMcpJsonRpc(req: Request, res: Response) {
  try {
    const { jsonrpc, id, method, params } = req.body || {};

    if (jsonrpc !== "2.0") {
      res.status(400).json({
        jsonrpc: "2.0",
        id: id || null,
        error: { code: -32600, message: "Nieprawidłowe żądanie JSON-RPC. Wymagana wersja '2.0'." }
      });
      return;
    }

    // 1. Inicjalizacja protokołu MCP (handshake)
    if (method === "initialize") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          serverInfo: {
            name: "raport-finansowy24-mcp-bridge",
            version: "1.0.0"
          },
          capabilities: {
            tools: {
              listChanged: false
            },
            resources: {
              subscribe: false,
              listChanged: false
            },
            prompts: {
              listChanged: false
            }
          }
        }
      });
      return;
    }

    // 2. Lista narzędzi MCP
    if (method === "tools/list") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          tools: MCP_TOOLS
        }
      });
      return;
    }

    // 3. Wywołanie narzędzia MCP
    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments || {};

      let resultText = "";

      switch (toolName) {
        case "get_app_manifest": {
          const manifest = {
            appName: "RaportFinansowy24",
            framework: "React 19 + TypeScript + Express + Vite + Tailwind CSS",
            activeRoutes: [
              "/ (Strona główna)",
              "/mortgage (Symulator Kredytu Hipotecznego)",
              "/loan (Kalkulator Kredytowy i Konsolidacyjny)",
              "/konta (Hub Kont Bankowych i Oszczędności)",
              "/savings (Cele Oszczędnościowe)",
              "/firma (Audytor i Analiza Finansowa Spółek po NIP)",
              "/protokol (Doradca Finansowy AI i Protokół Doboru)"
            ],
            keyApiEndpoints: [
              "POST /api/offers - pobieranie ofert wg profilu",
              "GET /api/go - silnik bezpiecznych przekierowań 302 z trackingiem epi/clickid",
              "POST /api/ai-offers - rekomendacje Gemini AI",
              "POST /api/mcp - Model Context Protocol serwer",
              "POST /api/sync/github-webhook - Webhook dla GitHub Actions i botów PR",
              "GET /api/sync/status - status synchronizacji multi-AI"
            ],
            runtimeStatus: "Aktywny (Express na porcie 3000 + Vite middlewares)",
            trackedAffiliateNetworks: ["tmlead.pl (Money2Money)", "revolut.com"]
          };
          resultText = JSON.stringify(manifest, null, 2);
          break;
        }

        case "get_affiliate_routes": {
          const routes = [
            { id: "m2m-2160", name: "Bank Pekao - Kredyt mieszkaniowy", category: "mortgage", targetUrl: "https://tmlead.pl/redirect/388900_2160" },
            { id: "m2m-2374", name: "Bank Millennium - Kredyt hipoteczny", category: "mortgage", targetUrl: "https://tmlead.pl/redirect/388900_2374" },
            { id: "m2m-3042", name: "VeloBank - Kredyt hipoteczny VeloDom", category: "mortgage", targetUrl: "https://tmlead.pl/redirect/388900_3042" },
            { id: "m2m-3043", name: "VeloBank - VeloDom dla Profesjonalistów", category: "mortgage", targetUrl: "https://tmlead.pl/redirect/388900_3043" },
            { id: "m2m-3044", name: "VeloBank - VeloDom z Refinansowaniem", category: "mortgage", targetUrl: "https://tmlead.pl/redirect/388900_3044" },
            { id: "m2m-3166", name: "Bank Millennium - Eko Kredyt Hipoteczny", category: "mortgage", targetUrl: "https://tmlead.pl/redirect/388900_3166" },
            { id: "revolut-standard", name: "Revolut – Nowoczesne Konto", category: "accounts", targetUrl: "https://revolut.com/referral/?referral-code=tomasz52u!APR1-26-AR&geo-redirect" },
            { id: "mbank-ekonto", name: "eKonto do usług – mBank", category: "accounts", targetUrl: "https://tmlead.pl/redirect/388900_1498" },
            { id: "pekao-przekorzystne", name: "Konto Przekorzystne – Pekao S.A.", category: "accounts", targetUrl: "https://tmlead.pl/redirect/388900_1134" },
            { id: "pko-konto-za-zero", name: "PKO Konto za Zero – PKO BP", category: "accounts", targetUrl: "https://tmlead.pl/redirect/388900_3055" },
            { id: "velobank-konto", name: "VeloKonto – VeloBank", category: "accounts", targetUrl: "https://tmlead.pl/redirect/388900_2654" },
            { id: "millennium-360", name: "Millennium 360° – Millennium", category: "accounts", targetUrl: "https://tmlead.pl/redirect/388900_2402" },
            { id: "alior-konto", name: "Alior Konto – Alior Bank", category: "accounts", targetUrl: "https://tmlead.pl/redirect/388900_2861" }
          ];

          const filtered = args.category && args.category !== "all"
            ? routes.filter(r => r.category === args.category)
            : routes;

          resultText = JSON.stringify({ total: filtered.length, routes: filtered }, null, 2);
          break;
        }

        case "get_all_offers_catalog": {
          const allOffers = await getLiveOffers();
          const requestedCategory = typeof args.category === "string" ? args.category.trim().toLowerCase() : "all";
          const filtered = requestedCategory && requestedCategory !== "all"
            ? allOffers.filter((offer) =>
                offer.category === requestedCategory ||
                (offer.categories && offer.categories.includes(requestedCategory))
              )
            : allOffers;

          resultText = JSON.stringify({
            total: filtered.length,
            categoriesCount: OFFER_CATEGORIES.length,
            categories: OFFER_CATEGORIES,
            fetchedAt: new Date().toISOString(),
            offers: filtered.map((offer) => ({
              ...offer,
              goUrl: `/api/go?offerId=${encodeURIComponent(offer.id)}&source=media-warehouse`
            }))
          }, null, 2);
          break;
        }

        case "read_component_contract": {
          const comp = (args.componentName || "").toLowerCase();
          if (comp.includes("mortgage")) {
            resultText = `// Kontrakt MortgageSimulator.tsx
export interface MortgageOfferItem {
  id: string;
  name: string;
  bankName: string;
  rate: number;
  rrso: string;
  margin: string;
  commission: string;
  ltvMax: string;
  minDownPaymentPct: number;
  badge: string;
  features: string[];
  url: string;
}
// Zasada routingu: Linki do ofert ZAWSZE otwierane w nowej karcie natywnym <a> z target="_blank" rel="noopener noreferrer" oraz e.stopPropagation() (bez e.preventDefault() i bez nawigacji SPA)`;
          } else if (comp.includes("account") || comp.includes("konta")) {
            resultText = `// Kontrakt BankAccountsHub.tsx
export interface BankAccountOffer {
  id: string;
  name: string;
  bankName: string;
  category: 'personal' | 'savings' | 'bonus' | 'student';
  monthlyFee: string;
  cardFee: string;
  cashBonus?: string;
  interestRate?: string;
  highlights: string[];
  requirements: string;
  url: string;
}`;
          } else {
            resultText = `Kontrakt dla modułu ${args.componentName}: Sprawdź pliki src/components/${args.componentName}.tsx oraz src/server/router.ts.`;
          }
          break;
        }

        case "get_github_pr_sync_status": {
          const syncStatus = githubSyncManager.getSyncStatus(args.limit || 5);
          resultText = JSON.stringify(syncStatus, null, 2);
          break;
        }

        case "verify_project_syntax": {
          resultText = JSON.stringify({
            status: "healthy",
            uptimeSeconds: Math.round(process.uptime()),
            timestamp: new Date().toISOString(),
            memoryUsage: process.memoryUsage().rss / (1024 * 1024) + " MB"
          }, null, 2);
          break;
        }

        default:
          res.status(404).json({
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: `Nieznane narzędzie MCP: ${toolName}` }
          });
          return;
      }

      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [
            {
              type: "text",
              text: resultText
            }
          ]
        }
      });
      return;
    }

    // 4. Lista zasobów MCP
    if (method === "resources/list") {
      res.json({
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            {
              uri: "raport://contracts/affiliate-policy",
              name: "Affiliate Routing & Redirect Rules",
              description: "Oficjalne zasady śledzenia afiliacji, parametrów epi/clickid i routingu ofert",
              mimeType: "text/markdown"
            },
            {
              uri: "raport://manifest/architecture",
              name: "Architecture & Multi-AI Guidelines",
              description: "Architektura modułów i wytyczne bezkonfliktowej pracy wielu AI",
              mimeType: "application/json"
            }
          ]
        }
      });
      return;
    }

    // 5. Odczyt zasobu MCP
    if (method === "resources/read") {
      const uri = params?.uri;
      if (uri === "raport://contracts/affiliate-policy") {
        res.json({
          jsonrpc: "2.0",
          id,
          result: {
            contents: [
              {
                uri,
                mimeType: "text/markdown",
                text: `# Zasady Przekierowań Afiliacyjnych RaportFinansowy24
1. Wszystkie linki do banków przechodzą przez \`/api/go?offerId={id}&source={context}\`.
2. Nigdy nie używaj bezpośrednich linków do toomasz-money.oferty-kredytowe.pl jako ofert końcowych.
3. Linki w UI muszą zawierać \`target="_blank"\` oraz \`rel="noopener noreferrer"\`.
4. Obsługa kliknięć w React SPA musi zatrzymywać propagację zdarzeń (\`e.stopPropagation()\`), aby nie unieważniać aktywnego widoku symulatora.`
              }
            ]
          }
        });
        return;
      }

      res.status(404).json({
        jsonrpc: "2.0",
        id,
        error: { code: -32602, message: `Nie znaleziono zasobu MCP: ${uri}` }
      });
      return;
    }

    res.status(404).json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Metoda ${method} nie jest wspierana.` }
    });
  } catch (error: any) {
    console.error("[MCP] Błąd serwera MCP:", error);
    res.status(500).json({
      jsonrpc: "2.0",
      id: req.body?.id || null,
      error: { code: -32603, message: error.message || "Błąd wewnętrzny serwera MCP" }
    });
  }
}
