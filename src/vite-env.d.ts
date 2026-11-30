/// <reference types="vite/client" />

import type Lenis from "lenis";

declare global {
  interface Window {
    /** The page's Lenis instance (WorksStack and anchor links use it). Absent with reduced motion. */
    __lenis?: Lenis;
  }
}

export {};
