# Process book additions: ideas adapted from other projects

Text and figures to paste into the process book (Google Doc) under the final-website milestone. Figures are in this folder. Numbers come from the processed CSVs and match the live site.

---

## Learning from other data stories

Before finishing the website, we studied three published data-visualization projects and asked what each did that ours did not:

- **On A Walk** (kao027.github.io/On-A-Walk) maps immigration arrests with one dot per person. As the reader scrolls, the count rises and the map fills. A short caption explains what a single dot stands for.
- **Abortion in Post-Dobbs America** (arpilz.github.io/cs1710-final-project) pairs a 100-person icon chart with a "Where am I?" box. The reader enters a state and sees how the policy applies where they live.
- **Fantastic Facts and How to Fake Them** (kelk.ai/fantastic-news) puts a small context chart and an aggregation slider under its main time series, so readers can explore any period.

We kept three ideas and changed each to fit our data and argument. We also decided against several things we saw: a click-to-enter splash screen, typewriter text, empty "continue scrolling" screens and low-contrast text on dark backgrounds. Each delays or hides the evidence, which works against a reader who wants the finding quickly.

## New view 1: every sponsor as a dot

**Idea adapted:** one mark per unit, and a scroll-driven sequence, from On A Walk.

Our central finding is that 62.5% of the 29,350 named employer groups received exactly one initial H-1B approval in FY2025, yet those groups account for only 16.0% of approvals. The share-shift chart states this precisely. In our Week 12 think-aloud study, however, testers found the employer percentages and units unclear and asked us to explain the one-approval pattern directly.

The dot field shows it in three steps:

1. **Every sponsor.** 29,350 dots, one per named employer group.
2. **One approval.** The 18,343 single-approval groups turn pink. A bracket above them reads "62.5% of groups."
3. **Count approvals.** The field is rebuilt at one dot per four approvals (28,700 dots). The pink block shrinks to 16.0%.

**Design decisions**

- Dots fill column by column, so each approval-size group becomes a vertical band. The pink band's width can then be read as a share.
- The unit changes in step 3. The legend and the step text both state the current unit ("1 dot = 1 employer group" or "1 dot = 4 approvals") so the switch is never silent.
- The four-approval dots are rounded by group size with a largest-remainder method. Totals stay exact and the pink share stays at 16.0%. Automated tests check both.
- The field is a pinned scroll story, the pattern used by The Pudding and the New York Times. The dots stay fixed while three short text cards scroll past, and each card drives one step. Scrolling back up reverses the steps. The step is computed from scroll position rather than from crossing events, so a fast scroll cannot skip a step. The step buttons remain for readers who prefer clicking: each one scrolls to its card. On phones, the dots stay pinned at the top and the cards rise into the space below them. With reduced motion on, the steps change without animation. A first version played the steps automatically when the field came into view, but it could run while the reader was still reading the heading, so we replaced it.
- It sits directly above the share-shift chart. Readers see the pattern first and then get exact percentages for all seven groups.
- It is drawn on a canvas because 29,350 SVG elements would slow the page.

*Figure A1. Step 2 of the pinned scroll story: 62.5% of employer groups had one approval.* (`fig-dots-groups.jpg`)
*Figure A2. Step 3: counted by approvals, the same groups hold 16.0%. The step card on the left drives the graphic.* (`fig-dots-approvals.jpg`)

## New view 2: "What does this look like where you live?"

**Idea adapted:** the reader looks up their own state, from the Post-Dobbs site.

Our closing argument is that changes to OPT or the H-1B program reach every state, not only technology hubs. A national total does not show what that means for any one reader. The final section now asks the reader to pick their state. A sentence then reports that state's international students in 2024/25 and the change since 2014/15, plus its employer groups and initial approvals in FY2025. Three strips place all 50 states and D.C. on a log scale for each measure, with the reader's state marked and ranked.

For example, Michigan hosted 40,177 international students (8th of 51, up 25% since 2014/15). Its 869 employer groups (10th) received 2,825 initial approvals (12th).

**Design decisions**

- **Shared selection.** The card uses the same selected state as the student map and the sponsor map. A state chosen early in the story is already selected at the end.
- **Log scale for the strips.** A first version spaced ticks by rank, which made every row look identical and hid how far apart states are. On a log scale, the gap between California and Wyoming is visible, and the rank stays in the label.
- **Clickable ticks.** Each tick can be clicked to switch states, and the dropdown gives keyboard access.
- **Caveat.** A note says students and petitions come from different sources, and that petitions are counted by the employer's state, not the worksite. Placing a state's students next to its sponsors does not mean students become those employers' workers.

*Figure A3. The closing state card with Michigan selected.* (`fig-your-state.jpg`)

## New interaction: zoom strip on the monthly OPT chart

**Idea adapted:** a small context chart under the main time series, from Fantastic Facts.

The monthly OPT chart covers 204 months, from October 2005 to September 2022. At full width, the zero baseline flattens month-to-month changes such as the seasonal rise after each spring graduation. We added a strip under the chart that shows the whole series. Dragging across the strip zooms the main chart into that window.

**Design decisions**

- **Y-axis.** The full view keeps a zero baseline. A zoomed window fits its y-axis to the visible months, and the caption says so ("y-axis fitted to this window"). Readers are told when the scale changes.
- **Presets.** Three buttons cover "All years", "2008–09 recession" and "COVID-19" for readers who will not drag.
- **Hover, playback and the data table** still work inside a zoomed window, and the playback position shows as a red line on the strip.
- **Claims.** We make no causal claim. The COVID-19 window shows 211,835 students in June 2019 and 162,862 in November 2021, the lowest month in that window, but the chart does not explain why.

*Figure A4. Monthly OPT chart zoomed to June 2019 to September 2022 with the overview strip.* (`fig-opt-zoom.jpg`)

## More scroll stories and motion

After the dot field worked, we applied the same pinned pattern to two more chapters, so the page reads as a sequence of short screens.

- **Monthly OPT chart.** Four cards move the chart through the record: all years; the 2008–09 recession (zoomed far enough to show the yearly rhythm, from 87,580 in July 2009 to 57,947 in November); the 2010s climb (the annual peak rose every year from 88,697 in 2010 to 248,207 in 2018); and COVID-19 (a low of 162,862 in November 2021, then 209,085 by September 2022). The chart glides between windows: both the x-axis and the fitted y-axis animate. Each figure is computed from the data. Whether the annual peak "rose every year" is tested in code before that wording is used.
- **Student map.** On wide screens the map stays pinned while four stops scroll by underneath, and a caption in the side panel changes with each one: 2014/15 (11 states with 25,000+ students); 2020/21 (a 15% national drop, 9 states); 2024/25 (a record 1,177,766, 16 states); and uneven growth (New York +31,041, Massachusetts +28,650 and Texas +21,455, while Oregon fell from 14,422 to 7,366). The year glides between stops and the last stop highlights those four states. On phones and short screens, the map is too tall to pin, so it keeps its play button and year slider instead.
- **Smaller motion.** The fields-of-study chart morphs between counts and shares instead of jumping. The industry bars grow from zero the first time they appear.
- **Reduced motion.** Every animation is turned off when the reader's system asks for reduced motion; the steps still change, without movement.

## Keeping the reader engaged from start to finish

Before changing the flow, we read research on narrative visualization and audited our page against it.

**What the research says**

- Segel and Heer's "martini glass": open author-driven and narrow, then hand the reader a sandbox at the end.
- Kim, Reinecke and Hullman (CHI 2017): asking readers to predict data before seeing it improved recall and comprehension.
- Chartbeat's scroll data: attention falls sharply after the first screen, so the main point has to land early.
- The Pudding's guidance:
  - lead with the most striking finding, or a single concrete case
  - keep the arc changing rather than flat
  - give each step one point
  - end on a clear conclusion

**What our audit found**

- **Length:** the page is about 29 screens and 3,300 words.
- **Giving away the answer:** the cover handed over its finding (62.5% / 16.0%) without asking anything of the reader.
- **Weak transitions:** chapters ended on source notes rather than a question leading on.
- **No thread:** three non-tech sponsors appeared but weren't connected.
- **No bookend:** the ending never returned to the opening.

**Changes**

1. **Guess, then reveal.** The cover now asks two questions before showing the answer:
   - what share of the 29,350 employer groups received exactly one approval
   - what share of approvals those groups received

   Each reveal shows the reader's mark against the true value and how far off it was. A skip link is always available. The cover lede no longer gives the answer away.
2. **A thread of three sponsors.** The cover promises a hospital, a university and a carmaker. Matching tags ("Sponsor 1 of 3 · a hospital", and so on) mark Rochester General Hospital, Arizona State University and Ford where they appear. The closing section names the three kinds again.
3. **Chapter hand-offs.** Each chapter ends on the question the next one answers, as a link:
   - "What do they study?"
   - "How many stay to work after graduating?"
   - "Who hires them?"
   - "What do they do?"
   - "Where are these sponsors?"
   - "Look up any of the 47 yourself."

   Each hand-off sentence was checked against the data. For example, health care is fifth among industries, so "make the top five" is accurate.
4. **A bookend.** The closing section opens by returning to the two numbers from the cover, with the reader's own guesses beside them if they made any.
5. **Less repetition.** The name-matching caveat appeared three times in a row (Part 3 page, rankings, matching chapter). We kept it on the Part 3 page, shortened it in the rankings chapter and removed it from the matching chapter. The closing section's opening paragraph restated both the Part 4 page and the findings list, so it was cut. The closing went from 377 to 329 words, the matching chapter from 224 to 176, and the page as a whole from about 3,600 to 3,400.
6. **Expectations.** The cover states "About 15 minutes · 4 parts · 12 interactive views".

## Accessibility review

We checked the final site against WCAG 2.1 AA in the browser.

**What we checked**

- Every image has alt text, and every control has an accessible name.
- There are no duplicate IDs or skipped heading levels.
- The page has one `h1`, one `main` landmark and `lang="en"`.
- We computed colour contrast for every visible text element.
- We used the keyboard only for the skip link, the guess panel and focus visibility.

**What we fixed**

- **Contrast.** Inactive scroll-story cards were dimmed with transparency, which brought their text to about 2:1. They now use a muted colour that passes 4.5:1.
- **Chapter pages.** They were marked `role="presentation"` even though they hold real content and links. They are now labelled regions ("Part 1: The students"). The count-up number is hidden from screen readers, which get the final value instead.
- **Guess panel.**
  - Locking in a guess used to remove the focused button and drop keyboard focus to the top of the page. Focus now moves to the next question, or to the "Start with the students" link.
  - Results are announced through a live region that persists ("You guessed 45%. Actual: 62.5%.").
  - The slider announces its value with a percent sign.
- **Map story caption.** It was rebuilt on every step, so changes could go unannounced. It now sits inside a live region that persists.
- **Dot field.** Its percentage bracket is visual only, so it is hidden from screen readers. The step cards and the canvas label carry the numbers.
- **Moving content (WCAG 2.2.2).** The monthly OPT line draws itself for about 24 seconds. On phones its Pause button had been hidden; it is visible again. The bobbing arrow on the chapter pages now stops after three cycles.

**Already in place**

- a skip link
- visible focus styles
- reduced-motion handling for every animation
- data tables behind each chart
- keyboard access to chart marks

## Making the story readable for newcomers

We reread the page as someone who had never heard of OPT or H-1B.

**What blocked that reader**

- H-1B was never explained anywhere.
- OPT was defined only inside the non-default "Academic year" tab.
- The first sentence and the first question used agency terms: "initial approvals" and "employer groups".
- Five headlines were questions rather than findings.
- Part 3 never said why we match employer names.
- The matching scatterplot had lost its "what a dot means" line.

**Changes**

1. **"The system in 30 seconds".** A primer now sits on the cover before any chart. It has three steps, each with its current number and a link to the part that covers it:
   - Study on an F-1 visa
   - Work on OPT, for up to a year or three with a STEM degree
   - Get an employer to file an H-1B petition, where most new H-1Bs are capped at 85,000 a year and universities and nonprofit research groups are exempt

   A note says the steps are separate programs and that the story cannot follow individual people through them. Program facts were checked against USCIS's OPT, STEM OPT and H-1B pages.
2. **An inline glossary.** Nine terms open a plain-language definition on hover, tap or keyboard focus: OPT, STEM OPT, H-1B, petition, initial approval, employer group, fiscal year, USCIS and ICE/SEVIS. They appear where each term is first used. Definitions are placed inside the screen edges and are read by screen readers.
3. **Findings as headlines:**
   - "Every state hosts international students, and there are more than ever."
   - "Staying to work after graduation has roughly tripled since 2005."
   - "Sponsors come from 20 industries; education ranks second."
   - "The biggest OPT employer is not the biggest H-1B sponsor."
4. **Plain words in visible places:**
   - The cover, the guess questions, the dot field, the Part 2 page and the closing findings now say "employers" and "new H-1B petitions approved".
   - The precise terms remain in chart details and methods, one tap away in the glossary.
   - The share-shift chart is retitled "The same split in exact numbers, for every sponsor size". It has a "How to read it" line explaining the size groups and the two columns.
5. **"How to read it" lines for the two scatterplots:**
   - For the employer matches, each dot is an employer, right means more OPT students and up means more H-1B approvals.
   - For the state scatter, each dot is a state, and both axes grow by multiples of ten.
6. **Part 3 answers its question.** Of the 200 top OPT employers, 47 match an H-1B sponsor by name. Matching is strict, so the rest are "unknown, not absent".
7. **No more back-to-back repeats.** Hand-offs that repeated the paragraph just above them now advance the story. For example, "STEM graduates can work on OPT for up to three years instead of one."
8. **The closing explains its headline.** "Proposals to change H-1B or OPT are often framed around a few large tech companies. The data shows who else they would reach."

## Evaluation

Desktop and phone layouts were checked at 1512, 768, 390 and 320 pixels. There is no horizontal overflow and no clipped chart labels, and there are no console errors. The frontend test suite grew to 29 passing tests, including three for the dot field: dot totals, the 16.0% share after rounding, and whole-pixel grid layout. The three additions have not yet been tested with participants.

## How we used Claude (final iteration)

We asked Claude to review three peer projects with us and propose which ideas fit our story. We chose the three above and rejected the splash screen and slow text effects. Claude implemented the views. We checked every number against the processed data and kept the caveats: different units in the dot field, separate sources in the state card, and a fitted axis in the zoomed chart. One first draft did not work: rank-spaced strips in the state card hid the differences between states. We replaced them with a log scale.
