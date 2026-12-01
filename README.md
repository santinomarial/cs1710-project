# American Dream, Pending

Follow Aaryan, Santino and Marco, three composite graduates who studied in Boston, through the US work visa system. Each passport opens a different story. The final chapter places their outcomes alongside six years of H-1B lottery registrations. [Open the website](https://santinomarial.github.io/cs1710-project/)

## Run locally

Use Node.js 22.12 or later and npm. The repository includes the processed data. From the folder containing `package.json`, run

```sh
npm ci
npm run dev
```

Open the address Vite prints, usually [the local homepage](http://127.0.0.1:5173/cs1710-project/). Keep the terminal open while using the site. Press Ctrl+C to stop the server.

## Libraries and tools

| Package | How the project uses it |
| --- | --- |
| `react`, `react-dom` | React renders the passports, story pages and charts. React DOM mounts the app in [src/main.jsx](src/main.jsx). |
| `d3` | Parses CSV data, scales the marks in the [wage chart](src/app/viz/Corona.jsx), packs circles in the [employer chart](src/app/viz/Galaxy.jsx) and projects the globe. |
| `world-atlas`, `topojson-client` | The first supplies country boundaries as TopoJSON. The second converts them to geographic features for [Santino’s globe](src/app/viz/Globe.jsx). |
| `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono` | Supply the two typefaces imported in [src/main.jsx](src/main.jsx) and bundled with the site. |
| `vite`, `@vitejs/plugin-react` | Vite serves the local site and produces the GitHub Pages build. Its React plugin enables Fast Refresh when editing components. [Build configuration](vite.config.js) |
| `openpyxl` | Reads Excel workbooks for the [data pipeline](scripts/pipeline.py) and [wage calculations](scripts/wages.py). |
| `pdfplumber` | Extracts employer and petition tables from the NFAP and ICE reports. [NFAP extraction](scripts/pipeline.py) · [ICE extraction](scripts/ice.py) |

Exact versions are pinned in [package.json](package.json) for JavaScript and [requirements.txt](requirements.txt) for Python.

## How the site fits together

- **Passports and navigation.** [App.jsx](src/app/App.jsx) uses the URL hash to select a graduate, the final chapter or the sources page. Each [passport](src/app/Passport.jsx) displays a profile from [people.js](src/app/people.js).
- **Story pages.** [stories.jsx](src/app/stories.jsx) orders each graduate’s text, [illustrated scenes](src/app/scenes.jsx) and [visualisations](src/app/viz/). [Deck.jsx](src/app/Deck.jsx) displays one page at a time and handles wheel, swipe and keyboard navigation.
- **Figures and downloads.** [data.js](src/app/data.js) loads the processed wage and employer tables. [facts.js](src/app/facts.js) supplies cited lottery figures and visa rules. [Sources.jsx](src/app/Sources.jsx) presents the references and links to all 21 processed CSVs.

## Build and test

`npm run build` uses Vite and its React plugin to create the production site in `dist/`. Run `npm run test:deployment` to check asset paths and compare the 21 built CSVs with their originals. Run `npm run preview` to serve that build locally.

`npm run test:charts` runs the JavaScript tests for chart data and story figures. To include the Python data tests, use Python 3.12 and run the following from the project folder on macOS or Linux.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm test
```

To regenerate the tables, run `npm run data:clean` in the same environment. The data guide lists the source files and explains how to reproduce the wage figures. [Data guide](data/README.md)
