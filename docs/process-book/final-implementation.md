# Final Implementation

Paste-ready section for the process book (Google Doc), written in the same structure as the "Prototype V1: First Implementation" chapter. Figures are in this folder. The detailed design notes for individual changes are in `final-additions.md`.

CS1710 Data Visualization · Fall 2026
Project: Beyond the usual names: International talent in America
Live website: https://santinomarial.github.io/cs1710-project/
Source code: https://github.com/santinomarial/cs1710-project
Team contributions: *[team to fill in]*

---

## Our goal and data story

Our question is whether H-1B sponsorship is concentrated among a few large technology employers. Our audience is policymakers, with university administrators as a secondary audience.

The final site follows the path an international student can take:

1. study on an F-1 visa
2. work after graduation on Optional Practical Training (OPT)
3. be sponsored by an employer for an H-1B visa

Part 1 covers the students, Part 2 the sponsors, Part 3 the employers that appear on both the OPT and H-1B lists, and Part 4 what the evidence means for policy.

The central finding is unchanged from Prototype V1, but it is now shown rather than stated. In FY2025, 29,350 named employer groups had at least one initial H-1B approval, and 62.5% of them had exactly one. Those single-approval employers account for only 16.0% of the 114,798 approvals. **Sponsorship reaches very many employers, while approvals concentrate in fewer, larger ones.** We make no claim that the data traces individuals from OPT to H-1B or predicts the effect of any policy.

## What changed since the prototypes

- **Two drafted views are now implemented.** Draft B (the FY2025 petitioner-state map) and Draft C (international students by field of study) were "not yet implemented" in Prototype V1. Both are now interactive D3 views.
- **The wage comparison (Draft A) is no longer shown as a chart.** We still could not obtain Department of Labor filings and BLS wages for the same period. The site now presents it as an open question, with links to both sources, rather than a placeholder chart.
- **Four views are new:**
  - a state-by-state map of where international students study
  - a monthly OPT series
  - a "dot field" that shows every sponsor as a dot
  - a closing "your state" view
- **The story structure was rebuilt for readers new to the topic.** See "Website structure and storytelling" below.

## Data pipeline

The site uses seven public sources:

| Source | What it provides |
| --- | --- |
| IIE Open Doors | Enrollment, OPT participation, academic level and field of study, 1998/99–2024/25 |
| IIE Open Doors state tables (via ERIC) | International students by host state, 2014/15–2024/25 |
| ICE SEVIS records, published by the Institute for Progress | Monthly OPT authorizations, October 2005–September 2022 |
| ICE SEVIS | Top 200 OPT and STEM OPT employers, calendar 2024 |
| USCIS H-1B Employer Data Hub | FY2025 export, 62,415 records |
| NFAP | FY2025 analysis of USCIS data |
| U.S. Census Bureau | Cartographic boundary files for the maps |

Python scripts turn these into 19 cleaned CSVs, about 120,000 rows in all. Every CSV can be downloaded from the site's Sources section.

Original files are archived with SHA-256 checksums. Missing values stay missing; none are filled in. The FY2025 state aggregation reconciles to the national total: 114,396 approvals map to the 50 states and D.C., 385 to territories, and 23 are blank or unmapped, for 114,804.

**Tests.** 32 Python data tests and 29 front-end tests pass, and the production build succeeds. A deployment check confirms that every asset and download URL resolves under the published base path.

## Functional D3 visualizations

| # | View | Technique and interaction |
| --- | --- | --- |
| 1 | Guess, then reveal (cover) | The reader predicts two shares before seeing them. The reveal shows their guess against the answer. |
| 2 | Where international students study | A proportional-symbol map by academic year with a linked trend line. On wide screens it is a scroll story with four stops: 2014/15, the 2020/21 pandemic low, the 2024/25 record, and uneven growth by state. Play, a year slider and a state selector are also available. |
| 3 | Fields of study | A stacked area chart of 15 fields over 27 years. It morphs between counts and shares, can highlight a field, and has a year readout on hover. 2004/05–2007/08 are shaded because those years exclude OPT. |
| 4 | Monthly OPT authorizations | A line chart with overview-plus-detail: drag across a context strip to zoom, and the y-axis fits the window. It is also a scroll story through four periods. An academic-year view uses Open Doors counts. |
| 5 | Top OPT employers | ICE's top 200 on a log scale, coloured by employer type (university, hospital, other), with search. 57 of the 200 are universities. |
| 6 | Every sponsor as a dot | A unit visualization of 29,350 employers. A scroll story shows 62.5% of employers turning pink, then the field rebuilding at four approvals per dot, where the same employers hold 16.0%. |
| 7 | Share-shift chart | Two 100% stacked columns joined by ribbons. It compares each sponsor-size group's share of employers with its share of approvals. |
| 8 | Industries | Ranked bars for 20 sectors, each labelled with count and share, plus a detail panel. |
| 9 | Where sponsors are | A choropleth of approvals or employer groups by petitioner state, linked to a log–log scatter of students hosted against sponsorship. The state selection is shared with view 2. |
| 10 | Rankings | A slope or rank comparison of the 47 matched employers across the OPT and H-1B lists. |
| 11 | Employer comparison (novel view) | A scatterplot of the 47 matched names with a linked evidence panel that shows both source records and the matching rationale. |
| 12 | Your state | Rank strips on a log scale for students, employer groups and approvals. The reader's state is highlighted, and the selection is shared with views 2 and 9. |

Every chart shows its source, period and unit beside it, and every view has a data table or download behind it.

## Website structure and storytelling

The design follows research on narrative visualization:

- Segel and Heer's "martini glass": an author-driven opening that widens into reader-driven exploration
- Kim, Reinecke and Hullman (CHI 2017): predicting data before seeing it improves recall
- The Pudding's guidance on hooks, pacing and endings

**Opening**

- The cover asks "Who sponsors beyond Big Tech?" over a photo of Rochester General Hospital.
- A 30-second primer explains the student → OPT → H-1B path, giving each step its current number and the part of the story that covers it.
- The reader then guesses the 62.5% and 16.0% figures before seeing them.

**Pacing**

- Four full-screen part pages each carry one number and one sentence, over a credited background photo.
- Three charts are pinned scroll stories: the student map, the monthly OPT chart and the dot field.
- Each chapter ends with the question the next chapter answers.

**Thread**

- The cover promises "a hospital, a university and a carmaker".
- Matching tags mark Rochester General Hospital, Arizona State University and Ford where they appear.
- The closing names the three kinds again.

**Readability**

- Headlines state findings, for example "The biggest OPT employer is not the biggest H-1B sponsor."
- Key terms (OPT, H-1B, petition, initial approval, employer group, fiscal year) open plain-language definitions inline.
- The two scatterplots and the share-shift chart have "How to read it" lines.

**Ending**

- The closing returns to the reader's guesses and lists the evidence from each part.
- It ends with the reader's own state and an explicit statement of what the data cannot show.

**Design**

- Domine for headlines, Inter for reading text and labels, JetBrains Mono for small labels
- A navy, cobalt and red palette
- Rounded cards and a frosted header
- Every animation respects the reader's reduced-motion setting
- All photos are openly licensed and credited in place

## Think-aloud feedback and how we addressed it

| Feedback from Week 12 testers | What we did |
| --- | --- |
| The OPT growth chart lagged | The monthly chart now runs at the display's frame rate during playback and zoom. In testing, the slowest frame took 15 ms, and none exceeded 34 ms. |
| Units in the employer chart were unclear | Column labels ("Employer groups" / "Initial approvals"), percentages on every band, a "How to read it" line, a unit statement ("approved petitions, not applications or workers"), and a hover-preview detail panel. |
| Add a callout comparing employer share and approval share | The 62.5% / 16.0% contrast now appears in the cover guess, the dot field, the share-shift chart and the closing recap. |
| Use takeaway titles and one-sentence summaries | Every chapter headline states a finding, and each chapter opens with a one-sentence summary. |
| Cut text and distracting controls | Visible reading text is about 2,800 words. Duplicate controls were removed: period buttons that repeated the scroll cards, dot-field step buttons, and the industry share toggle and search. Visible controls fell from 74 to 58. |
| Show source, period and unit beside each chart | All 13 charts now have a source · period · unit line. |

## Accessibility

- **Contrast:** every visible text element passes WCAG AA, checked in the browser.
- **Names and labels:** all controls have accessible names, there are no duplicate IDs, and the heading order is valid.
- **Skip link** to the main content.
- **Keyboard:** visible focus throughout, and keyboard access to chart marks. Focus moves to the next control after a guess is locked in.
- **Live announcements** for guess results and map-story steps.
- **Count-up numbers** are hidden from screen readers in favour of their final value.
- **Moving content:** a Pause control is available for the auto-playing OPT chart, and decorative motion is limited.
- **Data tables** behind every chart.

## Reflection, limitations and next steps

The strongest decision was still to build the story around a defensible employer distribution rather than a speculative student-level pathway. The largest change since the prototype was in how the story is told: who it is for, what they need to know first, and how they move through it.

**Limitations that remain**

- The sources count students, authorizations and petitions, not people followed over time.
- Employer groups are defined by names and partial tax IDs, not verified legal entities.
- Name matching between ICE and USCIS is deliberately strict, so the 153 unmatched names are unknown rather than absent.
- The wage comparison is still unanswered.
- The 2-approval gap between USCIS and NFAP totals is documented but unresolved.
- The final site has not yet been re-tested with participants. A short think-aloud using the script in `docs/user-test-script.md` is the next step, and its results belong in this section.

## Final figure gallery

- **Figure F1.** Cover: "Who sponsors beyond Big Tech?" (`fig-cover.jpg`)
- **Figure F2.** The 30-second primer and the guess-before-you-scroll panel. (`fig-primer-guess.jpg`)
- **Figure F3.** Fields of study, stacked area with the OPT-coverage gap shaded. (`fig-fields.jpg`)
- **Figure F4.** Every sponsor as a dot: 62.5% of employers had one approval. (`fig-dots-groups.jpg`)
- **Figure F5.** Counted by approvals, the same employers hold 16.0%. (`fig-dots-approvals.jpg`)
- **Figure F6.** Share-shift chart with its reading guide. (`fig-share-shift.jpg`)
- **Figure F7.** Sponsor choropleth linked to the students-versus-sponsorship scatter. (`fig-sponsor-map.jpg`)
- **Figure F8.** Monthly OPT chart zoomed to the COVID-19 window. (`fig-opt-zoom.jpg`)
- **Figure F9.** Employer comparison (novel view) with its reading guide. (`fig-comparison.jpg`)
- **Figure F10.** "What does this look like where you live?", with Michigan selected. (`fig-your-state.jpg`)

## How we used Claude (final iteration)

Claude helped with research, implementation and review in this iteration:

- reviewing peer projects and design research
- implementing the new views and the narrative structure
- auditing accessibility and newcomer readability
- running the tests

We decided which ideas to adopt, checked every number against the processed data, and kept the caveats in place. Some first drafts were wrong and were caught in review:

- an industry hand-off that overstated how close the sectors were
- a guess answer that said "workers" where the data counts petitions
- a cover sentence that gave away the answer before the reader guessed

We corrected each one before publishing.
