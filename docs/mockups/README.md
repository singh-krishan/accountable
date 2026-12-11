# Dashboard and pipeline mockups

Three design directions for the MVP, following `docs/spec.md` and the `brand` skill. Each has a dashboard and a pipeline, as HTML and a 1440 × 900 screenshot (@2x, full page). They share the sample data and chart helpers in `shared.js`, dated as if today were 7 December 2026.

| | Dashboard | Pipeline |
|---|---|---|
| **A. Spec as written**: Midnight sidebar, four headline tiles, revenue line and won/lost bars side by side, funnel as horizontal bars, follow-ups beside recent activity. Board with Won and Lost after a gap, showing the latest four with "N more". | `a-dashboard.png` | `a-pipeline.png` |
| **B. Editorial**: floating top navigation, serif greeting, revenue won as the hero figure with a large chart, stacked side tiles with meters, funnel as stepped columns, follow-ups as a dated agenda, recent activity as cards. Board led by a ribbon of open value by stage; cards show the probability as a meter; closed columns use compact cards. | `b-dashboard.png` | `b-pipeline.png` |
| **C. Compact workspace**: slim icon rail, follow-ups and recent activity in a tall left column so the day's work comes first, a true funnel shape, won above and lost below one baseline. Board frozen mid-drag to show the lifted card and drop target, with Won and Lost folded into narrow columns. | `c-dashboard.png` | `c-pipeline.png` |

Open the HTML files straight from disk. The fonts come from Google Fonts here; the real app bundles them so it works offline.

Notes from making these:
- The sample data has 27 deals (14 won, 5 lost) so the 12-month charts have something in most months. With the intent's "about 12 deals" and three won, the line chart would be mostly zeros.
- The brand's stage colors fail a colorblind and contrast check as a chart palette, so every colored mark here carries a text label beside it. Keep that rule in the build.
- Won and Lost columns grow forever. A and B show the latest few with a "Show all" link; C folds them away. The spec should pick one.
