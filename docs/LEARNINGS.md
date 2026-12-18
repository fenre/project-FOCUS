# Learnings

Short notes on what went wrong or surprised us, and what we do differently now. Newest last. Fredrik's rule: "take notes on learning along the way; that's how we get better."

## Product
1. **"Three" was my number, not his** (D-022). Fredrik asked for "not a hairball"; I turned it into a hard limit of 3. *Now:* write down the user's words as the requirement and keep any number as a tunable default.
2. **The map was the wrong home** (D-025 → D-031). We built an exploration tool for an audience that wanted advice. *Now:* start from the persona's question ("what do I do first, and why?") before choosing a UI.
3. **Copying analyst tools into a seller view overloaded it** (D-029). A chooser *and* a facet strip did the same job twice. *Now:* every new control goes into Detailed first and moves to Simple only on request.
4. **A trust guard must be tested with the real bad case.** The add-on guard allowed "Palo Alto Networks Add-on *for Splunk*" because it contained "Splunk". *Now:* e2e asserts the specific bad string never reaches the customer view.
5. **Live data beats fixtures for judging advice.** Running `advise()` on the live catalog found three ranking flaws in minutes (missing product, IPv6 in phase 2, basics in phase 3). Unit tests on synthetic data couldn't. *Now:* run the advisor on 2–3 real scenarios before building UI on top of it.
6. **Placeholders keep the shape honest** (D-033). An empty "why it's worth it" made the plan look unfinished; a marked placeholder shows the structure and the gap at once.

## Engineering
7. **Interaction bugs come from state that isn't one thing.** The bundle click cleared the selection (v0.3.2); `Esc` read stale state (v0.4.1). *Now:* keep related UI state together, and read the latest state in global listeners through a ref.
8. **Guards need precise patterns.** The no-copy guard failed CI on the Pages URL because it matched the whole `fenre.github.io` domain. *Now:* match the exact thing we forbid (the catalog path).
9. **Run the full check before merging, not just the parts you touched.** The guard failure above reached `main` because I ran the guard before adding the workflow file.
10. **Big files grow by accident.** `Map.tsx` reached 909 lines across four iterations. *Now:* split by responsibility when a file passes about 400 lines (Map, Canvas, Panel, Facets).
11. **Tests should find things by stable ids, not text.** Titles differ between the light index and detail records; `data-uc` attributes don't. `getByRole('button', { name: 'Map' })` also matched "See it on the map". Use roles plus exact ids.
12. **Make tests data-independent.** "Pick Critical" broke when the plan's first feed had no critical use cases. *Now:* pick the first row and assert its own count.

## Workflow
13. **This session can't push to `main`, tag, create releases, change repo settings or write `.github/`** on the Mac. *Now:* branch → PR → merge via the API, with a release workflow that tags and publishes from CHANGELOG. Fredrik syncs his folder with `git fetch && git reset origin/main`.
14. **A 405 "base branch was modified" on merge can be transient.** Check `origin/main`; if nothing changed, retry once.
15. **Session logs are private** (D-026). Write them locally and to the claude.ai project; never commit them.

## Iteration 07
16. **Make state shareable by putting the inputs in the URL, not the results.** Three short params rebuild the whole plan, because the plan is a pure function of them. *Now:* when a screen is derived, link the inputs; keep derived state out of the URL.
17. **A second tab is a second app.** The e2e "fetched exactly once" check failed when the plan-link test opened a new tab, which correctly loaded its own catalog. *Now:* scope network assertions to the tab they are about.
18. **Look at prior art in our own repos before building.** UCL already had CSV export (three formats, no CSV import). Reusing its column names and status values took one look and makes the files join. *Now:* grep UCL before adding a feature it might have.
19. **A link that rebuilds is not a record.** A plan link reproduces the plan from today's catalog, so it can change under the customer. *Now:* the file is the record (CSV), and the link carries the catalog version so a change is visible.
20. **Clever code fails lint for good reasons.** The first CSV parser used comma expressions to save lines; ESLint rejected it, and the plain version is easier to read. *Now:* write the boring version first.

## Iteration 08
21. **Measure inside the page, not from the test runner.** "Plan painted in 180 ms" was mostly Playwright round trips; in the page it is about 80 ms. *Now:* time from the click event to the element in the DOM with a MutationObserver (`timeToSelector` in `tests/e2e/harness.mjs`).
22. **Measure before you build a cache.** The HTTP cache already made repeat visits twice as fast; a Service Worker would have added a stale copy for under a second. *Now:* write down the number that would justify the feature.
23. **Shareable state pays off in tests.** Plan links turned each scenario's setup into one `goto`, so scenarios became independent and the old 440-line test became six files of 45–145 lines.
24. **Automated accessibility checks find real things on the first run.** Unfocusable scrolling SPL and a 4.0:1 "Critical" pill had been there since iteration 01. *Now:* axe on every screen, in CI.

## Iteration 09
25. **Test for what is missing, not only for what is there.** The contract test checked that every tag FOCUS maps still exists. It never checked that every tag the catalog has is mapped, so FOCUS fell 18 tags behind without a red test. *Now:* a contract test fails on any unmapped `cisco_*` tag.
26. **Copy the source's list instead of guessing it.** Two hand-written prefixes (`duo:`, `cisco:umbrella`) never matched real data, and nobody noticed because those products had no tag. *Now:* prefixes copy UCL's per-model evidence globs.
27. **A count can lie when a mapping widens.** Giving Catalyst wireless the `cisco_ios` tag would have found one real search and announced "178 skipped". *Now:* before widening a mapping, check what every number on screen will say.
28. **A principle beats a clever rule.** A selection-relative vendor filter was correct by its own definition and still hid useful use cases. Fredrik's "don't hide useful stuff" replaced it with showing the right search and labelling it honestly. *Now:* before excluding anything, ask whether labelling it would serve the customer better, and guard the label, not an exclusion (`plan-search.contract`).
