---
title: "Why Does ChatGPT Cite So Many Small Listicle Sites? I Checked 260 Cited Pages"
description: "I pulled the pages ChatGPT uses for 'best X' software questions from Ahrefs. 45% were listicles, and in B2B software, sites with almost no Google traffic got 29% of the listicle citations."
date: 2026-12-22
tags: ["GEO", "Content Strategy", "Research"]
ogTitle: "Why ChatGPT loves small listicle sites"
ogKicker: "Original data · 260 cited pages"
image: /assets/blog/listicles-ai/cover-listicles-ai.webp
researchMetric: "45%"
researchMetricLabel: "of the pages ChatGPT used for “best X” software questions were listicles"
researchSample: "260 cited pages · 5 niches · ChatGPT"
researchDataset: /assets/blog/listicles-ai/listicle-ai-dataset.csv
draft: false
---

If you track AI search, you've seen them. Sites with names like stack-something or software-compare, often new, publishing "Best CRM for Small Business (2026): 7 Picks Compared". They barely exist on Google, but they keep showing up as sources in ChatGPT.

I wanted to know how common this is, so I pulled the data.

Short answer: listicles are the most common page type ChatGPT uses for "best X" questions, and in B2B software, small sites get a real share of those citations. In a mature consumer category like VPNs, they get close to none.

## What other studies found

The best data on this so far is [Ahrefs' study of 26,283 source URLs](https://ahrefs.com/blog/best-lists-research/) from 750 ChatGPT prompts. "Best X" lists were 43.8% of all page types cited, and most had been updated in the same year.

Ahrefs then ran [an experiment with self-promotional lists](https://ahrefs.com/blog/self-promotional-content-ai-seo-experiment/) and found they can work in AI answers until they backfire. That fits what happened to [Fortinet](/blog/fortinet-google-manual-action/), which got a Google manual action after publishing "best of" lists with itself in first place.

What I hadn't seen anyone check is who writes the lists ChatGPT cites. Are they big publishers or the new index sites?

## How I ran it

- **Five "best X" question groups** from Ahrefs' ChatGPT prompt database: best CRM, best project management software, best email marketing, best accounting software and best VPN.
- **The top 50 to 60 pages ChatGPT used for each,** 260 pages in total, with how many responses cited each one.
- **I sorted every page by type:** listicle, vendor site, directory listing, single review, and other (PDFs, research papers, logo sites).
- **For the 69 sites that published listicles,** I pulled Domain Rating, referring domains and estimated Google traffic from Ahrefs Site Explorer.
- **All data pulled December 18, 2026.**

This is a snapshot of one platform and five niches, not a full census. The full dataset is linked at the end.

## Result 1: almost half the pages were listicles

116 of the 260 pages (45%) were "best X" listicles, close to the 43.8% Ahrefs found. Vendor sites were 25% of pages, and directory listings like G2 category pages only 2%.

<figure class="tool-shot"><img src="/assets/blog/listicles-ai/listicle-site-map.webp" alt="Bubble map of 69 listicle sites ChatGPT used across CRM, project management, email marketing, accounting and VPN. Each bubble is a site placed by Domain Rating and sized by ChatGPT citations. B2B categories have many small low-DR sites with under 1,000 Google visits, while VPN is dominated by a few large DR 80+ publishers" width="1600" height="1000" loading="lazy"><figcaption>Every listicle site in the sample. Green bubbles get fewer than 1,000 Google visits a month. Hollow ones were pulled up but never cited.</figcaption></figure>

In the four B2B categories, listicle sites are spread from DR 0 to DR 90+, with a cluster of tiny sites at the bottom. VPN looks completely different: a handful of big publishers at the top take almost everything.

Listicles got 36% of all citations. Vendor sites got 61%, but most of those are the product links ChatGPT adds next to each brand it recommends ("Visit Zoho CRM", "Explore HubSpot"). The listicles are where ChatGPT does its research. The vendor links are where it sends people after.

One small detail: vendors' own "best X" pages, like a project management tool ranking project management tools, got just 1% of citations.

## Result 2: in B2B software, small sites get cited

<figure class="tool-shot"><img src="/assets/blog/listicles-ai/listicle-citations-by-dr.webp" alt="Stacked bar chart of ChatGPT citations to listicle pages by publisher Domain Rating. B2B software: DR 0-19 15%, DR 20-49 8%, DR 50-79 35%, DR 80+ 42%. VPN: DR 50-79 7%, DR 80+ 93%" width="1600" height="900" loading="lazy"><figcaption>Share of listicle citations by the Domain Rating of the publishing site. Data from Ahrefs, December 2026.</figcaption></figure>

Across the four B2B software niches, listicles got 252 citations:

- Sites with DR under 20 got 15% of them.
- Sites with fewer than 1,000 estimated Google visits a month got 29% (74 citations).
- Of the 57 sites publishing B2B listicles, 26 had DR under 20.

VPN was a different world. 93% of listicle citations went to DR 80+ sites like Tom's Guide, RTINGS, TechRadar and Security.org. Not one went to a site under DR 20.

My read: in categories where big review publishers have tested products for years, ChatGPT leans on them. In B2B software, where most "best X" content is thin anyway, it's much more open to whoever has a recent, well-structured list.

## Result 3: some cited sites are almost invisible on Google

<figure class="tool-shot"><img src="/assets/blog/listicles-ai/low-traffic-listicles-cited.webp" alt="Bar chart of listicle sites with under 1,000 monthly Google visits ranked by ChatGPT citations: itechguides.com 35, softwarecompare.net 9, stackreporter.com 7, gosmallbusiness.co.uk 6, pagedart.com 4, australiansmallbusiness.com.au 4, stacknpilot.com 3, smecompare.co.uk 2, decisioncircuit.com 2, freemycloud.com.au 2" width="1600" height="900" loading="lazy"><figcaption>Traffic is Ahrefs' estimate of monthly Google organic visits.</figcaption></figure>

The clearest case is itechguides.com. Ahrefs estimates it gets 75 Google visits a month, yet it picked up 35 ChatGPT citations in my sample, across four of the five niches. It had three separate "best email marketing platforms" articles cited.

stackreporter.com has a DR of 0.1 and 7 citations. stacknpilot.com has an estimated 0 Google visits and was cited in three niches.

So the "new sites ranking" you've been seeing is mostly happening inside ChatGPT. On Google, most of these sites get close to zero traffic.

## But authority still matters

Small sites get in, but big sites still win most of the volume:

- DR 80+ sites got 80% of all listicle citations across the five niches.
- Once ChatGPT pulled up a listicle from a DR 80+ site, it cited it 88% of the time (36 of 41 pages). For DR 0–19 sites it was 51% (18 of 35).
- Across the 69 sites, citations correlated with Domain Rating (Spearman 0.57) and Google traffic (0.63).

So a small site can get a slot, but a known publisher still gets more slots and more citations per slot.

## Why ChatGPT likes listicles

These are my explanations, based on the data and how ChatGPT search works. I haven't tested each one separately.

1. **They match the question.** Someone asks "what's the best CRM for a small team?" A page titled "Best CRM for Small Business 2026" is the closest match there is.
2. **They're easy to pull from.** Product name, who it's for, price, one-line verdict, repeated 7 to 10 times. That's exactly the shape of the answer ChatGPT gives.
3. **They look fresh.** 20 of the 116 listicle URLs had "2026" in the URL itself, and many more had it in the title.
4. **ChatGPT doesn't use Google's ranking.** It runs its own searches, so a page can be retrievable there and still get no Google traffic.

## What I'd do with this

- **Find the lists ChatGPT already cites for your category** and get on them. In B2B, a lot of those are small sites, which are usually easier to reach than a big publisher.
- **Don't build a network of thin index sites.** Some will get cited for a while. Fortinet shows how Google handles self-serving lists, and Ahrefs' experiment shows the AI gains don't always last.
- **If you publish your own comparison page,** make it honest and useful, with real pricing and real downsides. Ranking yourself first is the version that backfires.
- **Make your homepage say what you do in one sentence.** Vendor sites got 61% of citations, mostly homepages, so that's where ChatGPT sends people.

## Limits

- One platform (ChatGPT) and five niches. AI Overviews and Perplexity may behave differently.
- Ahrefs' prompt database is a sample of questions, not every conversation people have.
- Google traffic is Ahrefs' estimate. I didn't check Bing visibility, which may explain some of the low-traffic sites.
- Page types were sorted by URL and title, so a few could be misclassified.
- 260 pages is enough to see a pattern, not to give exact percentages for every category.

[Download the dataset (CSV)](/assets/blog/listicles-ai/listicle-ai-dataset.csv) if you want to check my work.
