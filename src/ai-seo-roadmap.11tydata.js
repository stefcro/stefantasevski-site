const U = "https://stefantasevski.com";
const faq = [
  ["Is the AI SEO roadmap really free?", "Yes. It’s how I start working with new clients, and there’s no obligation to hire me afterwards."],
  ["Do I need to get on a call?", "No. Everything happens by email. If you want to talk it through afterwards, we can."],
  ["How is this different from the AI visibility checker?", "The <a href=\"/ai-visibility-tool/\">AI visibility checker</a> is automated and only looks at your site. The roadmap is a manual review: I look at real AI answers for your category and compare your brand with your competitors."],
  ["Who is the roadmap for?", "B2B, SaaS and eCommerce brands that already get some traffic from Google and want to know where they stand in AI search, and what to do about it."],
];
export default {
  faq,
  eleventyComputed: {
    schemaJson: (data) => JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage", "@id": U + "/ai-seo-roadmap/", url: U + "/ai-seo-roadmap/",
          name: data.title, description: data.description, isPartOf: data.schema.website,
          about: { "@id": U + "/ai-seo-roadmap/#service" }, author: data.schema.person,
          breadcrumb: { "@id": U + "/ai-seo-roadmap/#breadcrumb" },
          potentialAction: { "@type": "CommunicateAction", name: "Request a free AI SEO roadmap", target: U + "/ai-seo-roadmap/#roadmap" },
        },
        {
          "@type": "Service", "@id": U + "/ai-seo-roadmap/#service",
          name: "Free AI SEO roadmap", serviceType: "AI SEO audit",
          description: "A manual review of how ChatGPT, Perplexity and Google's AI answer buyer questions in your category, where your brand and competitors show up, and whether AI crawlers can read your site, with a short, ordered plan of fixes sent by email.",
          url: U + "/ai-seo-roadmap/", provider: data.schema.person, areaServed: "Worldwide",
          isRelatedTo: { "@id": U + "/ai-seo-consultant/#service" },
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock", url: U + "/ai-seo-roadmap/#roadmap" },
        },
        { ...data.schema.breadcrumb([["AI SEO consultant", "/ai-seo-consultant/"], ["Free AI SEO roadmap", "/ai-seo-roadmap/"]]), "@id": U + "/ai-seo-roadmap/#breadcrumb" },
        data.schema.faq("/ai-seo-roadmap/", faq),
      ],
    }),
  },
};
