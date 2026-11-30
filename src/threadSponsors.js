// The three sponsors the story follows, all from the same source (USCIS Employer Data Hub, FY2025),
// so the opening, the chapter tags and the closing card always show the same employers and numbers.
// tests/thread-sponsors.test.js checks every figure against data/processed/uscis_fy2025_employers.csv.
export const threadSource = "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub";
export const threadSponsors = [
  { kind: "a hospital", name: "Rochester General Hospital", sector: "Health care", approvals: 121,
    id: "8286a4cc68e48003ac56bdd9db2dc2bf9e19aaa8355ff587b2b134f085c402bb" },
  { kind: "a university", name: "Arizona State University", sector: "Higher education", approvals: 96,
    id: "b762645ec84d8efc3f6f9c80b4cf363254d443b1744ee3ef73fe113e86b66575" },
  { kind: "a carmaker", name: "Ford Motor Company", sector: "Manufacturing", approvals: 97,
    id: "224be3b3b04d18d40ec393b3b68238670fb0314bc84e1d9ecd13148e6b965917" },
];
export const [hospital, university, carmaker] = threadSponsors;

// The five companies most often meant by "Big Tech", summed over every USCIS employer group
// whose name starts with theirs (Amazon files under several). Checked in tests/thread-sponsors.test.js.
export const bigTech = { names: "Amazon, Google, Microsoft, Meta and Apple", groups: 16, approvals: 9465, share: 8.2 };

// Who each sponsor hires, from the Department of Labor's Labor Condition Application (LCA)
// disclosure data, as indexed by h1bdata.info (employer search, year 2025 = LCAs submitted in
// calendar 2025). An LCA is filed before a petition, for new hires and renewals alike, so these
// counts are not the USCIS approvals above. Figures read from the pages on 30 November 2026.
export const lcaSource = { label: "U.S. Department of Labor LCA disclosure data, via h1bdata.info", url: "https://h1bdata.info/" };
export const threadJobs = {
  "Rochester General Hospital": {
    url: "https://h1bdata.info/index.php?em=Rochester+General+Hospital&job=&city=&year=2025",
    filings: 96, median: 88920,
    jobs: [["Registered nurses", 24, 79040], ["Hospitalist physicians", 23, 230000], ["Physician fellows", 13, 88000]],
    rules: "Nurses and doctors, paid very differently: a median $79,040 for nurses, $230,000 for hospitalists. Nurses qualify for H-1B mainly in senior roles that require a degree, like the “Registered Nurse IV” title here. The new lottery weighs each offer against the usual pay for that job in that area, not in dollars, so a well-paid nurse can rank as high as a well-paid doctor. Hospitals affiliated with a university are exempt from the cap, and the USCIS data does not say whether this one is.",
  },
  "Arizona State University": {
    url: "https://h1bdata.info/index.php?em=Arizona+State+University&job=&city=&year=2025",
    filings: 210, median: 75445,
    jobs: [["Assistant professors", 51, 105000], ["Postdoctoral scholars", 38, 63120], ["Assistant teaching professors", 25, 67000]],
    rules: "Faculty and researchers, mostly paid under $100,000. Universities are exempt from the cap, so the wage-weighted lottery does not decide these hires.",
  },
  "Ford Motor Company": {
    url: "https://h1bdata.info/index.php?em=Ford+Motor+Company&job=&city=&year=2025",
    filings: 928, median: 127878,
    jobs: [["Software engineers", 71, 132350], ["Full-stack data engineers", 50, 136804], ["Platform software engineers", 42, 144535]],
    rules: "Software and data engineers, at a median of about $128,000. Ford is subject to the cap, so its first-time H-1B hires go through the wage-weighted lottery, as a tech company’s do.",
  },
};
