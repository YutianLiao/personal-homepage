declare module "vitepress/theme-without-fonts" {
  import DefaultTheme from "vitepress/theme";
  export default DefaultTheme;
}

declare module "virtual:kp-formulas" {
  export interface RenderedFormula {
    label: string;
    html: string;
  }
  export const KP_FORMULAS: RenderedFormula[];
}
