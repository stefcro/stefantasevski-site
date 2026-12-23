export default {
  layout: "post.njk",
  tags: ["posts"],
  permalink: (data) => (data.draft ? false : `/blog/${data.page.fileSlug}/`),
  eleventyComputed: {
    // Article structured data for every post
    schemaJson: (data) => JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: data.title,
      description: data.description,
      datePublished: data.page.date?.toISOString?.(),
      dateModified: (data.updated ? new Date(data.updated) : data.page.date)?.toISOString?.(),
      ...(data.image ? { image: data.site.url + data.image } : {}),
      ...(data.tags?.includes("Research") ? { isPartOf: { "@type": "CollectionPage", "@id": data.site.url + "/research/", name: "AI SEO research" } } : {}),
      keywords: (data.tags || []).filter((t) => t !== "posts").join(", "),
      author: { "@type": "Person", "@id": data.site.url + "/#person", name: "Stefan Tasevski", url: data.site.url + "/" },
      publisher: { "@id": data.site.url + "/#person" },
      mainEntityOfPage: data.site.url + `/blog/${data.page.fileSlug}/`,
    }),
  },
};
