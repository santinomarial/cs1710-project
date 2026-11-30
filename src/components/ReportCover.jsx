import { employerDistribution, employers, number } from "../data";
import hospitalPhoto from "../assets/photos/rochester-general-hospital.jpg";
import CoverGuess from "./CoverGuess";
import StoryPrimer from "./StoryPrimer";
import "./ReportCover.css";

export default function ReportCover() {
  const { total } = employerDistribution;
  const hospital = employers.find(row => row.employer_key === "ROCHESTER GENERAL HOSPITAL" && row.fiscal_year === total.fiscal_year);
  return <div className="cover-scroll">
    <div className="cover-backdrop">
      <img src={hospitalPhoto} width="1500" height="586" fetchPriority="high" alt="Rochester General Hospital and its critical care center in Rochester, New York."/>
    </div>
    <div className="cover-story">
    <header className="photo-cover">
      <div className="photo-cover-copy">
        <h1>Who sponsors<br/>beyond <em>Big Tech?</em></h1>
        <p>Rochester General Hospital had {number(hospital.initial_approvals)} new H-1B work-visa petitions approved in fiscal {total.fiscal_year}. It was one of {number(total.population_employers)} employers that sponsored skilled foreign workers that year. Along the way, follow three kinds of sponsor the debate overlooks: a hospital, a university and a carmaker.</p>
        <div className="cover-actions">
          <a href="#atlas">Start with the students <span aria-hidden="true">↓</span></a>
          <a className="cover-secondary" href="#employers">Skip to the sponsors →</a>
        </div>
        <p className="cover-meta">About 15 minutes · 4 parts · 12 interactive views</p>
      </div>
      <span className="thread-tag cover-thread">Sponsor 1 of 3 · a hospital</span>
      <p className="cover-credit">Rochester General Hospital, New York · 2021<br/><a href="https://commons.wikimedia.org/wiki/File:RochesterGeneralHospital.png">Photo by Tpierce09</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Cropped view</p>
    </header>
    <StoryPrimer />
    <CoverGuess />
    </div>
  </div>;
}
