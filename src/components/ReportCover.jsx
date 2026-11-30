import { employerDistribution, number } from "../data";
import hospitalPhoto from "../assets/photos/rochester-general-hospital.jpg";
import CoverGuess from "./CoverGuess";
import { hospital, threadSponsors } from "../threadSponsors";
import StoryPrimer from "./StoryPrimer";
import "./ReportCover.css";

export default function ReportCover() {
  const { total } = employerDistribution;
  return <div className="cover-scroll">
    <div className="cover-backdrop">
      <img src={hospitalPhoto} width="1500" height="586" fetchPriority="high" alt="Rochester General Hospital and its critical care center in Rochester, New York."/>
    </div>
    <div className="cover-story">
    <header className="photo-cover">
      <div className="photo-cover-copy">
        <h1>Who sponsors<br/>beyond <em>Big Tech?</em></h1>
        <p>Rochester General Hospital, in upstate New York, had {number(hospital.approvals)} new H-1B work-visa petitions approved in fiscal {total.fiscal_year}. Most of its filings with the Labor Department were for nurses and doctors. It was one of {number(total.population_employers)} employers that sponsored skilled foreign workers that year. Along the way, follow three sponsors the debate overlooks, a hospital, a university and a carmaker. Each had {Math.min(...threadSponsors.map(d => d.approvals))} to {Math.max(...threadSponsors.map(d => d.approvals))} petitions approved; more than 99% of sponsors had fewer.</p>
        <div className="cover-actions">
          <a href="#atlas">Start with the students <span aria-hidden="true">↓</span></a>
          <a className="cover-secondary" href="#employers">Skip to the sponsors →</a>
        </div>
        <p className="cover-meta">About 15 minutes · 3 parts</p>
      </div>
      <span className="thread-tag cover-thread">Sponsor 1 of 3 · a hospital</span>
      <p className="cover-credit">Rochester General Hospital, New York · 2021<br/><a href="https://commons.wikimedia.org/wiki/File:RochesterGeneralHospital.png">Photo by Tpierce09</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Cropped view</p>
    </header>
    <StoryPrimer />
    <CoverGuess />
    </div>
  </div>;
}
