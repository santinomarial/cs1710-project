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
import Restart from "./Restart";

const STORE = "adp-viewed";
const readViewed = () => {
  try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch { return []; }
};
const introSeen = () => {
  try { return sessionStorage.getItem("adp-intro") === "1"; } catch { return false; }
};
const routeFromHash = () => {
  const id = window.location.hash.replace(/^#\/?/, "");
  return byId[id] || id === "finale" || id === "sources" ? id : "home";
};

export default function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [viewed, setViewed] = useState(readViewed);
  const [scanning, setScanning] = useState(null);
  const [instant, setInstant] = useState(introSeen);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const on = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navigate = useCallback((to) => {
    // The title animation plays once per visit; after that the home page appears settled.
    setInstant(true);
    try { sessionStorage.setItem("adp-intro", "1"); } catch { /* storage unavailable */ }
    window.location.hash = to === "home" ? "/" : `/${to}`;
    setRoute(to);
  }, []);

  // Start over: forget opened passports and replay the opening animation.
  const restart = useCallback(() => {
    try {
      localStorage.removeItem(STORE);
      sessionStorage.removeItem("adp-intro");
    } catch { /* storage unavailable */ }
    setViewed([]);
    setScanning(null);
    setInstant(false);
    setRun((r) => r + 1);
    window.location.hash = "/";
    setRoute("home");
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
    // Santino's story is the one the project presents: it always ends with a single button
    // straight to the final record. Aaryan and Marco route to the next unopened passport.
    const straightToFinale = person.id === "santino";
    const next = straightToFinale ? null : nextAfter(person.id);
    const nav = {
      nextLabel: next ? `Next passport · ${next.name}` : "The final record",
      next: () => navigate(next ? "home" : "finale"),
      home: () => navigate("home"),
      only: straightToFinale,
    };
    return <Story key={person.id} person={person} nav={nav} onExit={() => navigate("home")} onRestart={restart} />;
  }
  if (route === "finale") return <Finale onHome={() => navigate("home")} onSources={() => navigate("sources")} onRestart={restart} />;
  if (route === "sources") return <Sources onBack={() => navigate(viewed.length === 3 ? "finale" : "home")} onRestart={restart} />;

  const nextUp = people.find((p) => !viewed.includes(p.id));
  const allDone = viewed.length === people.length;
  return (
    <main key={run} className={`home ${instant ? "instant" : ""}`}>
      <header className="home-top">
        <span className="label">CS1710 · 2026</span>
        <span className="hud-right">
          <span className="label"><b>{viewed.length}</b> of 3 passports viewed</span>
          <Restart onRestart={restart} />
        </span>
      </header>
      <div className="home-main">
        <div className="home-title">
          <h1 className="title-anim" aria-label="American Dream? Pending">
            <span className="t-q" aria-hidden="true"><span className="slash-flash" /><span className="q-text">American Dream?</span><span className="slash" /></span>
            <span className="t-p" aria-hidden="true">
              <span className="dot">.</span><span className="dot">.</span><span className="dot">.</span>{" "}
              {[..."pending"].map((ch, i) => <span key={i} className="pl" style={{ "--i": i }}>{ch}</span>)}
            </span>
          </h1>
          <p>
            Follow 3 international students who want to contribute in the country they were told is the land of
            opportunity. Their stories follow real visa rules and draw on public records.
          </p>
          <div className="home-cue-top">
            <span className="try">{allDone ? "All 3 viewed · see the final record below" : viewed.length ? `Now open ${nextUp.name}'s passport` : "Click a passport to begin"}</span>
          </div>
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
        <span className="home-cue"><i /><span className="label">{allDone ? "All 3 stories viewed" : `${3 - viewed.length} ${3 - viewed.length === 1 ? "story" : "stories"} to go`}</span></span>
        {allDone
          ? <button type="button" className="btn solid pulse" onClick={() => navigate("finale")}>The final record →</button>
          : <button type="button" className="label" onClick={() => navigate("sources")}>Sources & data</button>}
      </footer>
    </main>
  );
}

function Story({ person, nav, onExit, onRestart }) {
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
          <span className="hud-right">
            <span className="label"><b>{String(i + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</span>
            <Restart onRestart={onRestart} />
          </span>
        </div>
      )}
    />
  );
}

const SHARE_TEXT = "American Dream, Pending: 3 international students, 1 H-1B lottery. Who gets to stay?";
function Share() {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${window.location.pathname}`;
  const copy = () => {
    navigator.clipboard?.writeText(url).then(() => setCopied(true), () => setCopied(false));
  };
  const share = () => {
    if (navigator.share) navigator.share({ title: "American Dream, Pending", text: SHARE_TEXT, url }).catch(() => {});
    else copy();
  };
  const enc = encodeURIComponent;
  return (
    <div className="share">
      <div className="share-row">
        <button type="button" className="btn solid pulse" onClick={share}>Share this story ↗</button>
        <button type="button" className="btn" onClick={copy}>{copied ? "Link copied ✓" : "Copy link"}</button>
      </div>
      <div className="share-row">
        <a className="btn" href={`mailto:?subject=${enc("American Dream, Pending")}&body=${enc(`${SHARE_TEXT}\n\n${url}`)}`}>Email</a>
        <a className="btn" href={`https://twitter.com/intent/tweet?text=${enc(SHARE_TEXT)}&url=${enc(url)}`} target="_blank" rel="noreferrer">Post on X</a>
        <a className="btn" href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`} target="_blank" rel="noreferrer">LinkedIn</a>
        <a className="btn" href="https://www.house.gov/representatives/find-your-representative" target="_blank" rel="noreferrer">Find your representative ↗</a>
      </div>
    </div>
  );
}

const NOT = lotteryTotals.registrations - lotteryTotals.selected;
function Finale({ onHome, onSources, onRestart }) {
  const pages = [
    { key: "seasons", render: () => (
      <div className="finale-copy">
        <span className="date">FY2021 – FY2026</span>
        <h2 className="headline">6 lottery seasons</h2>
        <p className="label plate">Every dot is 100 H-1B registrations</p>
      </div>
    ) },
    { key: "selected", render: () => (
      <div className="finale-copy">
        <p className="stat sig">{fmt(lotteryTotals.selected)}</p>
        <h2 className="headline">were selected</h2>
      </div>
    ) },
    { key: "not", render: () => (
      <div className="finale-copy">
        <p className="stat alarm">{fmt(NOT)}</p>
        <h2 className="headline">were not</h2>
        <p className="label plate">Registrations, not people. Before FY2025 1 person could be entered by several employers</p>
      </div>
    ) },
    { key: "three", render: () => (
      <div className="finale-copy">
        <h2 className="headline">3 graduates<br /><span className="soft">1 stayed</span></h2>
      </div>
    ) },
    { key: "weights", render: (active) => (
      <VizPage date="March 2026 · FY2027 lottery" title="Higher wage levels got more entries"
        sub="Marco was already back in Italy. In the next draw, USCIS gave each worker 1 to 4 entries based on the wage offered for their occupation and location."
        source={<><a href={weighted.url}>Federal Register, H-1B weighted selection rule (90 FR 60864)</a>. Salaries: BLS OEWS May 2025, approximate.</>}>
        <Weights active={active} />
      </VizPage>
    ) },
    { key: "asks", render: (active) => active && (
      <div className="finale-copy">
        <span className="date">What would change this</span>
        <ol className="asks">
          <li><span>01</span>Give every graduate the same time to find work, STEM or not</li>
          <li><span>02</span>Let a laid-off worker keep looking for longer than 60 days</li>
          <li><span>03</span>Stop leaving a U.S.-trained graduate's future to a random draw</li>
        </ol>
      </div>
    ) },
    { key: "close", render: () => (
      <div className="finale-copy">
        <h2 className="headline">Aaryan, Santino and Marco are part of a much bigger story</h2>
        <p className="line dim">They are composites. The numbers are not. Send this to someone who writes the rules</p>
        <Share />
        <div className="end-actions">
          <button type="button" className="btn" onClick={onSources}>Sources & data</button>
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
      backdrop={(i) => (pages[i].key === "weights" ? null : <Flood stage={i} />)}
      top={(i, n) => (
        <div className="hud-top">
          <button type="button" className="hud-exit label" onClick={onHome}>← Passports</button>
          <span className="hud-route label"><b>The final record</b></span>
          <span className="hud-right">
            <span className="label"><b>{String(i + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}</span>
            <Restart onRestart={onRestart} />
          </span>
        </div>
      )}
    />
  );
}
