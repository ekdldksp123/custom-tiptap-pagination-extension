/* eslint-disable import/prefer-default-export */
/**
 * @file /src/Nodes/Page.ts
 * @name Page
 * @description Custom node for creating a page in the editor.
 */

import { Node, NodeViewRendererProps, mergeAttributes } from '@tiptap/core';
// import { DEFAULT_PAGE_BORDER_CONFIG } from '../constants/pageBorders';
import { DEFAULT_PAPER_COLOUR } from '../constants/paperColours';
import { PAGE_NODE_NAME, DEFAULT_PAGE_GAP, PAGE_ATTRIBUTES } from '../constants/page';
import { getPaperDimensionsFromPageNode } from '../utils/nodes/page/attributes/paperSize';
import { getPageNodePaperColour } from '../utils/nodes/page/attributes/paperColour';
import { isPageNode } from '../utils/nodes/page/page';
import { px } from '../utils/units';
// import { calculateShorthandPageBorders, getPageNodePageBorders } from '../utils/nodes/page/attributes/pageBorders';
import { constructChildOnlyClipboardPlugin } from '../utils/clipboard';
import { parseHTMLNode } from '../utils/nodes/node';
import { addNodeAttributes } from '../utils/attributes/addAttributes';
import { getPageNumber } from '../utils/nodes/page/pageNumber';
import { mmToPx } from '../utils/window';

const baseElement = 'div' as const;
const dataPageAttribute = 'data-page' as const;

interface PageNodeOptions {
  pageGap: number;
}

export const PageNode = Node.create<PageNodeOptions>({
  name: PAGE_NODE_NAME,
  group: 'block',
  content: 'block{1,3}', // We must have a body section and can optionally have a header and footer
  defining: true,
  isolating: false,

  addOptions() {
    return {
      pageGap: DEFAULT_PAGE_GAP,
    };
  },

  addAttributes() {
    return addNodeAttributes(PAGE_ATTRIBUTES);
  },

  parseHTML() {
    return [parseHTMLNode(baseElement, dataPageAttribute, true)];
  },

  renderHTML({ HTMLAttributes }) {
    return [baseElement, mergeAttributes(HTMLAttributes, { [dataPageAttribute]: true, class: 'page' }), 0];
  },

  addNodeView() {
    return (props: NodeViewRendererProps) => {
      const { node } = props;
      const dom = document.createElement(baseElement);
      dom.setAttribute(dataPageAttribute, String(true));
      dom.classList.add(PAGE_NODE_NAME);

      const { width, height } = getPaperDimensionsFromPageNode(node);
      // dom.style.width = mm(width);
      // dom.style.height = mm(height);
      dom.style.width = px(mmToPx(width));
      dom.style.height = px(mmToPx(height));

      // 페이지 번호 계산해서 data-set으로 저장
      const updatePageNumber = () => {
        if (typeof props.getPos === 'function') {
          const pos = props.getPos();
          const pageNumber = getPageNumber(this.editor.state.doc, pos, false); // 1-indexed
          dom.setAttribute('data-page-number', String(pageNumber));
        }
      };

      // 초기 페이지 번호 설정
      updatePageNumber();

      // 문서 업데이트 시 페이지 번호 재계산
      const onUpdate = () => updatePageNumber();
      this.editor.on('update', onUpdate);

      const paperColour = getPageNodePaperColour(node) ?? DEFAULT_PAPER_COLOUR;
      dom.style.background = paperColour;

      dom.style.overflow = 'hidden';
      dom.style.position = 'relative';

      dom.style.marginTop = px(this.options.pageGap);
      dom.style.marginLeft = 'auto';
      dom.style.marginRight = 'auto';
      dom.style.boxSizing = 'border-box';

      const contentDOM = document.createElement(baseElement);
      dom.appendChild(contentDOM);

      return {
        dom,
        contentDOM,
      };
    };
  },

  addProseMirrorPlugins() {
    return [constructChildOnlyClipboardPlugin('pageClipboardPlugin', this.editor.schema, isPageNode)];
  },
});
