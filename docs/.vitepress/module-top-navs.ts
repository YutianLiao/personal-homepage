import learningSidebars from "./learning-sidebars.json";
import modulesRegistry from "./learning-modules.json";
import { pathMatchesPrefix } from "./theme/utils/route";

export type ModuleTopNavChild = {
  label: string;
  href: string;
};

export type ModuleTopNavItem =
  | { type: "link"; label: string; href: string }
  | { type: "part"; label: string; children: ModuleTopNavChild[] };

export type ModuleTopNavSection = {
  id: string;
  match: (path: string) => boolean;
  items: ModuleTopNavItem[];
};

type SidebarLeaf = { text: string; link?: string; items?: SidebarLeaf[]; collapsed?: boolean };

type LearningModuleConfig = {
  id: string;
  title: string;
  sourceDir: string;
  route: string;
  flat?: boolean;
};

function fromSidebar(entries: SidebarLeaf[]): ModuleTopNavItem[] {
  return entries.map((entry) => {
    if (entry.items?.length) {
      return {
        type: "part" as const,
        label: entry.text,
        children: entry.items
          .filter((child): child is SidebarLeaf & { link: string } => Boolean(child.link))
          .map((child) => ({ label: child.text, href: child.link }))
      };
    }
    return {
      type: "link" as const,
      label: entry.text,
      href: entry.link ?? "#"
    };
  });
}

const sidebarMap = learningSidebars as Record<string, SidebarLeaf[]>;
const registeredModules = modulesRegistry.modules as LearningModuleConfig[];

export const moduleTopNavs: ModuleTopNavSection[] = registeredModules.map((mod) => {
  const routeKey = mod.route.endsWith("/") ? mod.route : `${mod.route}/`;
  const prefix = mod.route.replace(/\/$/, "") || `/${mod.id}`;
  return {
    id: mod.id,
    match: (path: string) => pathMatchesPrefix(path, prefix),
    items: fromSidebar(sidebarMap[routeKey] ?? [])
  };
});

/** Gallery 总览 / Interest Journey / Demo 无 ModuleTopNav；由 learning-modules.json 自动驱动。 */
export function getModuleTopNav(path: string): ModuleTopNavSection | null {
  const normalized = path.replace(/\/$/, "") || "/";
  if (normalized === "/learning") return null;
  return moduleTopNavs.find((section) => section.match(path)) ?? null;
}
