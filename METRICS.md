# Metrics

> No product data exists yet. Thresholds below are decision rules to be revisited after the first 500 completed reports. They are assumptions, not results.

## North Star: qualified reports per week
A **qualified report** is a completed report with at least $1,000/month of identified savings and an email left by the user.

Why: people use a calculator a few times a year, so repeat usage and daily active users say nothing about value. Meterline sells to teams with large, inefficient workloads. A qualified report is the unit that can turn into a call and then a contract. It also resists vanity: traffic and low-savings reports do not move it, and it cannot be gamed by inventing savings.

## Three input metrics
1. **Visit-to-completed-report rate**: completed reports ÷ unique visitors. It measures whether the intake is easy enough, and whether the manual fallback works when AI fails.
2. **Report-to-email rate**: emails ÷ completed reports. Email is asked for only after results, so this measures whether the report was trusted.
3. **Share-loop yield**: new visitors arriving from public report URLs ÷ public reports created. It measures whether the report is worth sharing. Above 0.1 the loop is paying for itself (assumption).

Guardrail: the share of reports that tell users "you are already efficient". If it is near zero, the tool is probably over-promising.

## Instrument first
Event log, server side, with UTM source and no personal data in event payloads:
- `landing_view`, `intake_started`, `intake_succeeded`, `intake_fell_back` (with reason: timeout, invalid, cap hit), `report_created` (with savings band), `results_viewed`, `lead_submitted`, `call_cta_clicked`, `share_link_copied`, `public_report_viewed` (with referrer).

This answers three questions on day one: which channel brings completed reports, where users drop out, and how often AI intake fails.

## The number that would change direction
- **Less than 2% of the first 500 completed reports reach $1,000/month in savings.** The audience is too small-spend, so we pivot targeting towards higher-spend teams or stop treating this as a Meterline lead source.
- Alternatively, **under 8% report-to-email rate**: the report is not trusted or the ask is wrong, so we fix trust (sources, explanations) before buying traffic.
- If calls are booked but none close in 90 days, the savings figure is not convincing buyers, so we change the sales offer, not the traffic.
