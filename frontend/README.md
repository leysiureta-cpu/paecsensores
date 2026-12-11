# PAEC — frontend

React + Vite dashboard for the Laravel hydraulic monitoring API.

## Run locally

1. Start Laravel at `http://127.0.0.1:8000`.
2. Set `VITE_API_BASE_URL=http://127.0.0.1:8000/api` in `.env`.
3. Run `npm install` once, then `npm run dev -- --host localhost`.
4. Open the Vite URL using `localhost` (not `127.0.0.1`) so it matches the backend's default CORS origin.

The API base URL is centralized in `src/services/api.js`. Do not put backend URLs in pages or components.

## Data integration

The shared Axios client and reusable requests are in `src/services/`:

- `GET /estado` — Laravel and database connectivity.
- `GET /mediciones/ultima` — latest measurement per sensor.
- `GET /mediciones` — filtered and paginated history.
- `GET /mediciones/estadisticas` — per-sensor aggregates.
- `GET /mediciones/graficas` — chart series.
- `GET /alertas` — active sensor catalog, latest measurement, configured range, and evaluated status.
- `PUT /sensores/{sensor}/rango-alerta` — create or update a sensor's range in `rangos_alerta`.

Dashboard current readings and Alertas refresh every five seconds. Requests are sequential per query, abort when the page unmounts, and report connection/server errors instead of replacing them with sample measurements. History and statistics load when opened or their filters change.

The dashboard contains four independent Recharts series. Choose the last 24 hours, 7 days, 30 days, or a custom date period, then submit to reload the series. Historical charts do not poll. Test measurements are excluded by default; enabling the test filter plots them separately and identifies them in tooltips.

`GET /alertas` reads only values already stored in MySQL. The Alertas page lets an operator enter team-approved limits and an optional warning margin; fields start blank if no range exists. Values are validated by Laravel and saved with the existing table, without migrations or invented physical limits. Green means inside the range, yellow means within the configured warning margin, and red means outside it. Test readings are identified and never evaluated.

The range update route does not have authentication because this project has no user-authentication flow yet. Keep the API on a trusted local network until access control is added; CORS is not authentication. The frontend itself does not write measurements or change the schema.

## Checks

```sh
npm run lint
npm run build
```
