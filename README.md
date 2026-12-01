# American Dream, Pending

Aaryan, Santino, and Marco all studied in Boston. Open their passports to follow three composite graduates through the U.S. work visa system. Each story pairs an illustrative decision or outcome with public data. The final chapter puts the three stories alongside six years of H-1B lottery registrations. [Published website](https://santinomarial.github.io/cs1710-project/)

## Run the website

Use Node.js 22.12 or later. From the folder containing `package.json`, run

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, including `/cs1710-project/`. The processed data and fonts are bundled with the app. To build and verify the production site, run

```sh
npm run build
npm run test:deployment
npm run preview
```

## Find the implementation

- `src/app/App.jsx` handles the passport selection, story routes, and final chapter.
- `src/app/people.js` and `src/app/stories.jsx` define the graduates and their story pages.
- `src/app/Deck.jsx` handles swipes, wheel gestures, and keyboard navigation.
- `src/app/viz/` contains the interactive visualizations. `src/app/facts.js` records sources for figures used in the stories.
- `src/app/Sources.jsx` presents the methods, source links, and 21 downloadable CSVs. The data guide explains how to reproduce the tables. [Data guide](data/README.md)

## Run the tests

The frontend tests run with `npm run test:charts`. For the full suite, install the Python dependencies in a virtual environment first.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm test
```

The GitHub Pages workflow runs the tests, builds the site, checks the production assets, and publishes `dist/` on pushes to `main`.
