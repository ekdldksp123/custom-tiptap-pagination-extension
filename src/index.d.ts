/**
 * @file /src/index.d.ts
 * @name index.d.ts
 * @description TypeScript types for the package
 */

import type { Extension, Node } from '@tiptap/core';
import { PaginationOptions } from './PaginationExtension';

declare module 'inline-extension-pagination' {
  export const PageNode: Node;
  export const BodyNode: Node;
  export const HeaderFooterNode: Node;

  const Pagination: Extension<PaginationOptions>;
  export default Pagination;
}
