# Study Notes

An Angular study portal for the Markdown notes in this repository. It includes a searchable library, subject filters, responsive navigation, and a formatted reading view.

## Run locally

From this directory:

```bash
npm install
npm start
```

Open the local URL printed by Angular CLI (normally `http://localhost:4200/`). The `prestart` script scans the repository's 12 subject folders and generates `public/notes.json` before the server starts.

## Production build

```bash
npm run build
```

The `prebuild` script regenerates the note index before Angular creates the production site in `dist/`. Deploy the contents of that build directory to a static host configured to serve the app's `index.html` for the root route.

The generated `public/notes.json` is intentionally ignored by Git; it is rebuilt from the Markdown source files whenever the app starts or builds.
