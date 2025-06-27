/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable import/no-extraneous-dependencies */
/* eslint-disable import/prefer-default-export */
/* eslint-disable no-console */
/* eslint-disable consistent-return */
/* eslint-disable no-plusplus */
/**
 * @file /src/utils/buildPageView.ts
 * @name BuildPageView
 * @description Utility functions for building the page view.
 */

import { NodeType, Node as PMNode, ResolvedPos } from '@tiptap/pm/model';
import { Transaction } from '@tiptap/pm/state';
import { EditorView } from '@tiptap/pm/view';
import { Editor } from '@tiptap/core';
// eslint-disable-next-line import/no-cycle
import { PaginationOptions } from '../PaginationExtension';
import { MIN_PARAGRAPH_HEIGHT } from '../constants/pagination';
import { NodePosArray } from '../types/node';
import { CursorMap } from '../types/cursor';
import { Nullable, Undefinable } from '../types/record';
import { MarginConfig } from '../types/page';
import {
  moveToNearestValidCursorPosition, moveToThisTextBlock, setSelection, setSelectionAtEndOfDocument,
} from './selection';
import { inRange } from './math';
import { getPaginationNodeAttributes } from './nodes/page/attributes/getPageAttributes';
import { isParagraphNode } from './nodes/paragraph';
import { isTextNode } from './nodes/text';
import { getPaginationNodeTypes } from './pagination';
import { isPageNumInRange } from './nodes/page/pageRange';
import { HeaderFooter, HeaderFooterNodeAttributes } from '../types/pageRegions';
import { getPageRegionNode } from './pageRegion/getAttributes';
import { getMaybeNodeSize } from './nodes/node';
import { isPageNode } from './nodes/page/page';
import { isHeaderFooterNode } from './nodes/headerFooter/headerFooter';
import { isBodyNode } from './nodes/body/body';
import { mmToPx } from './window';

/**
 * Builds a new document with paginated content.
 *
 * @param editor - The editor instance.
 * @param view - The editor view.
 * @param options - The pagination options.
 * @param changeType - The type of change (user input or initial load).
 * @returns {void}
 */
export const buildPageView = (editor: Editor, view: EditorView, options: PaginationOptions, changeType?: string): void => {
  const { state, dispatch } = view;
  const { doc } = state;

  try {
    // 추가 안전장치: 기본 구조 검증
    if (!doc || !editor || !view || !options) {
      console.warn('buildPageView: 필수 매개변수가 누락되었습니다');
      return;
    }

    if (!doc.content || doc.content.size === 0) {
      console.warn('buildPageView: 문서 내용이 비어있습니다');
      return;
    }

    // 스키마 검증
    const { schema } = state;
    if (!schema || !schema.nodes.page || !schema.nodes.body) {
      console.warn('buildPageView: 필요한 노드 타입이 스키마에 없습니다');
      return;
    }

    const contentNodes = collectContentNodes(doc);

    // 콘텐츠 노드가 없는 경우 처리
    if (!contentNodes || contentNodes.length === 0) {
      console.log('buildPageView: 처리할 콘텐츠 노드가 없습니다');
      return;
    }

    const nodeHeights = measureNodeHeights(view, contentNodes);

    // Record the cursor's old position
    const { tr, selection } = state;
    const oldCursorPos = selection.from;

    const { newDoc, oldToNewPosMap } = buildNewDocument(editor, options, contentNodes, nodeHeights, finalChangeType);

    // Compare the content of the documents
    if (!newDoc.content.eq(doc.content)) {
      tr.replaceWith(0, doc.content.size, newDoc.content);
      tr.setMeta('pagination', true);

      const newDocContentSize = newDoc.content.size;
      const newCursorPos = mapCursorPosition(contentNodes, oldCursorPos, oldToNewPosMap, newDocContentSize);
      paginationUpdateCursorPosition(tr, newCursorPos);
    }

    dispatch(tr);
  } catch (error) {
    console.error('Error updating page view. Details:', error);
    // 에러 발생 시에도 기본 페이지 구조 유지
    try {
      const { tr } = state;
      if (!tr.doc.content.size || tr.doc.content.size === 0) {
        // 완전히 비어있는 경우 기본 구조 생성
        const { schema } = state;
        const pageType = schema.nodes.page;
        const bodyType = schema.nodes.body;
        const paragraphType = schema.nodes.paragraph;

        if (pageType && bodyType && paragraphType) {
          const emptyParagraph = paragraphType.create();
          const bodyNode = bodyType.create({}, [emptyParagraph]);
          const pageNode = pageType.create({}, [bodyNode]);
          const newDoc = schema.topNodeType.create(null, [pageNode]);

          tr.replaceWith(0, tr.doc.content.size, newDoc.content);
          dispatch(tr);
        }
      }
    } catch (fallbackError) {
      console.error('페이지 구조 복구 중 에러 발생:', fallbackError);
    }
  }
};

/**
 * Collect content nodes and their existing positions.
 *
 * @param doc - The document node.
 * @returns {NodePosArray} The content nodes and their positions.
 */
const collectContentNodes = (doc: PMNode): NodePosArray => {
  const contentNodes: NodePosArray = [];
  doc.forEach((pageNode, pageOffset) => {
    if (isPageNode(pageNode)) {
      pageNode.forEach((pageRegionNode, pageRegionOffset) => {
        // Offsets in forEach loop start from 0, however, the child nodes of any given node
        // have a starting offset of 1 (for the first child)
        const truePageRegionOffset = pageRegionOffset + 1;

        if (isHeaderFooterNode(pageRegionNode)) {
          // Don't collect header/footer nodes
        } else if (isBodyNode(pageRegionNode)) {
          pageRegionNode.forEach((child, childOffset) => {
            // First child of body node (e.g. paragraph) has an offset of 1 more
            // than the body node itself.
            const trueChildOffset = childOffset + 1;

            contentNodes.push({ node: child, pos: pageOffset + truePageRegionOffset + trueChildOffset });
          });
        } else {
          contentNodes.push({ node: pageRegionNode, pos: pageOffset + truePageRegionOffset });
        }
      });
    } else {
      contentNodes.push({ node: pageNode, pos: pageOffset + 1 });
    }
  });

  return contentNodes;
};

/**
 * Calculates the margins of the element.
 *
 * @param element - The element to calculate margins for.
 * @returns {MarginConfig} The margins of the element.
 */
const calculateElementMargins = (element: HTMLElement): MarginConfig => {
  const style = window.getComputedStyle(element);
  return {
    top: parseFloat(style.marginTop),
    right: parseFloat(style.marginRight),
    bottom: parseFloat(style.marginBottom),
    left: parseFloat(style.marginLeft),
  };
};

/**
 * Get the effective height of a DOM element, considering computed styles and minimum requirements.
 *
 * @param domNode - The DOM element to measure.
 * @param node - The corresponding ProseMirror node.
 * @param paragraphType - The paragraph node type from schema.
 * @returns {number} The effective height of the element.
 */
const getEffectiveHeight = (domNode: HTMLElement, node: PMNode, paragraphType: NodeType): number => {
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

/**
 * Measure the heights of the content nodes.
 *
 * @param view - The editor view.
 * @param contentNodes - The content nodes and their positions.
 * @returns {number[]} The heights of the content nodes.
 */
const measureNodeHeights = (view: EditorView, contentNodes: NodePosArray): number[] => {
  const paragraphType = view.state.schema.nodes.paragraph;

  const nodeHeights = contentNodes.map(({ pos, node }) => {
    const domNode = view.nodeDOM(pos);
    if (domNode instanceof HTMLElement) {
      if (contentNodes.length > 10) {
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        domNode.offsetHeight; // Force reflow
      }

      const height = getEffectiveHeight(domNode, node, paragraphType);
      const margins = calculateElementMargins(domNode);
      const { top: marginTop, bottom: marginBottom } = margins;

      let effectiveHeight = height + marginTop;

      // 🔍 디버그 로깅 추가
      // console.log(`🔍 Node ${index}: height=${height}, marginTop=${marginTop}, marginBottom=${marginBottom}, contentNodesLength=${contentNodes.length}`);

      // marginBottom을 다시 추가 (하지만 조건부로)
      if (marginBottom > 0) {
        effectiveHeight += marginBottom;
      }

      // 최소 높이만 보장
      if (effectiveHeight < MIN_PARAGRAPH_HEIGHT) {
        console.log(`⚠️ 최소 높이 적용: ${effectiveHeight} → ${MIN_PARAGRAPH_HEIGHT}`);
        effectiveHeight = MIN_PARAGRAPH_HEIGHT;
      }

      // console.log(`📏 최종 effectiveHeight: ${effectiveHeight}px`);
      return effectiveHeight;
    }

    return MIN_PARAGRAPH_HEIGHT;
  });

  return nodeHeights;
};

/**
 * Build the new document and keep track of new positions.
 *
 * @param editor - The editor instance.
 * @param options - The pagination options.
 * @param contentNodes - The content nodes and their positions.
 * @param nodeHeights - The heights of the content nodes.
 * @param changeType - The type of change (user input or initial load).
 * @returns {newDoc: PMNode, oldToNewPosMap: CursorMap} The new document and the mapping from old positions to new positions.
 */
const buildNewDocument = (
  editor: Editor,
  options: PaginationOptions,
  contentNodes: NodePosArray,
  nodeHeights: number[],
  changeType: string,
): { newDoc: PMNode; oldToNewPosMap: CursorMap } => {
  const { schema, doc } = editor.state;
  const { pageAmendmentOptions } = options;
  const {
    pageNodeType: pageType,
    headerFooterNodeType: headerFooterType,
    bodyNodeType: bodyType,
    paragraphNodeType: paragraphType,
  } = getPaginationNodeTypes(schema);

  let pageNum = 0;
  const pages: PMNode[] = [];
  let existingPageNode: Nullable<PMNode> = doc.maybeChild(pageNum);
  let { pageNodeAttributes, pageRegionNodeAttributes, bodyPixelDimensions } = getPaginationNodeAttributes(editor, pageNum);

  const constructHeaderFooter = <HF extends HeaderFooter>(pageRegionType: HeaderFooter) => (headerFooterAttrs: HeaderFooterNodeAttributes<HF>): PMNode | undefined => {
    if (!headerFooterType) return;

    if (existingPageNode) {
      const hfNode = getPageRegionNode(existingPageNode, pageRegionType);
      if (hfNode) {
        return hfNode;
      }
    }

    const emptyParagraph = paragraphType.create();
    return headerFooterType.create(headerFooterAttrs, [emptyParagraph]);
  };

  const constructHeader = <HF extends HeaderFooter>(headerFooterAttrs: HeaderFooterNodeAttributes<HF>) => {
    if (!pageAmendmentOptions.enableHeader) return;
    return constructHeaderFooter('header')(headerFooterAttrs);
  };
  const constructFooter = <HF extends HeaderFooter>(headerFooterAttrs: HeaderFooterNodeAttributes<HF>) => {
    if (!pageAmendmentOptions.enableFooter) return;
    return constructHeaderFooter('footer')(headerFooterAttrs);
  };

  const constructPageRegions = (currentPageContent: PMNode[]): PMNode[] => {
    const { body: bodyAttrs, footer: footerAttrs } = pageRegionNodeAttributes;
    const pageBody = bodyType.create(bodyAttrs, currentPageContent);
    const pageFooter = constructFooter(footerAttrs);

    const pageRegions: Undefinable<PMNode>[] = [currentPageHeader, pageBody, pageFooter];
    return pageRegions.filter((region) => !!region);
  };

  const addPage = (currentPageContent: PMNode[]): PMNode => {
    const pageNodeContents = constructPageRegions(currentPageContent);
    const pageNode = pageType.create(pageNodeAttributes, pageNodeContents);
    pages.push(pageNode);
    return pageNode;
  };

  // Header is constructed prior to the body because we need to know its node size for the cursor mapping
  let currentPageHeader: PMNode | undefined = constructHeader(pageRegionNodeAttributes.header);
  let currentPageContent: PMNode[] = [];
  let currentHeight = 0;

  const oldToNewPosMap: CursorMap = new Map<number, number>();
  const pageOffset = 1;
  const bodyOffset = 1;
  let cumulativeNewDocPos = pageOffset + getMaybeNodeSize(currentPageHeader) + bodyOffset;

  for (let i = 0; i < contentNodes.length; i++) {
    const { node, pos: oldPos } = contentNodes[i];
    const nodeHeight = nodeHeights[i];

    // Calculate the actual available height for content inside the body
    // This needs to be recalculated for each page since bodyPixelDimensions can change
    // const bodyMargins = pageRegionNodeAttributes.body.pageMargins;
    // const bodyTopMarginPx = mmToPx(bodyMargins.top);
    // const bodyBottomMarginPx = mmToPx(bodyMargins.bottom);

    // The actual available height for content is reduced by the body's own margins
    // because the body DOM element will have CSS margins applied
    const actualAvailableHeight = bodyPixelDimensions.bodyHeight;

    // Debug logging for pagination calculation - only for first page initially
    if (i === 0) {
      console.log(`${changeType} === 페이지 ${pageNum + 1} 계산 ===`);
      console.log('actualAvailableHeight:', actualAvailableHeight);
      console.log('===============================');
    }

    // Check if adding this node would exceed the actual available height
    const isPageFull = currentHeight + nodeHeight > actualAvailableHeight;

    if (isPageFull && currentPageContent.length > 0) {
      console.log(`${changeType} 🔥 페이지 분할: Node ${i}, 페이지 ${pageNum + 1} → ${pageNum + 2}`);
      console.log(`   현재높이: ${currentHeight}, 노드높이: ${nodeHeight}, 임계값: ${actualAvailableHeight}`);

      const pageNode = addPage(currentPageContent);
      cumulativeNewDocPos += pageNode.nodeSize - getMaybeNodeSize(currentPageHeader);
      currentPageContent = [];
      currentHeight = 0;

      // const oldPageNum = pageNum;
      existingPageNode = doc.maybeChild(++pageNum);

      if (isPageNumInRange(doc, pageNum)) {
        // const oldBodyHeight = bodyPixelDimensions.bodyHeight;
        ({ pageNodeAttributes, pageRegionNodeAttributes, bodyPixelDimensions } = getPaginationNodeAttributes(editor, pageNum));

        // console.log(`   새 페이지 설정: bodyHeight ${oldBodyHeight} → ${bodyPixelDimensions.bodyHeight}`);

        // Recalculate with new settings for the current node
        const newBodyMargins = pageRegionNodeAttributes.body.pageMargins;
        const newBodyTopMarginPx = mmToPx(newBodyMargins.top);
        const newBodyBottomMarginPx = mmToPx(newBodyMargins.bottom);
        const newActualAvailableHeight = bodyPixelDimensions.bodyHeight - newBodyTopMarginPx - newBodyBottomMarginPx;

        console.log(`   새 actualAvailableHeight: ${newActualAvailableHeight}`);

        // Debug logging for the new page
        // console.log(`${changeType} === 페이지 ${pageNum + 1} 계산 ===`);
        // console.log('actualAvailableHeight:', newActualAvailableHeight);
        // console.log('===============================');
      }

      // Next page header
      currentPageHeader = constructHeader(pageRegionNodeAttributes.header);
      cumulativeNewDocPos += getMaybeNodeSize(currentPageHeader);
    }

    // Record the mapping from old position to new position
    const nodeStartPosInNewDoc = cumulativeNewDocPos + currentPageContent.reduce((sum, n) => sum + n.nodeSize, 0);

    oldToNewPosMap.set(oldPos, nodeStartPosInNewDoc);

    currentPageContent.push(node);
    currentHeight += nodeHeight;
  }

  if (currentPageContent.length > 0) {
    // Add final page (may not be full)
    addPage(currentPageContent);
  } else {
    pageNum--;
  }

  const newDoc = schema.topNodeType.create(null, pages);
  const docSize = newDoc.content.size;
  limitMappedCursorPositions(oldToNewPosMap, docSize);

  return { newDoc, oldToNewPosMap };
};

/**
 * Limit mapped cursor positions to document size to prevent out of bounds errors
 * when setting the cursor position.
 *
 * @param oldToNewPosMap - The mapping from old positions to new positions.
 * @param docSize - The size of the new document.
 * @returns {void}
 */
const limitMappedCursorPositions = (oldToNewPosMap: CursorMap, docSize: number): void => {
  oldToNewPosMap.forEach((newPos, oldPos) => {
    if (newPos > docSize) {
      oldToNewPosMap.set(oldPos, docSize);
    }
  });
};

/**
 * Map the cursor position from the old document to the new document.
 *
 * @param contentNodes - The content nodes and their positions.
 * @param oldCursorPos - The old cursor position.
 * @param oldToNewPosMap - The mapping from old positions to new positions.
 * @param newDocContentSize - The size of the new document. Serves as maximum limit for cursor position.
 * @returns {number} The new cursor position.
 */
const mapCursorPosition = (contentNodes: NodePosArray, oldCursorPos: number, oldToNewPosMap: CursorMap, newDocContentSize: number) => {
  let newCursorPos: Nullable<number> = null;
  for (let i = 0; i < contentNodes.length; i++) {
    const { node, pos: oldNodePos } = contentNodes[i];
    const { nodeSize } = node;

    if (inRange(oldCursorPos, oldNodePos, oldNodePos + nodeSize)) {
      const offsetInNode = oldCursorPos - oldNodePos;
      const newNodePos = oldToNewPosMap.get(oldNodePos);
      if (newNodePos === undefined) {
        console.error('Unable to determine new node position from cursor map!');
        newCursorPos = 0;
      } else {
        newCursorPos = Math.min(newNodePos + offsetInNode, newDocContentSize - 1);
      }

      break;
    }
  }

  return newCursorPos;
};

/**
 * Check if the given position is at the start of a text block.
 *
 * @param doc - The document node.
 * @param $pos - The resolved position in the document.
 * @returns {boolean} True if the position is at the start of a text block, false otherwise.
 */
const isNodeBeforeAvailable = ($pos: ResolvedPos): boolean => !!$pos.nodeBefore && (isTextNode($pos.nodeBefore) || isParagraphNode($pos.nodeBefore));

/**
 * Check if the given position is at the end of a text block.
 *
 * @param doc - The document node.
 * @param $pos - The resolved position in the document.
 * @returns {boolean} True if the position is at the end of a text block, false otherwise.
 */
const isNodeAfterAvailable = ($pos: ResolvedPos): boolean => !!$pos.nodeAfter && (isTextNode($pos.nodeAfter) || isParagraphNode($pos.nodeAfter));

/**
 * Sets the cursor selection after creating the new document.
 *
 * @param tr - The current transaction.
 * @returns {void}
 */
const paginationUpdateCursorPosition = (tr: Transaction, newCursorPos: Nullable<number>): void => {
  if (newCursorPos !== null) {
    const $pos = tr.doc.resolve(newCursorPos);
    let selection;

    if ($pos.parent.isTextblock || isNodeBeforeAvailable($pos) || isNodeAfterAvailable($pos)) {
      selection = moveToThisTextBlock(tr, $pos);
    } else {
      selection = moveToNearestValidCursorPosition($pos);
    }

    if (selection) {
      setSelection(tr, selection);
    } else {
      // Fallback to a safe selection at the end of the document
      setSelectionAtEndOfDocument(tr);
    }
  } else {
    setSelectionAtEndOfDocument(tr);
  }
};
