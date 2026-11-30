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

## Evaluation

Desktop and phone layouts were checked at 1512, 768, 390 and 320 pixels. There is no horizontal overflow and no clipped chart labels, and there are no console errors. The frontend test suite grew to 29 passing tests, including three for the dot field: dot totals, the 16.0% share after rounding, and whole-pixel grid layout. The three additions have not yet been tested with participants.

## How we used Claude (final iteration)

We asked Claude to review three peer projects with us and propose which ideas fit our story. We chose the three above and rejected the splash screen and slow text effects. Claude implemented the views. We checked every number against the processed data and kept the caveats: different units in the dot field, separate sources in the state card, and a fitted axis in the zoomed chart. One first draft did not work: rank-spaced strips in the state card hid the differences between states. We replaced them with a log scale.
