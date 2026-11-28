# High-Converting 3-Touch Outbound Sequences for B2B Growth

*Designed for automated 1-click execution targeting companies actively expanding sales teams.*

---

## Campaign 1: Targeting Companies Hiring SDRs / Sales Reps

### Touch 1 (Day 1): The "Ramping Rep Bottleneck" Hook
**Subject:** Quick question regarding ${Company}’s outbound stack (${RoleTitle})

```text
Hi ${FirstName | "Team"},

I saw that ${Company} is currently hiring for "${RoleTitle}".

Whenever sales teams ramp up outbound headcount, the immediate bottleneck is rep efficiency: burning 15+ hours a week manually researching prospect tech stacks or bouncing emails off stale Apollo lists.

We run SignalFoundry — an open B2B intelligence engine that queries live domains in real time:
• Detects high-intent ad spenders missing booking tools
• Tracks 14-day ATS hiring velocity spikes across Greenhouse & Lever
• Verifies live MX deliverability with DoH to keep bounce rates under 1%

Because you're expanding your team, I generated a free sample list of 250 verified high-intent accounts tailored specifically to ${Company}'s ICP.

Would you be open to seeing the sample dataset?

Best,
David Kifer
Founder, SignalFoundry Labs
dkifer19@gmail.com
```

### Touch 2 (Day 4): Value Add + Interactive Terminal Proof
**Subject:** Re: Quick question regarding ${Company}’s outbound stack

```text
Hi ${FirstName | "Team"},

Following up on my note from Tuesday. 

Instead of pitching, here is a 10-second test you or your rev-ops lead can run directly in your terminal to see live signal enrichment on any target account:

npx signalfoundry-cli enrich ${CompetitorOrProspectDomain | "calendly.com"}

It inspects live ad pixels, booking software, contacts, and pitch hooks in under 800ms with zero signup.

Happy to send over that custom 250-account list if you'd like to test the data quality against your current database.

Best,
David
```

### Touch 3 (Day 8): The Permission-to-Close Breakup
**Subject:** Closing loop / ${Company} outbound data

```text
Hi ${FirstName | "Team"},

Assuming ramping your outbound pipeline with live tech signals isn't a priority right now, so I won't follow up again.

If you ever want to test our Clay/n8n integration or replace a $500/mo Apollo/BuiltWith bill, our self-serve playground is live here anytime:
👉 https://signal-suite-api.signalfoundry-labs.workers.dev

Wishing ${Company} a great quarter ahead!

Best,
David Kifer
```

---

## Campaign 2: Targeting Clay & Cold Outreach Agency Owners

### Touch 1 (Day 1): The Margin-Killer Angle
**Subject:** Cutting your agency's Clay / BuiltWith bill by 75%

```text
Hi ${FirstName},

If your agency runs cold outreach in Clay, you already know the pain: BuiltWith credits and multi-step waterfall enrichments eat 25-35% of your client retainer margins.

We built an edge API specifically designed for Clay HTTP columns:
• Detects Meta/Google ad pixels + vertical booking stacks in ~800ms
• Includes Cloudflare DoH live MX verification & typo auto-correct
• Costs $29/mo for 25,000 monthly credits (~$0.0011/call)

Here is the exact Clay HTTP column setup:
• Method: POST
• URL: https://signal-suite-api.signalfoundry-labs.workers.dev/v1/enrich/domain
• Body: { "domain": "{{Website}}" }

Would you like a free 1,000-credit trial key to test inside one of your active client tables?

Best,
David Kifer
SignalFoundry Labs
```
