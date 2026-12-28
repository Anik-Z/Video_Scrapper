// Serializes structured data. Escaping "<" prevents a "</script>" inside a string from closing the tag.
// Input is always our own static objects, never user content.
export function JsonLd({ data }: { data: object | object[] }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
