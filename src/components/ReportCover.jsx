import { employerDistribution, employers, number } from "../data";
import hospitalPhoto from "../assets/photos/rochester-general-hospital.jpg";
import "./ReportCover.css";

export default function ReportCover() {
  const { total, bins } = employerDistribution;
  const single = bins[0];
  const hospital = employers.find(row => row.employer_key === "ROCHESTER GENERAL HOSPITAL" && row.fiscal_year === total.fiscal_year);
  return <div className="cover-scroll">
    <div className="cover-backdrop">
      <img src={hospitalPhoto} width="1500" height="586" fetchPriority="high" alt="Rochester General Hospital and its critical care center in Rochester, New York."/>
    </div>
    <div className="cover-story">
    <header className="photo-cover">
      <div className="photo-cover-copy">
        <h1>Who sponsors<br/>beyond <em>Big Tech?</em></h1>
        <p>Rochester General Hospital received {number(hospital.initial_approvals)} initial H-1B approvals in FY{total.fiscal_year}. Across the country, most named employer groups received just one.</p>
        <div className="cover-actions">
          <a href="#atlas">Start with the students <span aria-hidden="true">↓</span></a>
          <a className="cover-secondary" href="#employers">Skip to the sponsors →</a>
        </div>
      </div>
      <p className="cover-credit">Rochester General Hospital, New York · 2021<br/><a href="https://commons.wikimedia.org/wiki/File:RochesterGeneralHospital.png">Photo by Tpierce09</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Cropped view</p>
    </header>
    <section className="cover-finding" aria-label="Employers with one initial approval">
      <div className="finding-title"><h2>One approval each</h2><a href={total.source_url}>USCIS Employer Data Hub · FY{total.fiscal_year} ↗</a></div>
      <div><strong>{single.employer_share_percent.toFixed(1)}%</strong><p>of the {number(total.population_employers)} named employer groups with an initial approval</p></div>
      <div><strong>{single.approval_share_percent.toFixed(1)}%</strong><p>of the {number(total.population_initial_approvals)} initial petitions approved for those groups</p></div>
    </section>
    </div>
  </div>;
}
