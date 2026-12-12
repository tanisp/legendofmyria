---
name: present-data
description: Design, critique, or improve how quantitative information is presented in dashboards, stats pages, charts, tables, report summaries, and comparisons. Choose the display and hierarchy, define metric context, and verify that the result is readable and reconciles to its source. Use existing project tools for data collection, calculation, implementation, and delivery.
---

# Present data so it answers a question

1. **Name the decision.** Write one plain-language question per panel. Use the default view to answer the main question; put comparison, detail, and methodology one level deeper. Do not make every metric a card. Keep a text answer if that does the job.
2. **Define the number before styling it.** Identify the entity/population, measure and units, time window, filter scope, data source and observation date. For a rate or average, specify the denominator and show sample size when it changes interpretation. Distinguish genuine zero, unavailable, not applicable, provisional, and estimated values. Preserve raw versus adjusted values and separate observed data from interpretation. Follow the project's metric definitions; a presentation change does not authorize changing calculations or filling gaps.
3. **Choose for the comparison.** Use a table for exact lookup, aligned bars/dots for ranking, a line for ordered time, a scatterplot for association, and a distribution display for spread. A summary can lead with text or one number plus its comparison. See [display and review patterns](references/display-and-review.md) for choices, baselines and accessible equivalents.
4. **Make the evidence easy to reach.** Say what is included or excluded beside the number when interpretation depends on it. Use short direct labels, consistent number precision, useful units and readable grouping. On mobile put the main answer and its qualifier together; don't relegate the source, date or denominator to a hover-only tooltip. Keep detail and sources accessible without cluttering the main view.
5. **Reconcile and verify.** Test that totals, rows, charts and exports use the same filters and definitions or clearly label why not. Use representative fixtures that exercise missing and zero values, ties, narrow layouts, and the filters the task touches. Inspect the rendered desktop and narrow/touch states, and verify keyboard access and an accessible text or table equivalent where needed. Report what was verified, what is provisional, and what remains a taste decision.

Use [research and upstream skill notes](references/research.md) when choosing alternative approaches. The project owns its visual identity and domain conventions. This skill adds no runtime, chart library, or new source of truth.
