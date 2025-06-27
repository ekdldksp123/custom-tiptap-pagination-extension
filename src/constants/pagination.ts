import { Node as PMNode } from '@tiptap/pm/model';
/**
 * @file /src/constants/pagination.ts
 * @name Pagination
 * @description Pagination constants.
 */

export const PAGINATION_EXTENSION_NAME = 'pagination' as const;

export const MIN_PARAGRAPH_HEIGHT = 40;

/**
 * Get the effective height of a DOM element, considering computed styles and minimum requirements.
 *
 * @param domNode - The DOM element to measure.
 * @param node - The corresponding ProseMirror node.
 * @param paragraphType - The paragraph node type from schema.
 * @returns {number} The effective height of the element.
 */
export const getEffectiveHeight = (domNode: HTMLElement, node: PMNode, paragraphType: any): number => {
  const { height } = domNode.getBoundingClientRect();

  // 실제 렌더링된 높이가 있으면 사용
  if (height > 0) {
    return height;
  }

  // 빈 요소의 경우 computed style에서 더 정확한 값 계산
  if (node.type === paragraphType || node.isTextblock) {
    const computedStyle = window.getComputedStyle(domNode);

    // line-height 우선 사용
    const lineHeight = parseFloat(computedStyle.lineHeight);
    if (lineHeight && !Number.isNaN(lineHeight)) {
      return Math.max(lineHeight, MIN_PARAGRAPH_HEIGHT);
    }

    // font-size로 대체 계산
    const fontSize = parseFloat(computedStyle.fontSize);
    if (fontSize && !Number.isNaN(fontSize)) {
      // 일반적으로 line-height는 font-size의 1.2~1.5배
      const estimatedLineHeight = fontSize * 1.4;
      return Math.max(estimatedLineHeight, MIN_PARAGRAPH_HEIGHT);
    }
  }

  // 최종 fallback
  return MIN_PARAGRAPH_HEIGHT;
};
