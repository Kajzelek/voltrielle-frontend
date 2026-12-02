# Voltrielle Frontend

React and TypeScript web app for finding EV chargers, viewing their locations on a map, and managing charging reservations. The app also shows Great Britain generation mix and a lower-carbon charging window forecast.

## Requirements

- Node.js 22 or later
- npm
- The [Voltrielle backend](https://github.com/Kajzelek/voltrielle-backend) running locally for charger, reservation, and energy data

## Run locally

Install dependencies and start the development server:

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:8080` by default.

For deployment, set `VITE_API_BASE_URL` to the backend's public origin, without a trailing slash or `/api` suffix. Set it in the frontend host before building the app.

## Map configuration

The map uses Mapbox. Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Set `VITE_MAPBOX_ACCESS_TOKEN` in `.env` to your public Mapbox token and restart Vite. `.env` is ignored by Git and should not be committed.

Without a token, the charger list and other app features remain available; the map displays a setup message.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
