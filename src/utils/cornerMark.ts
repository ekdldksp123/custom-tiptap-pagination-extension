/* eslint-disable import/prefer-default-export */
/**
 * @file /src/utils/cornerMark.ts
 * @name createCornerMark
 * @description Utility function for creating corner marks.
 */

import { px } from './units';

export const MARKER_SIZE = 32;

export const createCornerMark = (position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right', markSize = MARKER_SIZE): HTMLDivElement => {
  const markSizePx = px(markSize);

  const mark = document.createElement('div');
  mark.style.position = 'absolute';
  mark.style.width = markSizePx;
  mark.style.height = markSizePx;
  mark.style.pointerEvents = 'none';

  const borderStyle = '2px solid #d9d9d9';

  switch (position) {
    case 'top-left':
      mark.style.borderBottom = borderStyle;
      mark.style.borderRight = borderStyle;
      break;
    case 'top-right':
      mark.style.borderBottom = borderStyle;
      mark.style.borderLeft = borderStyle;
      break;
    case 'bottom-left':
      mark.style.borderTop = borderStyle;
      mark.style.borderRight = borderStyle;
      break;
    case 'bottom-right':
      mark.style.borderTop = borderStyle;
      mark.style.borderLeft = borderStyle;
      break;
    default:
      break;
  }

  return mark;
};
