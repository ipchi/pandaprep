# PandaPrep Local Ready

This archive contains the complete PandaPrep web project. All source files and
public assets are included; no `public/` files are omitted.

Requirements: Node.js 22.x.

```sh
npm ci
npm run build
npm start
```

Open `http://localhost:5173`.

The mobile artwork is available at `http://localhost:5173/Unknown.png` and is
included in the Netlify build as a public static asset. It is responsive in a
phone browser and does not depend on a filesystem path outside the project.

For development with hot reload:

```sh
npm run dev -- --port 5173
```

Do not open `index.html` directly with `file://`; the local server is required
for routing, audio, API fallback and service-worker assets.
