const U = "https://stefantasevski.com";
const cases = [
  ["/case-studies/german-ecommerce/", "298 top-3 rankings and 20× more buyer traffic for a German eCommerce brand"],
  ["/case-studies/tyres-online/", "Ranking #1 for “tyres online”"],
];
export default {
  eleventyComputed: {
    schemaJson: (data) => JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage", "@id": U + "/case-studies/", url: U + "/case-studies/", name: data.title, description: data.description,
          isPartOf: data.schema.website, author: data.schema.person,
          mainEntity: { "@type": "ItemList", numberOfItems: cases.length, itemListElement: cases.map(([path, name], i) => ({ "@type": "ListItem", position: i + 1, url: U + path, name, item: { "@id": U + path + "#article" } })) },
        },
        data.schema.breadcrumb([["Case studies", "/case-studies/"]]),
      ],
    }),
  },
};
