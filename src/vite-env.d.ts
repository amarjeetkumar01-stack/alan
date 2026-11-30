/// <reference types="vite/client" />

import type Lenis from "lenis";

declare global {
  interface Window {
    /** The page's Lenis instance (the work stream and anchor links use it). Absent with reduced motion. */
    __lenis?: Lenis;
  }
}

export {};
