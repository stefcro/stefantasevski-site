---
title: "Do Nofollow Backlinks Influence AI Search Visibility? I Checked 82 Brands"
description: "I pulled link data and AI citations for 82 SaaS brands from Ahrefs. Nofollow links track AI citations as closely as followed links, but once you control for size the effect disappears."
date: 2026-12-17
tags: ["GEO", "Link Building", "Research"]
ogTitle: "Do nofollow links help AI visibility?"
ogKicker: "Original data · 82 brands"
image: /assets/blog/nofollow-ai/cover-nofollow-ai.webp
researchMetric: "0.89"
researchMetricLabel: "correlation between organic traffic and AI citations. Nofollow links added nothing once size was controlled"
researchSample: "82 SaaS brands · 4 AI platforms"
draft: false
---

Short answer: in my data, nofollow links don't add anything to AI visibility once you account for how big and visible a site already is. Brands with lots of nofollow links do get cited more by ChatGPT, AI Overviews, AI Mode and Perplexity. But those brands also have lots of followed links and lots of organic traffic, and that's what explains it.

Here's how I got there.

## Why I looked at this

The "nofollow doesn't matter" rule comes from Google's link graph. AI answers work differently. They pull from Reddit, Wikipedia, YouTube, review sites and forums, and almost all links on those sites are nofollow or UGC. So it's fair to ask if a nofollow mention on a site an LLM reads a lot does more than it used to.

A few large studies already point in this direction. [Semrush's backlinks and AI search study](https://www.semrush.com/blog/backlinks-ai-search-study) found nofollow links correlated with AI visibility about as much as followed links. [Ahrefs' study of 75,000 brands](https://ahrefs.com/blog/ai-overview-brand-correlation/) found branded web mentions (0.664) correlated with AI Overview visibility much more strongly than backlinks (0.218).

I wanted my own numbers, and I wanted to check one thing those headlines skip: are nofollow links doing anything, or do they just come with being a big brand?

## How I ran it

- **82 SaaS brands** across SEO tools, email marketing, social media tools, PR software, analytics, CRM and AI writing. The smallest had about 1,400 followed referring domains, the largest about 319,000.
- **Link data from Ahrefs:** followed referring domains, nofollow-only referring domains (domains that link to the brand only with nofollow, UGC or sponsored links), Domain Rating and estimated organic traffic.
- **AI citations from Ahrefs:** how many times each domain was cited as a source in ChatGPT, Google AI Overviews, Google AI Mode and Perplexity answers in Ahrefs' prompt database.
- **All data pulled on December 15, 2026.**
- I used Spearman correlation, because a few giants like HubSpot and Cision would distort a normal Pearson correlation. Then I ran a regression and a size-adjusted comparison to separate nofollow links from overall size.

This is a correlation study, not a controlled experiment. More on that at the end.

## Result 1: nofollow links correlate as strongly as followed links

<figure class="tool-shot"><img src="/assets/blog/nofollow-ai/nofollow-ai-correlations.webp" alt="Bar chart of Spearman correlations with total AI citations across 82 SaaS brands: organic traffic 0.89, nofollow referring domains 0.82, followed referring domains 0.82, Domain Rating 0.75" width="1600" height="900" loading="lazy"><figcaption>Correlation with total AI citations across four platforms. Data from Ahrefs, December 15, 2026.</figcaption></figure>

Taken alone, this looks like a win for nofollow links. Nofollow referring domains correlated with AI citations at 0.82, the same as followed referring domains. It held on every platform:

<div class="table-wrap"><table class="kw-table">
<thead><tr><th>Platform</th><th>Followed RDs</th><th>Nofollow RDs</th></tr></thead>
<tbody>
<tr><td>ChatGPT</td><td>0.85</td><td>0.85</td></tr>
<tr><td>Google AI Overviews</td><td>0.75</td><td>0.75</td></tr>
<tr><td>Google AI Mode</td><td>0.81</td><td>0.82</td></tr>
<tr><td>Perplexity</td><td>0.78</td><td>0.78</td></tr>
</tbody></table></div>

But look at how the two link counts relate to each other: 0.97. A brand with a lot of followed links almost always has a lot of nofollow links too. They're measuring the same thing, which is how much of the web talks about you. So this chart can't tell you which link type matters.

## Result 2: once you adjust for size, the nofollow effect disappears

To pull them apart, I looked at the share of a brand's linking domains that are nofollow-only. Across the 82 brands it ranged from 8% (MailerLite) to 47% (KeySearch), with a median of 25%.

If nofollow links helped on their own, brands with a higher nofollow share should get more AI citations for their size. They don't.

<figure class="tool-shot"><img src="/assets/blog/nofollow-ai/nofollow-share-vs-ai-citations.webp" alt="Scatter plot of 82 SaaS brands showing nofollow share of linking domains on the x axis and AI citations per 1,000 followed referring domains on the y axis, with no visible pattern" width="1600" height="900" loading="lazy"><figcaption>Each dot is a brand. Spearman ρ = −0.10 (p = 0.38), so no meaningful relationship.</figcaption></figure>

A few more checks pointed the same way:

- **Raw nofollow share vs citations was −0.61.** That looks like nofollow links hurt, but it's a size effect. Smaller sites have a higher nofollow share because they get fewer editorial links, and they also get fewer citations.
- **In a regression** with followed links, nofollow links and organic traffic together, only organic traffic was significant (p < 0.001). Nofollow links weren't (p = 0.48). Neither were followed links once traffic was in the model (p = 0.20). The model explained 85% of the variation in citations (in log terms).
- **Inside size groups the results went both ways.** I split the brands into three groups by followed referring domains. In the small group, brands with a higher nofollow share had fewer citations (median 100 vs 343). In the middle and large groups they had more (679 vs 554, and 3,584 vs 1,865). That's noise, not a pattern.

## Result 3: links without search visibility didn't turn into citations

The strongest single predictor was organic traffic (0.89). Two brands show this well:

- **Hotjar** has about 72,000 followed referring domains and only 353 AI citations across the four platforms.
- **Matomo** has about 73,000 followed referring domains and 542 citations.

Both have huge link profiles but relatively low organic traffic in Ahrefs' estimates. Compare that to Metricool, with about 18,000 followed referring domains, 623,000 estimated monthly organic visits and 6,928 citations.

ChatGPT, AI Mode and Perplexity search the web before they answer, so pages that already rank have a head start. Links still matter, but mostly because they help you rank. A link that doesn't help you rank or get read doesn't show up in AI answers by itself.

## What I'd do with this

- **Don't build nofollow links for AI visibility as a tactic.** I found no evidence they add anything on their own.
- **Don't avoid them either.** A nofollow mention on Reddit, a review site or a news article can still send traffic and put your brand name in the text LLMs read. My data can't measure that part, because it counts links, not brand mentions in the surrounding text.
- **Judge a link by whether people would read the page it's on.** Follow or nofollow is the less important question.
- **Keep working on the pages that rank.** That's where most AI citations came from in this data.

## Limits

- 82 brands, all SaaS. Other industries could behave differently.
- Correlation only. I didn't change anything and measure the result.
- AI citations come from Ahrefs' prompt sets, not every question people ask.
- "Nofollow-only domains" is how Ahrefs counts it. A domain with both a followed and a nofollow link counts as followed.
- One snapshot, December 15, 2026.

A proper controlled test would mean building nofollow links to a set of test pages, leaving a matching set alone, and tracking AI citations for both over a couple of months. I'm planning to run that and will update this post with the results.
