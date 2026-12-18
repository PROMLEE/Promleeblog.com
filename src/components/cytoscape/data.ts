type SitemapNode = {
  data: {
    id: string;
    label: string;
    type: string;
    url: string;
    size: number;
    font: number;
  };
};

type SitemapEdge = {
  data: {
    source: string;
    target: string;
    label: string;
  };
};

export function buildSitemapElements(links: PostResponse.GetLinks["data"]) {
  const nodeSize1 = 20;
  const nodeSize2 = 17;
  const nodeSize3 = 10;
  const fontSize1 = 7;
  const fontSize2 = 6;
  const fontSize3 = 4;
  const nodes: SitemapNode[] = [];
  const edges: SitemapEdge[] = [];

  links.forEach((category) => {
    nodes.push({
      data: {
        id: category.url,
        label: category.nameko,
        type: "category",
        url: `/blog/${category.url}`,
        size: nodeSize1,
        font: fontSize1,
      },
    });
    category.Subject.forEach((sub) => {
      nodes.push({
        data: {
          id: category.url + sub.url,
          label: sub.nameko,
          type: "sub",
          url: `/blog/${category.url}/${sub.url}`,
          size: nodeSize2,
          font: fontSize2,
        },
      });
      edges.push({
        data: {
          source: category.url,
          target: category.url + sub.url,
          label: "sub",
        },
      });
      sub.Series.forEach((series) => {
        nodes.push({
          data: {
            id: category.url + sub.url + series.url,
            label: series.nameko,
            type: "series",
            url: `/blog/${category.url}/${sub.url}`,
            size: nodeSize3,
            font: fontSize3,
          },
        });
        edges.push({
          data: {
            source: category.url + sub.url,
            target: category.url + sub.url + series.url,
            label: "to series",
          },
        });
      });
    });
  });

  return {
    nodes,
    edges,
  };
}
