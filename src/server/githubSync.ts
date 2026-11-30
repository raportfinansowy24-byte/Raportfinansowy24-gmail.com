import { Request, Response } from 'express';

export interface GitHubPrEvent {
  id: string;
  prNumber: number;
  title: string;
  author: string;
  sourceAi?: string;
  branch: string;
  action: 'opened' | 'synchronize' | 'closed' | 'merged' | 'manual_sync';
  timestamp: string;
  filesChanged?: string[];
  summary?: string;
  url?: string;
}

class GitHubSyncManager {
  private prEvents: GitHubPrEvent[] = [];
  private lastSyncTimestamp: string = new Date().toISOString();
  private connectedAiClients: Array<{ name: string; connectedAt: string }> = [];

  constructor() {
    // Przykładowe początkowe zdarzenie bazowe
    this.prEvents.push({
      id: "sync-init-01",
      prNumber: 42,
      title: "Sync: Aktualizacja silnika afiliacyjnego i stawek RRSO",
      author: "AI-Bridge / GitHub Actions",
      sourceAi: "Claude / AI Studio",
      branch: "main",
      action: "merged",
      timestamp: new Date().toISOString(),
      filesChanged: ["src/components/MortgageSimulator.tsx", "src/server/router.ts", "server.ts"],
      summary: "Zabezpieczenie routingu i odnośników w nowej karcie oraz integracja stawek bankowych"
    });
  }

  public registerPrEvent(event: Omit<GitHubPrEvent, 'id' | 'timestamp'>): GitHubPrEvent {
    const fullEvent: GitHubPrEvent = {
      ...event,
      id: `pr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString()
    };
    this.prEvents.unshift(fullEvent);
    if (this.prEvents.length > 30) {
      this.prEvents.pop();
    }
    this.lastSyncTimestamp = fullEvent.timestamp;
    return fullEvent;
  }

  public getSyncStatus(limit = 10) {
    return {
      status: "active",
      lastSyncTimestamp: this.lastSyncTimestamp,
      totalEvents: this.prEvents.length,
      recentPrEvents: this.prEvents.slice(0, limit),
      mcpEndpoint: "/api/mcp",
      githubWebhookEndpoint: "/api/sync/github-webhook",
      suggestedBranchStrategy: {
        aiStudioBranch: "main (lub feature/ai-studio)",
        claudeBranch: "feature/claude-improvements",
        manusBranch: "feature/manus-automations"
      }
    };
  }

  public registerClient(name: string) {
    this.connectedAiClients.push({
      name,
      connectedAt: new Date().toISOString()
    });
    if (this.connectedAiClients.length > 20) {
      this.connectedAiClients.shift();
    }
  }
}

export const githubSyncManager = new GitHubSyncManager();

/**
 * Endpoint odbierający webhooki z GitHuba (np. GitHub Actions, bot PR)
 */
export async function handleGitHubWebhook(req: Request, res: Response) {
  try {
    const eventType = req.headers['x-github-event'] as string;
    const payload = req.body || {};

    if (!payload || Object.keys(payload).length === 0) {
      res.status(400).json({ error: "Brak zawartości payloadu webhooka" });
      return;
    }

    // Obsługa zdarzenia Pull Request
    if (eventType === 'pull_request' || payload.pull_request) {
      const pr = payload.pull_request;
      const author = pr.user?.login || "nieznany-bot";
      
      // Detekcja źródła AI na podstawie nazwy autora/brancha/opisu
      let detectedAi = "GitHub Developer";
      const checkText = `${author} ${pr.title} ${pr.body || ''}`.toLowerCase();
      if (checkText.includes("claude")) detectedAi = "Claude (Anthropic)";
      else if (checkText.includes("manus")) detectedAi = "Manus AI";
      else if (checkText.includes("chatgpt") || checkText.includes("gpt")) detectedAi = "ChatGPT (OpenAI)";
      else if (checkText.includes("dependabot")) detectedAi = "Dependabot";
      else if (checkText.includes("action") || checkText.includes("bot")) detectedAi = "GitHub Actions Bot";

      const recorded = githubSyncManager.registerPrEvent({
        prNumber: pr.number || 1,
        title: pr.title || "Bez tytułu",
        author,
        sourceAi: detectedAi,
        branch: pr.head?.ref || "feature",
        action: (payload.action as any) || "opened",
        url: pr.html_url || undefined,
        summary: pr.body ? pr.body.slice(0, 300) : "Brak opisu PR"
      });

      console.log(`[GitHubSync] Zarejestrowano PR #${recorded.prNumber} od ${detectedAi} (${author})`);
      res.status(200).json({ success: true, message: "Zdarzenie PR zarejestrowane w AI Bridge", event: recorded });
      return;
    }

    // Obsługa zdarzenia Push
    if (eventType === 'push' || payload.commits) {
      const commits = payload.commits || [];
      const branch = (payload.ref || "").replace("refs/heads/", "");
      const author = payload.pusher?.name || commits[0]?.author?.name || "Git Pusher";

      const recorded = githubSyncManager.registerPrEvent({
        prNumber: 0,
        title: commits[0]?.message || `Push do gałęzi ${branch}`,
        author,
        sourceAi: "Push z GitHuba",
        branch,
        action: "synchronize",
        summary: `Zaktualizowano repozytorium (${commits.length} commitów)`
      });

      res.status(200).json({ success: true, message: "Zdarzenie push zarejestrowane", event: recorded });
      return;
    }

    // Domyślna rejestracja innego zdarzenia
    res.status(200).json({ success: true, message: "Webhook odebrany (inne zdarzenie)" });
  } catch (error: any) {
    console.error("[GitHubSync] Błąd obsługi webhooka:", error);
    res.status(500).json({ error: "Błąd serwera podczas przetwarzania webhooka GitHuba" });
  }
}

/**
 * Zwraca aktualny stan synchronizacji dla frontendu i zewnętrznych AI
 */
export function handleGetSyncStatus(req: Request, res: Response) {
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
  res.json(githubSyncManager.getSyncStatus(limit));
}

/**
 * Umożliwia ręczne zarejestrowanie PR-a lub podsumowania diffa z innej AI bezpośrednio z interfejsu
 */
export function handleManualPrRegistration(req: Request, res: Response) {
  const { title, author, sourceAi, branch, filesChanged, summary } = req.body || {};

  if (!title || typeof title !== 'string') {
    res.status(400).json({ error: "Wymagany jest tytuł PR lub nazwa zmiany" });
    return;
  }

  const recorded = githubSyncManager.registerPrEvent({
    prNumber: Math.floor(Math.random() * 900) + 100,
    title: title.trim(),
    author: (author || "Moja Druga AI").trim(),
    sourceAi: sourceAi || "Claude / Manus / ChatGPT",
    branch: (branch || "feature-ai").trim(),
    action: "manual_sync",
    filesChanged: Array.isArray(filesChanged) ? filesChanged : undefined,
    summary: summary ? summary.trim() : undefined
  });

  res.status(201).json({ success: true, event: recorded });
}
