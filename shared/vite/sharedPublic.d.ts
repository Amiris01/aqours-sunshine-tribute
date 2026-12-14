import type { Plugin } from 'vite'

/** Absolute path of shared/public. */
export declare const SHARED_PUBLIC: string

export interface SharedPublicOptions {
  /** Shared paths (relative to public/) this app does not use; a string is a path prefix. */
  exclude?: (string | RegExp)[]
}

/** Serve (dev) and copy (build) shared/public under the app's own public/ folder. */
export declare function sharedPublic(options?: SharedPublicOptions): Plugin

/** True when `rel` (a path relative to public/) exists in the app's public/ or in shared/public. */
export declare function publicFileExists(appRoot: string, rel: string): boolean
