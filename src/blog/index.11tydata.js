const U = "https://stefantasevski.com";
export default {
  eleventyComputed: {
    schemaJson: (data) => JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Blog", "@id": U + "/blog/", url: U + "/blog/", name: data.title, description: data.description,
          isPartOf: data.schema.website, author: data.schema.person, publisher: data.schema.person, inLanguage: "en",
          blogPost: (data.collections.posts || []).map((p) => ({ "@type": "BlogPosting", "@id": U + p.url + "#article", url: U + p.url, headline: p.data.title, datePublished: p.date.toISOString() })),
        },
        data.schema.breadcrumb([["Blog", "/blog/"]]),
      ],
    }),
  },
};
