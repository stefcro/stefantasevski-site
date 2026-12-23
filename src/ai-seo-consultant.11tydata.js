const U = "https://stefantasevski.com";
const faq = [
  ["What does an AI SEO consultant do?", "An AI SEO consultant works on getting your brand named and cited in AI answers from ChatGPT, Perplexity, Google AI Overviews and AI Mode. That means checking what those tools say about your category today, fixing technical issues that stop AI crawlers from reading your site, creating content they can cite, and earning mentions on the sources they already trust."],
  ["Is AI SEO the same as GEO?", "Mostly, yes. GEO (generative engine optimization), AI SEO, AEO and LLM SEO are different names for the same work: getting found and recommended in AI-generated answers. I use AI SEO and GEO."],
  ["Do I still need regular SEO?", "Yes. AI search tools run their own web searches, and in <a href=\"/blog/nofollow-backlinks-ai-search-visibility/\">my study of 82 brands</a> organic traffic was the strongest predictor of AI citations (0.89). Strong Google SEO is still the base, so I work on both together."],
  ["How long does AI SEO take to show results?", "Technical fixes and new pages can be picked up fairly quickly, because AI search tools fetch pages live. Authority from mentions and links takes months. I track citations every month so you can see what is moving."],
  ["Can you guarantee my brand will appear in ChatGPT?", "No. Nobody controls what AI tools say, and anyone who guarantees it is guessing. What I can do is fix what stops you being picked, get you onto the sources AI already uses, and measure the change."],
  ["What is in the free AI SEO roadmap?", "I check how ChatGPT, Perplexity and Google's AI answer a set of buyer questions in your category, where you and your competitors show up, and whether AI crawlers can read your site. You get a short plan by email with the fixes I'd make first. No call needed."],
];
export default {
  faq,
  eleventyComputed: {
    schemaJson: (data) => JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage", "@id": U + "/ai-seo-consultant/", url: U + "/ai-seo-consultant/",
          name: data.title, description: data.description, isPartOf: data.schema.website,
          about: { "@id": U + "/ai-seo-consultant/#service" }, author: data.schema.person,
          breadcrumb: { "@id": U + "/ai-seo-consultant/#breadcrumb" },
        },
        {
          "@type": "ProfessionalService", "@id": U + "/ai-seo-consultant/#service",
          name: "AI SEO consulting by Stefan Tasevski",
          serviceType: ["AI SEO consulting", "Generative engine optimization (GEO)", "Technical SEO"],
          description: "AI SEO and GEO consulting for B2B and eCommerce brands: AI visibility audits, technical SEO for AI crawlers, content that AI search cites, and mentions and links on the sources ChatGPT, Perplexity and Google AI Overviews use.",
          url: U + "/ai-seo-consultant/", image: U + "/assets/stefan.webp",
          provider: data.schema.person, founder: data.schema.person, areaServed: "Worldwide",
          address: { "@type": "PostalAddress", addressLocality: "Skopje", addressCountry: "MK" },
          knowsAbout: ["AI SEO", "Generative Engine Optimization", "ChatGPT search", "Google AI Overviews", "Perplexity", "Technical SEO", "Structured data", "Digital PR"],
          hasOfferCatalog: {
            "@type": "OfferCatalog", name: "AI SEO services",
            itemListElement: [
              ["AI visibility audit", "Buyer questions run through ChatGPT, Perplexity and Google AI Overviews to record who gets named, which pages get cited and where the brand is missing."],
              ["Technical SEO for AI crawlers", "AI bot access in robots.txt and firewalls, content readable without JavaScript, schema, sitemaps, canonicals and llms.txt."],
              ["Content for AI citations", "Answer-first pages, honest comparison and best-of pages, and fresh, specific facts AI search can cite."],
              ["Mentions and links", "Getting onto the lists and sources AI already cites for a category, plus digital PR and link building."],
            ].map(([name, description]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name, description } })),
          },
          makesOffer: { "@type": "Offer", price: "0", priceCurrency: "USD", itemOffered: { "@id": U + "/ai-seo-roadmap/#service" } },
        },
        { ...data.schema.breadcrumb([["AI SEO consultant", "/ai-seo-consultant/"]]), "@id": U + "/ai-seo-consultant/#breadcrumb" },
        data.schema.faq("/ai-seo-consultant/", faq),
      ],
    }),
  },
};
