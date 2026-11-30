import { useCallback, useEffect, useMemo, useState } from "react";
import Deck from "./Deck";
import Passport from "./Passport";
import Flood from "./viz/Flood";
import Weights from "./viz/Weights";
import { people, byId } from "./people";
import { storyPages, VizPage } from "./stories";
import { lotteryTotals, weighted, USCIS_REGISTRATION } from "./facts";
import { fmt } from "./canvas";
import Sources from "./Sources";

const STORE = "adp-viewed";
const readViewed = () => {
  try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; }
};
const routeFromHash = () => {
  const id = window.location.hash.replace(/^#\/?/, "");
  return byId[id] || id === "finale" || id === "sources" ? id : "home";
};

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [viewed, setViewed] = useState(readViewed);
  const [scanning, setScanning] = useState(null);

  useEffect(() => {
    const on = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navigate = useCallback((to) => {
    window.location.hash = to === "home" ? "/" : `/${to}`;
    setRoute(to);
  }, []);

  const markViewed = useCallback((id) => {
    setViewed((v) => {
      const next = v.includes(id) ? v : [...v, id];
      try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  }, []);

  const nextAfter = (id) => {
    const start = people.findIndex((p) => p.id === id);
    for (let k = 1; k <= people.length; k += 1) {
      const p = people[(start + k) % people.length];
      if (!viewed.includes(p.id) && p.id !== id) return p;
    }
    return null;
  };

  const open = (id) => {
    setScanning(id);
    setTimeout(() => { setScanning(null); markViewed(id); navigate(id); }, 780);
  };

  if (byId[route]) {
    const person = byId[route];
    const next = nextAfter(person.id);
    const nav = {
      nextLabel: next ? `Next passport · ${next.name}` : "The final record",
      next: () => navigate(next ? "home" : "finale"),
      home: () => navigate("home"),
    };
    return <Story key={person.id} person={person} nav={nav} onExit={() => navigate("home")} />;
  }
  if (route === "finale") return <Finale onHome={() => navigate("home")} onSources={() => navigate("sources")} />;
  if (route === "sources") return <Sources onBack={() => navigate(viewed.length === 3 ? "finale" : "home")} />;

  const nextUp = people.find((p) => !viewed.includes(p.id));
  const allDone = viewed.length === people.length;
  return (
    <main className="home">
      <header className="home-top">
        <span className="label">CS1710 · 2026</span>
        <span className="label"><b>{String(viewed.length).padStart(2, "0")}</b> / 03 viewed</span>
      </header>
      <div className="home-main">
        <div className="home-title">
          <h1>American Dream, <em>pending</em></h1>
          <p>
            Three international graduates want to work, pay taxes and build lives in the country they were told
            is the land of opportunity. Aaryan, Santino and Marco are composites. Their stories follow real visa
            rules and draw on public records.
          </p>
        </div>
        <div className="passports">
          {people.map((p, i) => (
            <Passport
              key={p.id}
              person={p}
              index={i}
              done={viewed.includes(p.id)}
              next={!allDone && nextUp?.id === p.id && viewed.length > 0}
              scanning={scanning === p.id}
              onOpen={() => open(p.id)}
            />
          ))}
        </div>
      </div>
      <footer className="home-foot">
        <span className="home-cue"><i /><span className="label">{allDone ? "All three viewed" : viewed.length ? `Open ${nextUp.name}'s passport` : "Open a passport"}</span></span>
        {allDone
          ? <button type="button" className="btn solid" onClick={() => navigate("finale")}>The final record →</button>
          : <button type="button" className="label" onClick={() => navigate("sources")}>Sources & data</button>}
      </footer>
    </main>
  );
}

function Story({ person, nav, onExit }) {
  const pages = useMemo(() => storyPages(person, nav), [person, nav]);
  return (
    <Deck
      label={`${person.name}'s story`}
      pages={pages}
      onExit={onExit}
      top={(i, n) => (
        <div className="hud-top">
          <button type="button" className="hud-exit label" onClick={onExit}>← Passports</button>
          <span className="hud-route label"><b>{person.name}</b> · {person.born}, {person.country}</span>
          <span className="label"><b>{String(i + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</span>
        </div>
      )}
    />
  );
}

const NOT = lotteryTotals.registrations - lotteryTotals.selected;
function Finale({ onHome, onSources }) {
  const pages = [
    { key: "seasons", render: () => (
      <div className="finale-copy">
        <span className="date">FY2021 – FY2026</span>
        <h2 className="headline">Six lottery seasons.</h2>
        <p className="label">Every dot is 100 H-1B registrations</p>
      </div>
    ) },
    { key: "selected", render: () => (
      <div className="finale-copy">
        <p className="stat sig">{fmt(lotteryTotals.selected)}</p>
        <h2 className="headline">were selected.</h2>
      </div>
    ) },
    { key: "not", render: () => (
      <div className="finale-copy">
        <p className="stat alarm">{fmt(NOT)}</p>
        <h2 className="headline">were not.</h2>
        <p className="label">Registrations, not people. Before FY2025 one person could be entered by several employers.</p>
      </div>
    ) },
    { key: "three", render: () => (
      <div className="finale-copy">
        <h2 className="headline">Three graduates. <em>One stayed.</em></h2>
      </div>
    ) },
    { key: "weights", render: (active) => (
      <VizPage date="March 2026 · FY2027 lottery" title="Higher wage levels got more entries."
        sub="Marco was already back in Italy. In the next draw, USCIS gave each worker one to four entries based on the wage offered for their occupation and location."
        source={<a href={weighted.url}>Federal Register, H-1B weighted selection rule (90 FR 60864)</a>}>
        <Weights active={active} />
      </VizPage>
    ) },
    { key: "asks", render: () => (
      <div className="finale-copy">
        <span className="date">What would change this</span>
        <ol className="asks">
          <li><span>01</span>Give every graduate the same time to find work, STEM or not.</li>
          <li><span>02</span>Let a laid-off worker keep looking for longer than 60 days.</li>
          <li><span>03</span>Stop leaving a U.S.-trained graduate's future to a random draw.</li>
        </ol>
      </div>
    ) },
    { key: "close", render: () => (
      <div className="finale-copy">
        <h2 className="headline">Aaryan, Santino and Marco are composites.<br /><em>The numbers are not.</em></h2>
        <div className="end-actions">
          <button type="button" className="btn solid" onClick={onSources}>Sources & data</button>
          <button type="button" className="btn" onClick={onHome}>Passports</button>
        </div>
        <p className="src"><a href={USCIS_REGISTRATION}>USCIS, H-1B Electronic Registration Process</a></p>
      </div>
    ) },
  ];
  return (
    <Deck
      label="The final record"
      pages={pages}
      onExit={onHome}
      backdrop={(i) => pages[i].key === "weights" ? null : <Flood stage={i} />}
      top={(i, n) => (
        <div className="hud-top">
          <button type="button" className="hud-exit label" onClick={onHome}>← Passports</button>
          <span className="hud-route label"><b>The final record</b></span>
          <span className="label"><b>{String(i + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</span>
        </div>
      )}
    />
  );
}
