/// <reference types="vite/client" />
import "vitepress";

declare module "vitepress" {
  interface PageData {
    readingTime?: string;
    readingTimeMinutes?: number;
  }
}
