/**
 * @file /src/constants/page.ts
 * @name Page
 * @description Constants for page nodes in the editor.
 */

import { NodeAttributes } from '../types/node';
import { PageNodeAttributes } from '../types/page';

import { DEFAULT_PAGE_BORDER_CONFIG } from './pageBorders';
import { DEFAULT_PAPER_COLOUR } from './paperColours';
import { DEFAULT_PAPER_ORIENTATION } from './paperOrientation';
import { DEFAULT_PAPER_SIZE } from './paperSize';

export const PAGE_NODE_NAME = 'page' as const;

export const PAGE_NODE_ATTR_KEYS = {
  paperSize: 'paperSize',
  paperColour: 'paperColour',
  paperOrientation: 'paperOrientation',
  pageBorders: 'pageBorders',
} as const;

export const PAGE_ATTRIBUTES: NodeAttributes<PageNodeAttributes> = {
  paperSize: { default: DEFAULT_PAPER_SIZE },
  paperColour: { default: DEFAULT_PAPER_COLOUR },
  paperOrientation: { default: DEFAULT_PAPER_ORIENTATION },
  pageBorders: { default: DEFAULT_PAGE_BORDER_CONFIG },
};

// ====== Page Gap ======

export const DEFAULT_PAGE_GAP = 12;
