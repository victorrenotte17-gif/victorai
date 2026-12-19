# NexaAI

NexaAI is een desktopapp voor Windows, macOS en Linux met een donkere overlay-achtige interface. Met jouw eigen API-sleutel genereer je scripts en teksten via een OpenAI-compatibele `chat/completions`-API en afbeeldingen via `images/generations`.

## Functies

- Scripts en teksten genereren en kopiëren
- Afbeeldingen genereren, bekijken en opslaan
- API-base-URL, modellen en afbeeldingsformaat instellen
- API-sleutel lokaal opslaan met `safeStorage` van het besturingssysteem
- Lokale fallback met beperkte bestandsrechten als OS-versleuteling niet beschikbaar is

## Downloaden

Open de laatste GitHub-release en download de build voor jouw systeem:

- Windows: `.exe`-installer of `.zip`-versie
- macOS: `.dmg`-image
- Linux: `.AppImage`

Voor Windows kun je kiezen:

- de `.exe`-installer voor een traditionele installatie;
- de `.zip`-versie als de installer een tijdelijk-bestandfout geeft. Download en pak de ZIP uit en open daarna `NexaAI.exe`.

Open de app, ga naar **Instellingen** en vul je API-gegevens in. De API-sleutel wordt niet in de interface getoond en niet naar de repository gecommit.

## API-sleutel vereist

NexaAI bevat geen API-sleutel. Zonder een eigen API-sleutel kunnen scripts en afbeeldingen niet worden gegenereerd. Vul na het openen van de app onder **Instellingen** je API-URL, API-sleutel en modellen in. De API-provider kan kosten in rekening brengen.

## Mistral AI

Kies in **Instellingen** bij **AI-provider** de optie **Mistral AI**. De app vult `https://api.mistral.ai/v1` en `mistral-small-latest` in. Scripts werken via `chat/completions`; afbeeldingen werken via de ingebouwde `image_generation`-tool.

## Lokaal ontwikkelen

```bash
npm install
npm start
npm test
npm run dist
```

## API-gedrag

De app gebruikt de API-sleutel als Bearer-token. Kosten, limieten en beschikbaarheid hangen af van je API-provider; de app is niet automatisch unlimited of gratis.

## Releases

Push een tag zoals `v0.1.0` om de release-workflow te starten. De workflow test de app, bouwt voor Windows, macOS en Linux en uploadt de bestanden naar de GitHub-release.
