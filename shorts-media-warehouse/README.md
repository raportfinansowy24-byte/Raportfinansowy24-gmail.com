# Shorts Media Warehouse (9:16 -> Telegram -> Google Drive)

Samodzielna aplikacja do codziennego zbierania surowych materiałów reklamowych (loga banków, bannery, grafiki hero, `og:image`, zrzuty stron) ze wszystkich 15 kategorii portalu **RaportFinansowy24**, przesyłania ich na **Telegrama** do szybkiej selekcji (`Wyrzuć` / `Zostaw`) oraz automatycznego wgrywania zaakceptowanych plików w tle do folderu **Google Drive** (`10XLTEtkBiJzynNXAvUPqSIb6ZzUr6Bch`).

> **Zakres celowy:** Agent obsługuje wyłącznie oficjalne zasoby ofert finansowych. Dobór zewnętrznych klipów wideo / B-roll pozostaje całkowicie manualny po Twojej stronie.

---

## Uruchomienie w 3 krokach

### 1. Telegram Bot (akceptacja paczek na telefonie)
1. Utwórz bota u `@BotFather` i skopiuj `TELEGRAM_BOT_TOKEN`.
2. Sprawdź swoje `TELEGRAM_CHAT_ID` (np. przez `@userinfobot`).
3. Po wdrożeniu aplikacji zarejestruj webhook (z ustawionym `TELEGRAM_WEBHOOK_SECRET`):
   ```bash
   curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url":"https://<TWOJA_DOMENA>/api/telegram/webhook","secret_token":"<TELEGRAM_WEBHOOK_SECRET>"}'
   ```

### 2. Google Service Account (automatyczny zapis w tle na Google Drive)
1. W Google Cloud Console utwórz konto serwisowe (**Service Account**) i wygeneruj klucz JSON.
2. Skopiuj `client_email` do `GOOGLE_SERVICE_ACCOUNT_EMAIL` oraz `private_key` do `GOOGLE_PRIVATE_KEY`.
3. Otwórz folder docelowy na Google Drive (`10XLTEtkBiJzynNXAvUPqSIb6ZzUr6Bch`) i kliknij **Udostępnij**, dodając adres `GOOGLE_SERVICE_ACCOUNT_EMAIL` z rolą **Edytor**.

### 3. Harmonogram 12:00 PL (GitHub Actions)
1. Przenieś zawartość katalogu `shorts-media-warehouse` do nowego repozytorium GitHub.
2. W ustawieniach repozytorium (**Settings -> Secrets and variables -> Actions**) dodaj:
   - `WAREHOUSE_APP_URL` — publiczny adres wdrożonej aplikacji
   - `CRON_SECRET` — identyczny z wartością `CRON_SECRET` w środowisku aplikacji
3. Workflow `.github/workflows/daily-1200-collect.yml` będzie wybudzał aplikację codziennie o **12:00 czasu polskiego** (uwzględniając zmianę CET/CEST).

---

## Lokalne uruchomienie i testy

```bash
npm install
cp .env.example .env
npm run dev
```

Sprawdzenie typów, testów i kompilacji produkcyjnej:

```bash
npm run lint
npm test
npm run build
```
