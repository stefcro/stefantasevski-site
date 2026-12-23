// Helpers for page-level JSON-LD. Every page points back to the one Person
// entity defined on the homepage (https://stefantasevski.com/#person).
const U = "https://stefantasevski.com";
export default {
  person: { "@type": "Person", "@id": U + "/#person", name: "Stefan Tasevski", url: U + "/" },
  website: { "@id": U + "/#website" },
  breadcrumb: (items) => ({
    "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"], ...items].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: U + path })),
  }),
  faq: (url, faq) => ({
    "@type": "FAQPage",
    "@id": U + url + "#faq",
    mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })),
  }),
};
