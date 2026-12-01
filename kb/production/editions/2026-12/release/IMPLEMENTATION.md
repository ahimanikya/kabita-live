---
type: "Project record"
title: "Issue 50 public integration implementation"
---

Prepared in the isolated issue50-release worktree based on99d904. The canonical
workspace and its unrelated dirty work were not used as the publication baseline.
The exact candidate source/hash and existing Studio identity mapping are recorded
in integration-map.json. No print files, source text or Studio approval flags were
changed. Explicit owner publication authorization is held by the coordinating chat.

New poem IDs853–878 preserve26submitted poems in approved Odia/Hindi/English order,
with Piyusha Pattnaik at position10. Existing writer IDs are retained; two supplied
names without central identity are visible as plain text rather than invented
profiles. The distinct article is article-life-as-it-is.html, outside poem counts
and quiet-poetry collections. Three editorials and equal-weight editorial credits
are included. Cover catalogue entries embed the complete approved composed C/A
covers; all26interiors remain text-led. Homepage and archive follow edition50.

Scoped builder changes: exact optional back_svg cover support; separate article
contents/renderer and explicit public route; submitted-name preservation and honest
missing-ID fallback; translator credit rendering; final-poem link to book review;
article sharing uses the existing public-page control without adding a comments
service context. A preexisting shared-global catalogue collision in designer-profile
rendering surfaced when the Creative Editor gained a contribution. writer_work now
binds its own catalogue, avoiding a later design-review global overwrite.

Python build completed1381linked pages. Independent review has checked all26generated
reading-data texts/bylines/languages and cover-only imagery. The public exporter
passed the current-cover check but needs the normal npm service bundling step before
its asset validation can complete (monthly-service.js). Root owns final full build,
tests, release selection, commit/push/deploy and live verification. No worker push or
publication occurred. Full rebuilds naturally regenerate current-issue navigation
across existing pages and update existing author contribution listings.

Global content-status launch_ready remains false with historical completeness
blockers, unchanged. Do not manufacture flags or weaken gates. Existing owner-approved
discovery-mode publication remains the intended pipeline. Rights/source/wording
queries are preserved in the integration map. January draft/asset work is separate
root scope; no January asset was added to the export allowlist by this worker.
