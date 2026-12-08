type ArticleJsonLdProps = {
  headline: string;
  description?: string;
  url: string;
  inLanguage: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
  authorName: string;
  authorUrl?: string;
};

// Server-rendered BlogPosting JSON-LD. Escaping "<" keeps the payload from closing the script tag.
export default function ArticleJsonLd({
  headline,
  description,
  url,
  inLanguage,
  datePublished,
  dateModified,
  image,
  authorName,
  authorUrl,
}: ArticleJsonLdProps) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline,
    ...(description ? { description } : {}),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    inLanguage,
    datePublished,
    ...(dateModified ? { dateModified } : {}),
    ...(image ? { image } : {}),
    author: {
      "@type": "Person",
      name: authorName,
      ...(authorUrl ? { url: authorUrl } : {}),
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
