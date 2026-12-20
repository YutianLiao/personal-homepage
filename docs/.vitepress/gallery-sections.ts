import learningModulesConfig from "./learning-modules.json";
import { normalizeRoutePath, pathMatchesPrefix } from "./theme/utils/route";

export type GalleryItem = {
  title: string;
  description: string;
  link: string;
  cover: string;
};

export type GallerySection = {
  id: string;
  title: string;
  link: string;
  eyebrow: string;
  introduction: string;
  activePrefixes: string[];
  items: GalleryItem[];
};

export const gallerySections: GallerySection[] = [
  {
    id: "interest-journey",
    title: "Interest Journey",
    link: "/interest-journey/",
    eyebrow: "Interest is the seed of discovery",
    introduction: "Two ways of tracing what I am learning, collecting, and connecting.",
    activePrefixes: ["/interest-journey/"],
    items: [
      {
        title: "Learning Archive",
        description: "A curated archive of courses, books, institutions, and resources worth returning to.",
        link: "/interest-journey/learning-archive",
        cover: "/gallery/interest-journey/learning-archive.webp"
      },
      {
        title: "Knowledge Planet",
        description: "An interactive constellation of topics and ideas, arranged as a navigable 3D knowledge map.",
        link: "/interest-journey/knowledge-planet",
        cover: "/gallery/interest-journey/knowledge-planet.webp"
      }
    ]
  },
  {
    id: "learning",
    title: "Learning",
    link: "/learning/",
    eyebrow: "Learning never exhausts the mind",
    introduction: "Long-form learning paths and self-contained notes, written to make difficult ideas reusable.",
    activePrefixes: [
      "/learning/",
      ...learningModulesConfig.modules.map((m) => m.route),
    ],
    items: [
      {
        title: "Hello Agent",
        description: "A structured path through the mathematical and algorithmic foundations of intelligent agents.",
        link: "/hello-agent/",
        cover: "/gallery/learning/hello-agent.webp"
      },
      {
        title: "My Notes",
        description: "Complete course and study notes, with one focused subject collected in each Markdown document.",
        link: "/my-notes/",
        cover: "/gallery/learning/my-notes.webp"
      }
    ]
  },
  {
    id: "demos",
    title: "Demo",
    link: "/demos/",
    eyebrow: "Try, and see",
    introduction: "Small interactive laboratories for seeing algorithms and systems behave.",
    activePrefixes: ["/demos/"],
    items: [
      {
        title: "Tokenizer Visualizer",
        description: "Compare tokenization algorithms and inspect tokens, IDs, byte values, and vocabulary behavior.",
        link: "/demos/tokenizer/",
        cover: "/gallery/demos/tokenizer.webp"
      },
      {
        title: "Sudoku Lab",
        description: "A focused Sudoku arena with multiple puzzle banks, timing, records, and local progress.",
        link: "/demos/sudoku/",
        cover: "/gallery/demos/sudoku.webp"
      },
      {
        title: "Laser Box",
        description: "Fire perimeter lasers into a dark optical chamber and deduce every hidden 45° mirror by pure reflection logic.",
        link: "/demos/laser-box/",
        cover: "/gallery/demos/laser-box.webp"
      }
    ]
  }
];

export function getGallerySection(id: string): GallerySection | undefined {
  return gallerySections.find((section) => section.id === id);
}

export function getGallerySectionForPath(path: string): GallerySection | undefined {
  return gallerySections.find((section) =>
    section.activePrefixes.some((prefix) => pathMatchesPrefix(path, prefix))
  );
}

/**
 * Section overview (landing) page only: /interest-journey/, /learning/, /demos/.
 * The gallery "On this page" aside (subpage list) is exclusive to these pages;
 * content subpages (learning articles, learning-archive) keep their own outline.
 */
export function getGalleryOverviewSection(path: string): GallerySection | undefined {
  const normalized = normalizeRoutePath(path);
  return gallerySections.find(
    (section) => normalizeRoutePath(section.link) === normalized
  );
}

export function isGalleryAsidePath(path: string, pageClass?: string): boolean {
  const pc = pageClass ?? "";
  if (pc.includes("demo-page") || pc.includes("knowledge-planet-page")) return false;
  return Boolean(getGalleryOverviewSection(path));
}
