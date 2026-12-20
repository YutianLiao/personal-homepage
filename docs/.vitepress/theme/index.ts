import { defineAsyncComponent } from "vue";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import Layout from "./Layout.vue";
import AsyncLoadingPlaceholder from "./components/AsyncLoadingPlaceholder.vue";
import GalleryNavGroup from "./components/GalleryNavGroup.vue";
import HomeMathPiece from "./components/HomeMathPiece.vue";
import MiscFamilyGallery from "./components/MiscFamilyGallery.vue";
import SectionGallery from "./components/SectionGallery.vue";
import "katex/dist/katex.min.css";
import "./custom.css";

function createAsyncDemo(loader: () => Promise<unknown>) {
  return defineAsyncComponent({
    loader: loader as () => Promise<{ default: never }>,
    loadingComponent: AsyncLoadingPlaceholder,
    delay: 140,
    timeout: 15000
  });
}

const theme: Theme = {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component("GalleryNavGroup", GalleryNavGroup);
    app.component(
      "demo-tokenizer",
      createAsyncDemo(() => import("./components/demos/TokenizerDemo.vue"))
    );
    app.component(
      "demo-sudoku",
      createAsyncDemo(() => import("./components/demos/sudoku/SudokuDemo.vue"))
    );
    app.component(
      "demo-laser-box",
      createAsyncDemo(() => import("./components/demos/laser-box/LaserBoxDemo.vue"))
    );
    app.component(
      "knowledge-planet",
      createAsyncDemo(() => import("./components/knowledge-planet/KnowledgePlanet.vue"))
    );
    app.component("HomeMathPiece", HomeMathPiece);
    app.component("MiscFamilyGallery", MiscFamilyGallery);
    app.component("SectionGallery", SectionGallery);
  }
};

export default theme;
