# Deployment notes

## Vercel static demo

The [public demo](https://embodied-handoff-perception.vercel.app/) serves the Vite
single-page app. The root `vercel.json` explicitly selects the Other preset
(`framework: null`) to override the project's former Services preset. It publishes
`frontend/dist` and rewrites client-side routes such as `/analyze` to `/index.html`.
The build has no FastAPI service, model weights or WebSocket server.

Set `VITE_STATIC_DEMO=true` at build time for this site. The demo timeline and
scenarios run in the browser. Selecting a clip uses a local object URL and skips
both the analysis upload and the stream connection. Browser MediaPipe may download
its code and model assets. If these are unavailable, the simulated overlay remains
available.

After a deployment, check that `/` and a direct visit to `/analyze` load the app.
The SPA fallback may serve HTML with status 200 at `/api/health` and
`/_/backend/api/health`. Only a valid JSON health response establishes API
availability. The static demo should make no `/api/*` or `/ws/stream` requests.

## Running the backend (local)

```bash
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# REST: http://127.0.0.1:8000/api/health   WS: ws://127.0.0.1:8000/ws/stream
```

Leave `VITE_STATIC_DEMO` unset for backend-enabled builds. With `npm run dev`, Vite
proxies `/api` and `/ws` to the local backend. Selecting a video also sends it to
`POST /api/analyze-video` in this mode. Failed requests and non-JSON responses
fall back to the built-in demo.

## Adding a real backend deployment (later)

The FastAPI app is a normal ASGI service and can be hosted on **Render / Railway / Fly.io**:

1. Deploy `backend/` (it ships a `Dockerfile`; `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
2. Point the frontend at it — set the API base (today `frontend/src/lib/api.ts` uses `/api`;
   add an env var like `VITE_API_BASE` and use it for REST + the WS URL).
3. Mind CORS (already `*` for the demo) and cost (keep it small / scale-to-zero).
4. Only after that is live should any "backend online" claim appear in the UI/README.

Until then the honest framing stands: **demo-mode + browser MediaPipe on the live site;
FastAPI + trained baselines run locally.**
