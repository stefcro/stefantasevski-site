---
title: "A $130 Billion Company Just Got Hit by Google. Here's What Went Wrong"
description: "Fortinet reportedly got a Google manual action after scaling glossary pages, self-ranking lists and machine-translated folders. What happened and what I take from it."
date: 2026-12-07
tags: ["Google Penalties", "AEO", "Content Strategy"]
draft: false
---

Search "Fortinet" on Google right now and you won't find fortinet.com at the top. You get LinkedIn, Wikipedia, a training institute and one deep page from their site. The homepage is gone.

Fortinet is a cybersecurity company in Sunnyvale worth around $130 billion. It reports $6.8 billion in revenue and employs more than 14,000 people. Big brands like this almost never lose their own brand query.

<figure class="tool-shot"><img src="/assets/blog/fortinet/fortinet-google-serp.webp" alt="Google results for the query Fortinet, with the fortinet.com homepage missing from the top results" width="1032" height="754" loading="lazy"><figcaption>Google Search screenshot for "Fortinet", December 2026. The homepage isn't in the results.</figcaption></figure>

## Who spotted it

Lily Ray noticed it first. She didn't name the company, but she described what she saw in detail:

<blockquote class="twitter-tweet" data-dnt="true" data-align="center"><p>I noticed another B2B company worth more than $100 billion (yes, you read that right) got hit by Google in the last few days, and I believe this one was a manual action Google's webspam team likely issued across multiple parts of the site.</p><a href="https://twitter.com/lilyraynyc/status/2129676212234813938">View the post on X</a></blockquote>
<script async src="https://platform.twitter.com/widgets.js" charset="utf-8"></script>

[Barry Schwartz covered it on Search Engine Roundtable](https://www.seroundtable.com/billion-dollar-google-penalty-42701.html) and the thread on r/SEO picked it up from there:

<blockquote class="reddit-embed-bq" data-embed-height="320"><a href="https://www.reddit.com/r/SEO/comments/1yfbyk2/wow_130_billion_public_company_penalized_by/">Wow, $130 billion public company penalized by Google</a><br> in <a href="https://www.reddit.com/r/SEO/">r/SEO</a></blockquote>
<script async src="https://embed.reddit.com/widgets.js" charset="UTF-8"></script>

One caveat before going further. Nobody outside Google, or without access to Fortinet's Search Console, knows for sure that this is a manual action. It looks like one. That's all anyone can say.

## What the site was doing

According to Lily, an agency was working on the site and the playbook had three parts:

- **Glossary pages at scale.** Hundreds of them in under a year, all targeting top-of-funnel keywords.
- **"Best of" lists in their own category.** Pages ranking the best products in the space, with Fortinet in first place. The goal was to get cited by AI tools.
- **The same pages in 10 country folders.** The site footer says many of them "may be machine translated", and Lily found the translations inconsistent and low quality.

For a few years this worked. Traffic went up and to the right.

<figure class="tool-shot"><img src="/assets/blog/fortinet/fortinet-organic-traffic-chart.webp" alt="Line chart of Fortinet's estimated organic traffic from 2022 to 2026, rising to a peak of about 2.4 million a month and falling to about 450 thousand in early December 2026" width="1600" height="900" loading="lazy"><figcaption>My chart, redrawn from Ahrefs estimates. The values are approximate.</figcaption></figure>

## How bad the damage is

Lily's numbers, from Ahrefs:

- Estimated organic traffic dropped about 53% in roughly a week.
- The glossary folder was close to half of all organic traffic. It's down about 60%.
- The homepage, the main product pages and the top glossary pages are deindexed. Lower-traffic pages in the same folders are still there.
- At folder level, that's around $900K a month in estimated traffic value gone.

The part that interests me most is AI search. Lily pulled Ahrefs Brand Radar data together with Claude, and the citations haven't all moved the same way:

<figure class="tool-shot"><img src="/assets/blog/fortinet/fortinet-ai-citations-vs-organic.webp" alt="Chart comparing organic traffic and AI citations before and after the drop: ChatGPT citations up 6%, AI Overview citations down 12%, AI Mode citations down 21%, organic traffic down 53%" width="1206" height="726" loading="lazy"><figcaption>Ahrefs data: organic traffic vs. AI citations, indexed to Nov 28, 2026.</figcaption></figure>

AI Mode citations are down 21% and AI Overviews are down 12%. Both run on Google's index, so that makes sense. ChatGPT citations haven't dropped yet. They're actually up 6%.

## What I take from this

Glenn Gabe put it plainly: "look no further than this case study as a great example of how those risky GEO/AEO tactics can destroy your SEO."

I agree, and I'd add a few things from my own work.

**AI visibility still sits on top of Google.** A lot of the GEO advice right now treats AI answers as a separate channel. This case shows they aren't. When Google pulled the pages, Google's own AI features lost citations within days. ChatGPT may follow later, or it may not, but I wouldn't bet a brand on it.

**Ranking yourself first is an old trick with a new name.** Self-serving "best of" lists were thin content before AI search existed. Calling it GEO doesn't change what it is.

**Volume is a signal too.** Hundreds of glossary pages in a year, copied into 10 machine-translated folders, is a pattern. Even if each page looks fine alone, the pattern is what gets noticed.

**Brand size doesn't protect you.** If a $130 billion company can lose its homepage for its own name, so can anyone.

Lily said it best: "The growth definitely looked great for a few years, not denying that. But this is the part where things get tricky: trying to recover what was lost, and rebuilding trust with Google after that."

If you're running content at scale for AI citations, check what you'd be left with if Google removed the pages it trusts least. If the answer is "most of the traffic", that's the risk you're carrying.
