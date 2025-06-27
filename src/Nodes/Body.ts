/* eslint-disable import/prefer-default-export */
/**
 * @point body 스타일 관리하는 부분
 * @file /src/Nodes/Body.ts
 * @name Body
 * @description The Body node situated within a page.
 */

import { Node, NodeViewRendererProps, mergeAttributes } from '@tiptap/core';
import { BODY_ATTRIBUTES, BODY_NODE_NAME } from '../constants/body';
import { isBodyNode } from '../utils/nodes/body/body';
import { parseHTMLNode } from '../utils/nodes/node';
import { calculateShorthandMargins, calculateBodyMargins } from '../utils/nodes/body/attributes/pageMargins';
import { px } from '../utils/units';
import { calculateBodyDimensions } from '../utils/pageRegion/dimensions';
import { constructChildOnlyClipboardPlugin } from '../utils/clipboard';
import { addNodeAttributes } from '../utils/attributes/addAttributes';
import { getPageNodeAndPosition } from '../utils/nodes/page/pagePosition';
// import { getPageNumber } from '../utils/nodes/page/pageNumber';

const baseElement = 'div' as const;
const bodyAttribute = 'data-page-body' as const;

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
    return [baseElement, mergeAttributes(HTMLAttributes, { [bodyAttribute]: true, class: BODY_NODE_NAME }), 0];
  },

  addNodeView() {
    return (props: NodeViewRendererProps) => {
      const { editor, node, getPos } = props;
      const pos = getPos();

      // console.log('Body.addNodeView - node.attrs:', node.attrs);

      const { node: pageNode } = getPageNodeAndPosition(editor.state.doc, pos);
      if (!pageNode) {
        throw new Error(`Page node not found from body node at position ${pos}`);
      }

      const dom = document.createElement(baseElement);
      dom.setAttribute(bodyAttribute, String(true));
      dom.classList.add(BODY_NODE_NAME);

      const { width, height } = calculateBodyDimensions(editor, pageNode, node);
      const calculatedMargins = calculateBodyMargins(node);

      // console.log('Body dimensions (px):', { width, height });
      // console.log('Body calculated margins:', calculatedMargins);

      // dom.style.height = mm(height);
      // dom.style.width = mm(width);
      dom.style.height = px(height);
      dom.style.width = px(width);
      const margin = calculateShorthandMargins(calculatedMargins);
      // console.log('Body margin string:', margin);
      dom.style.margin = margin;

      // dom.style.overflow = 'hidden';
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
