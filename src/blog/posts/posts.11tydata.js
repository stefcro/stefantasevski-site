export default {
  layout: "post.njk",
  tags: ["posts"],
  permalink: (data) => (data.draft ? false : `/blog/${data.page.fileSlug}/`),
  eleventyComputed: {
    // Article structured data for every post
    schemaJson: (data) => JSON.stringify({ "@context": "https://schema.org", "@graph": [{
      "@type": "BlogPosting",
      "@id": data.site.url + `/blog/${data.page.fileSlug}/#article`,
      headline: data.title,
      description: data.description,
      datePublished: data.page.date?.toISOString?.(),
      dateModified: (data.updated ? new Date(data.updated) : data.page.date)?.toISOString?.(),
      image: [...(data.image ? [data.site.url + data.image] : []), data.site.url + `/og/blog-${data.page.fileSlug}.png`],
      keywords: (data.tags || []).filter((t) => t !== "posts").join(", "),
      author: { "@type": "Person", "@id": data.site.url + "/#person", name: "Stefan Tasevski", url: data.site.url + "/" },
      publisher: { "@id": data.site.url + "/#person" },
      mainEntityOfPage: data.site.url + `/blog/${data.page.fileSlug}/`,
      isPartOf: data.tags?.includes("Research")
        ? [{ "@id": data.site.url + "/blog/" }, { "@id": data.site.url + "/research/" }]
        : { "@id": data.site.url + "/blog/" },
    }, data.schema.breadcrumb([["Blog", "/blog/"], [data.title, `/blog/${data.page.fileSlug}/`]])] }),
  },
};
