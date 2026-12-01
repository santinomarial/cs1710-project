# American Dream, Pending

Follow Aaryan, Santino and Marco, three composite graduates who studied in Boston, through the US work visa system. Each passport opens a different story. The final chapter places their outcomes alongside six years of H-1B lottery registrations. [Open the website](https://santinomarial.github.io/cs1710-project/)

## Run locally

Use Node.js 22.12 or later and npm. The repository includes the processed data. From the folder containing `package.json`, run

```sh
npm ci
npm run dev
```

Open the address Vite prints, usually [the local homepage](http://127.0.0.1:5173/cs1710-project/). Keep the terminal open while using the site. Press Ctrl+C to stop the server.

## How the site fits together

| Part | Implementation |
| --- | --- |
| Entry point | `index.html` loads `src/main.jsx`. React DOM mounts the React app there. The same file imports the site stylesheet and the Instrument Serif and JetBrains Mono fonts from Fontsource. |
| Passports and routes | In `src/app/`, `people.js` defines the graduates. `Passport.jsx` renders each passport using `Portrait.jsx`. Selecting one changes the URL hash, which `App.jsx` uses to open the graduate’s story. |
| Story pages | `stories.jsx` orders the text, illustrated scenes from `scenes.jsx`, and charts for each graduate. `Deck.jsx` displays one page at a time and handles wheel, swipe and keyboard navigation. |
| Visualisations | In `src/app/viz/`, `Corona.jsx` uses D3 to scale the wage chart and `Galaxy.jsx` uses D3 to pack employer circles. `Globe.jsx` converts country boundaries from `world-atlas` with `topojson-client` and projects them with D3. These views share the drawing and resizing code in `canvas.js`. |
| Figures and downloads | `src/app/data.js` reads wage and employer tables from `data/processed/` with D3 and `src/wages.js`. `facts.js` supplies cited lottery figures and visa rules. `Sources.jsx` lists the references and links to all 21 processed CSVs. |

## Build and test

`npm run build` uses Vite and its React plugin to create the production site in `dist/`. Run `npm run test:deployment` to check asset paths and compare the 21 built CSVs with their originals. Run `npm run preview` to serve that build locally.

`npm run test:charts` runs the JavaScript tests for chart data and story figures. To include the Python data tests, use Python 3.12 and run the following from the project folder on macOS or Linux.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm test
```

To regenerate the tables, run `npm run data:clean` in the same environment. This calls `scripts/pipeline.py`, which uses openpyxl to read Excel workbooks and pdfplumber to extract tables from PDFs. The data guide lists the source files and explains how to reproduce the wage figures. [Data guide](data/README.md)
