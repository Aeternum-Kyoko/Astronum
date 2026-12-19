# Redesign changes — initial implementation

Branch: redesign. Calculation code, formulas, astronomy data and API calculations are unchanged.

## Files
- AUDIT.md: concise initial shared-interface and Kundli audit; not a completed audit of every route.
- src/app/design-system.css: indigo/starlight dark palette; existing light palette retained; spacing, radius, timing and shadow tokens; keyboard focus and input target sizes; guided-form styles.
- src/components/SiteShell.tsx: loads the shared design foundation for both languages.
- src/components/KundaliForm.tsx: three-step name/date-and-time/place entry with Back and Continue, retained answers, step validation, unique result sibling keys, and shorter first-entry reveal.

## Decisions
Retain existing Anek fonts, bilingual content, place autocomplete and birthplace timezone resolution. Do not guess missing birth times. Preserve existing specialist features while the remaining layout work is pending.

## Remaining work
This is a partial implementation, not the completed five-phase redesign. Remaining: read and audit every route/component/style; rebuild home and individual page layouts; consolidate legacy CSS; redesign result tabs and insight hierarchy; interactive explanations and Dasha timeline review; image download; dependency/performance audit; browser checks of every page at mobile, tablet and desktop sizes.

Manual review: complete each form step, Back then Continue, submit via Enter, invalid/missing dates, place selection and timezone, edit a recent chart, Hindi flow, light/dark mode, and keyboard focus. Browser verification has not been performed.

## Visual homepage implementation
- plan.md: ordered redesign phases and honest completion tracking.
- src/components/views/HomeView.tsx: replaced the long homepage with a sky-led hero, a single primary Kundli action, current-sky facts, four visual tool cards, zodiac picker and concise explanation of the calculation/interpretation distinction. English and Hindi supported. Removed homepage database/blog query and repeated promotional sections.
- src/components/views/atlas-home.css: dedicated responsive layout, large typography, illustrated tool tiles, dark/light token support, focus-compatible links, hover/tap feedback and reduced-motion handling. Breakpoints cover narrow phones, tablets and desktop; browser inspection remains pending.
- Validation: production build passed after the homepage replacement. No calculation files changed.

## Kundli and shared-layout implementation
- src/components/kundli/AtlasReading.tsx (new): personal overview with one birth chart, four expandable explanatory facts and three next-step actions. Uses existing calculated data and period selectors.
- src/components/kundli/atlas-reading.css (new): responsive insight cards, large chart surface and action tiles.
- src/components/KundaliResult.tsx: personal overview uses AtlasReading; expert mode retains its existing workspace and detailed header.
- src/components/kundli/Observatory.tsx: personal overview renders D1 alone; specialist overview retains D1, D9 and transits. Existing chart style controls and planet/house selection remain available.
- src/components/kundli/ObservatoryNavigation.tsx: five primary personal views with additional sections behind Explore more.
- src/components/views/ToolShell.tsx and design-system.css: shared birth-input tools get a responsive introduction/form split.
- src/components/learn/LearnPageHeader.tsx: left-aligned editorial headings with clearer type hierarchy.
- Verification: 639 tests passed; focused lint passed. Homepage inspected in the in-app browser at its narrow viewport. Full three-width, all-route browser review remains outstanding.

## Cinematic sky, transit overlays and research
- Homepage orbital stage enlarged; CSS perspective, depth shadows and decorative spherical bodies added. Decorative positions are illustrative; the actual sky wheel remains geocentric and its calculations are unchanged.
- ChartWorkspace: birth-planet overlay on both natal-reference and transit-reference transit charts; natal houses are remapped only for the transit ascendant display. Gold/teal and violet/blue palettes, plus circle/diamond layer symbols.
- NorthIndianChart / ChartGrid: shared layer color variables for both chart styles, with light-mode variants.
- ResearchLibrary and /research: searchable initial collection with historical/traditional filters, source links, evidence disclosures and one secondary-source-supported Einstein study chart. Curie requires verification; Rama is a disputed traditional chronology with no generated BCE chart. This is an initial collection, not a comprehensive celebrity/deity database. Direct Astro-Databank records were blocked during review.
- Research references: https://www.astrosage.com/kundli/ ; https://astrotalk.com/freekundli ; https://www.reddit.com/r/Jyotishya/comments/1lw8woo/ ; https://www.reddit.com/r/Astrology_Vedic/comments/1q8ie0x/ . Forum posts are anecdotal, not representative user research. Convenience findings: direct chart entry, saved charts, accessible North/South styles, clear time/settings provenance and practitioner comparison tools.
- Data references: https://astrocartographers.com/readings/examples/albert-einstein ; https://www.astro.com/astro-databank/Einstein,_Albert ; https://www.astro.com/astro-databank/Curie,_Marie ; https://www.astro.com/astro-databank/Rama . No wholesale database copying.
- Remaining verification: visual browser checks of the new orbital stage and both overlay styles, color palettes and house selection. The pre-existing transit inspector treats house selections as transit-reference houses even when a natal-reference card is selected; that interaction still needs separate reference-aware handling.

## Home navigation and phone dock
- MobileAppHeader.tsx: Astronum title links home across mobile routes.
- MobileTabBar.tsx: same-path dock handling respects query-bearing pages; decorative pill cannot intercept pointer events.
- mobile-app.css: floating safe-area dock with consistent 58px targets, one active cue and additional content clearance.
- USABILITY_REVIEW.md: structural causes of confusion, theme verdict, competitor comparison limitations and next priorities. This is a source review, not an all-route browser certification.

## Realistic landing instrument polish
- atlas-home.css: removed the previous tilted wheel and decorative planet stage; added a larger, front-facing instrument with layered contact shadows, subtle ambient lighting, consistent theme surfaces and mobile sizing.
- SkyDialInteractive.tsx: brass rim, directional highlight and shaded lower edge. Label coordinates and calculated positions unchanged.
- HomeView.tsx: shortened headline to Your sky. Your story.
- Browser visual verification remains pending for this iteration.
