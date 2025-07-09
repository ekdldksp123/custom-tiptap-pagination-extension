/**
 * @point body 스타일 관리하는 부분
 * @file /src/Nodes/Body.ts
 * @name Body
 * @description The Body node situated within a page.
 */

import { Node, NodeViewRendererProps, mergeAttributes } from '@tiptap/core';

import { BODY_ATTRIBUTES, BODY_NODE_NAME } from '../constants/body';
import { addNodeAttributes } from '../utils/attributes/addAttributes';
import { constructChildOnlyClipboardPlugin } from '../utils/clipboard';
import { calculateShorthandMargins } from '../utils/nodes/body/attributes/pageMargins';
import { isBodyNode } from '../utils/nodes/body/body';
import { parseHTMLNode } from '../utils/nodes/node';
import { getPageNodeAndPosition } from '../utils/nodes/page/pagePosition';
import { calculateBodyDimensions } from '../utils/pageRegion/dimensions';
import { px } from '../utils/units';
import { getPaginationExtensionOptions } from '../utils/options';

const baseElement = 'div' as const;
const bodyAttribute = 'data-page-body' as const;

// HTML 속성을 계산하는 공통 함수
const createBodyHTMLAttributes = (attrs: any) => {
  return mergeAttributes(attrs, { [bodyAttribute]: true, class: BODY_NODE_NAME });
};

// DOM 요소에 속성을 적용하는 공통 함수
const applyAttributesToDom = (dom: HTMLElement, attributes: Record<string, any>) => {
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === 'class') {
      dom.className = value as string;
    } else {
      dom.setAttribute(key, String(value));
    }
  });
};

export const BodyNode = Node.create({
  name: BODY_NODE_NAME,
  group: 'block',
  content: 'block*',
  defining: true,
  isolating: false,

  addAttributes() {
    return addNodeAttributes(BODY_ATTRIBUTES);
  },

  parseHTML() {
    return [parseHTMLNode(baseElement, bodyAttribute, true)];
  },

  renderHTML({ HTMLAttributes }) {
    const htmlAttributes = createBodyHTMLAttributes(HTMLAttributes);
    return [baseElement, htmlAttributes, 0];
  },

  addNodeView() {
    return (props: NodeViewRendererProps) => {
      const { editor, node, getPos } = props;
      const pos = getPos();

      const { node: pageNode } = getPageNodeAndPosition(editor.state.doc, pos);
      if (!pageNode) {
        throw new Error(`Page node not found from body node at position ${pos}`);
      }

      // 공통 함수 사용
      const htmlAttributes = createBodyHTMLAttributes(node.attrs);
      const dom = document.createElement(baseElement);
      applyAttributesToDom(dom, htmlAttributes);

      const { width, height } = calculateBodyDimensions(editor, pageNode, node);
      const { pageBreakMode, defaultMarginConfig } = getPaginationExtensionOptions(this.editor);
      
      if (pageBreakMode === 'off') {
        dom.style.height = 'fit-content';
      } else {
        dom.style.height = px(height);
      }

      // 동적 스타일 적용
      // dom.style.height = px(height);
      dom.style.width = px(width);
      // const { pageMargins } = node.attrs;

      const margin = calculateShorthandMargins(defaultMarginConfig);
      dom.style.margin = margin;
      dom.style.position = 'relative';

      const contentDOM = document.createElement(baseElement);
      dom.appendChild(contentDOM);

      return {
        dom,
        contentDOM,
      };
    };
  },

  addProseMirrorPlugins() {
    return [constructChildOnlyClipboardPlugin('bodyChildOnlyClipboardPlugin', this.editor.schema, isBodyNode)];
  },
});
