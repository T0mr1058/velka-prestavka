# Velká přestávka

Interaktivní preventivní simulátor pro výuku primární prevence. Žáci hrají na mobilu, učitel sleduje třídu na projektoru.

## Spuštění ve třídě (stejná Wi-Fi)

    npm install
    npm run dev

Učitel: http://localhost:5173/ucitel. Žáci naskenují QR kód z dashboardu. Kontrola: `npm test`.

## Online (Render.com)

V repozitáři je `render.yaml`. Na render.com: **New → Blueprint**, vyberte tento repozitář a zadejte `TEACHER_PASSWORD`
(heslo pro zakládání místností; žáci ho nepotřebují). Adresa bude `https://<název>.onrender.com`, QR kód se vygeneruje sám.

Free plán po 15 minutách nečinnosti usne: před hodinou otevřete stránku dřív (první načtení trvá asi minutu).
Místnosti jsou jen v paměti serveru, takže se při uspání nebo novém nasazení smažou.

Ručně kdekoli s Node 20+: `npm ci && npm run build && TEACHER_PASSWORD=… npm start` (port v `PORT`).

## Struktura

- `src/data/defaultScenario.json`: veškerý herní obsah (lokace, postavy, dialogy, důsledky, otázky do kruhu)
- `src/engine/`: herní logika, validace scénáře a 2D rozvržení školy, bez obsahu
- `src/components/`: rozhraní žáka (2D škola, rozhovory, tělocvik) a učitele (dashboard, promítání)
- `server/`: Express + Socket.io, místnosti v paměti
