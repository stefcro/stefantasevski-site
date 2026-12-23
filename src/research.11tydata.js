const U = "https://stefantasevski.com";
export default {
  eleventyComputed: {
    schemaJson: (data) => {
      const studies = (data.collections.posts || []).filter((p) => (p.data.tags || []).includes("Research"));
      const article = (p) => ({
        "@type": "Article", "@id": U + p.url + "#article", url: U + p.url, headline: p.data.title,
        description: p.data.description, datePublished: p.date.toISOString(),
        ...(p.data.image ? { image: U + p.data.image } : {}),
        author: data.schema.person, publisher: data.schema.person,
      });
      const datasets = studies.filter((p) => p.data.researchDataset).map((p) => ({
        "@type": "Dataset", "@id": U + p.data.researchDataset + "#dataset",
        name: p.data.title + " (dataset)",
        description: `Data behind the study "${p.data.title}": ${p.data.researchSample}. ${p.data.description}`,
        url: U + p.url, creator: data.schema.person, datePublished: p.date.toISOString(),
        isBasedOn: "https://ahrefs.com/", isAccessibleForFree: true,
        distribution: { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: U + p.data.researchDataset },
        subjectOf: { "@id": U + p.url + "#article" },
      }));
      return JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage", "@id": U + "/research/", url: U + "/research/",
            name: data.title, description: data.description, isPartOf: data.schema.website,
            author: data.schema.person, about: ["AI search", "Generative engine optimization", "AI citations"],
            breadcrumb: { "@id": U + "/research/#breadcrumb" },
            mainEntity: { "@type": "ItemList", numberOfItems: studies.length, itemListElement: studies.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: article(p) })) },
          },
          ...datasets,
          { ...data.schema.breadcrumb([["Research", "/research/"]]), "@id": U + "/research/#breadcrumb" },
        ],
      });
    },
  },
};
