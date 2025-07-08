 
 
/**
 * @file /src/Nodes/Page.ts
 * @name Page
 * @description Custom node for creating a page in the editor.
 */

import {
  Node, NodeViewRendererProps, mergeAttributes, Editor,
} from '@tiptap/core';
import { Transaction } from '@tiptap/pm/state';

import { PAGE_NODE_NAME, PAGE_ATTRIBUTES } from '../constants/page';
import { DEFAULT_PAPER_COLOUR } from '../constants/paperColours';
import { addNodeAttributes } from '../utils/attributes/addAttributes';
import { constructChildOnlyClipboardPlugin } from '../utils/clipboard';
import { parseHTMLNode } from '../utils/nodes/node';
import { getPageNodePaperColour } from '../utils/nodes/page/attributes/paperColour';
import { getPaperDimensionsFromPageNode } from '../utils/nodes/page/attributes/paperSize';
import { isPageNode } from '../utils/nodes/page/page';
import { getPageNumber } from '../utils/nodes/page/pageNumber';
import { px } from '../utils/units';
import { mmToPx } from '../utils/window';
import { MarginConfig } from '../types/page';
import { createCornerMark, MARKER_SIZE } from '../utils/cornerMark';
import { getPageRegionNode } from '../utils/pageRegion/getAttributes';
import { getPaginationExtensionOptions } from '../utils/options';

const baseElement = 'div' as const;
const dataPageAttribute = 'data-page' as const;

interface PageNodeOptions {
  pageGap: number;
}

interface UpdateEventInfo {
  editor: Editor;
  transaction?: Transaction;
}

export const PageNode = Node.create<PageNodeOptions>({
  name: PAGE_NODE_NAME,
  group: 'block',
  content: 'block{1,3}', // We must have a body section and can optionally have a header and footer
  defining: true,
  isolating: false,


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
    // CornerMark DOM 요소들
    let cornerMarkContainer: HTMLDivElement | null = null;
    let cornerMarks: HTMLDivElement[] = [];
   
    const updateCornerMarkPositions = (margins: MarginConfig) => {
      
      if (cornerMarks.length !== 4) {
        return;
      }

      const [topLeft, topRight, bottomLeft, bottomRight] = cornerMarks;
      // 좌상단
      topLeft.style.top = px(mmToPx(margins.top) - MARKER_SIZE);
      topLeft.style.left = px(mmToPx(margins.left) - MARKER_SIZE);

      // 우상단  
      topRight.style.top = px(mmToPx(margins.top) - MARKER_SIZE);
      topRight.style.right = px(mmToPx(margins.right) - MARKER_SIZE);

      // 좌하단
      bottomLeft.style.bottom = px(mmToPx(margins.bottom) - MARKER_SIZE);
      bottomLeft.style.left = px(mmToPx(margins.left) - MARKER_SIZE);

      // 우하단
      bottomRight.style.bottom = px(mmToPx(margins.bottom) - MARKER_SIZE);
      bottomRight.style.right = px(mmToPx(margins.right) - MARKER_SIZE);
    };


    // Page 노드의 실제 높이를 구해서 코너 마크 컨테이너의 높이를 동기화하는 함수
    const syncCornerMarkContainerHeight = (dom: HTMLDivElement) => {
      if (!cornerMarkContainer) return;
      
      // Page 노드의 실제 렌더링된 높이 구하기
      const actualHeight = dom.offsetHeight;
      console.log('🔥 Page actual height:', actualHeight);
      
      // 코너 마크 컨테이너의 높이를 Page 노드와 동일하게 설정
      cornerMarkContainer.style.height = px(actualHeight);
      console.log('🔥 Updated cornerMarkContainer height to:', cornerMarkContainer.style.height);
    };


     // 디바운스 타이머 변수 추가
     let updateTimer: NodeJS.Timeout | null = null;
    
    return (props: NodeViewRendererProps) => {
      const { node } = props;
      const dom = document.createElement(baseElement);
      dom.setAttribute(dataPageAttribute, String(true));
      dom.classList.add(PAGE_NODE_NAME);

      const { width, height } = getPaperDimensionsFromPageNode(node);
      dom.style.width = px(mmToPx(width));
      
      // pageBreakMode가 'off'이면 fit-content, 아니면 기존 방식
      const { pageBreakMode } = getPaginationExtensionOptions(this.editor);
      if (pageBreakMode === 'off') {
        dom.style.height = 'fit-content';
        dom.style.minHeight = px(mmToPx(height));
      } else {
        dom.style.height = px(mmToPx(height));
      }

      // 페이지 번호 계산해서 data-set으로 저장
      let currentPageNumber = 1; // 캐시된 페이지 번호

      const updatePageNumber = () => {
        if (typeof props.getPos === 'function') {
          const pos = props.getPos();
          const pageNumber = getPageNumber(this.editor.state.doc, pos, false); // 1-indexed

          // 페이지 번호가 실제로 변경된 경우에만 DOM 업데이트
          if (pageNumber !== currentPageNumber) {
            currentPageNumber = pageNumber;
            dom.setAttribute('data-page-number', String(pageNumber));
          }
        }
      };

      // 초기 페이지 번호 설정
      updatePageNumber();

      // 코너 마크 렌더링
      const renderCornerMark = () => {
        const bodyNode = getPageRegionNode(node, 'body');
        if (!bodyNode) {
          return;
        }
        
        const { defaultMarginConfig } = getPaginationExtensionOptions(this.editor);
       
        // 컨테이너 생성 (최초 한 번만)
        if (cornerMarkContainer === null) {
          cornerMarkContainer = document.createElement('div');
          cornerMarkContainer.classList.add('corner-mark-container');
          cornerMarkContainer.style.position = 'absolute';
          cornerMarkContainer.style.top = '0';
          cornerMarkContainer.style.left = '0';
          cornerMarkContainer.style.width = dom.style.width;
          cornerMarkContainer.style.height = dom.style.height;
          cornerMarkContainer.style.minHeight = dom.style.height;
          cornerMarkContainer.style.pointerEvents = 'none';
          cornerMarkContainer.style.zIndex = '5';
          
          // 4개의 코너 마크 생성
          cornerMarks = [
            createCornerMark('top-left'),
            createCornerMark('top-right'),
            createCornerMark('bottom-left'),
            createCornerMark('bottom-right')
          ];

          updateCornerMarkPositions(defaultMarginConfig);
          
          // 컨테이너에 마크들 추가
          cornerMarks.forEach((mark, index) => {
            (cornerMarkContainer as HTMLElement).appendChild(mark);
          });
          
          dom.appendChild(cornerMarkContainer);
          
          return;
        } 

        syncCornerMarkContainerHeight(dom);

        // 여백 변경시 코너 마크 컨테이너의 top-left, top-right, bottom-left, bottom-right 업데이트
        updateCornerMarkPositions(defaultMarginConfig);
      };

      // 문서 업데이트 시 페이지 번호 재계산 - 최적화됨
      const onUpdate = (updateInfo: UpdateEventInfo) => {
        // 기존 타이머가 있다면 클리어
        if (updateTimer) {
          clearTimeout(updateTimer);
        }

        // 페이지네이션 관련 업데이트인지 확인
        const isPaginationUpdate = !!updateInfo.transaction?.getMeta('pagination');
        console.log('🔥 Page isPaginationUpdate', isPaginationUpdate);

        if (isPaginationUpdate) {
          // 페이지네이션 중에는 즉시 업데이트하지 않고 지연
          updateTimer = setTimeout(() => {
            updatePageNumber();
            renderCornerMark();
            updateTimer = null;
          }, 100);
        } else {
          // 일반 사용자 입력에만 즉시 반응
          updateTimer = setTimeout(() => {
            updatePageNumber();
            renderCornerMark();
            updateTimer = null;
          }, 300);
        }
      };

      this.editor.on('update', onUpdate);

      const paperColour = getPageNodePaperColour(node) ?? DEFAULT_PAPER_COLOUR;
      dom.style.background = paperColour;

      dom.style.overflow = 'hidden';
      dom.style.position = 'relative';

      dom.style.marginTop = '0';
      dom.style.marginBottom = '0';
      dom.style.marginLeft = 'auto';
      dom.style.marginRight = 'auto';
      dom.style.boxSizing = 'border-box';

      const contentDOM = document.createElement(baseElement);
      dom.appendChild(contentDOM);

      // 초기 CornerMark 렌더링
      renderCornerMark();

      return {
        dom,
        contentDOM,
        destroy: () => {
          this.editor.off('update', onUpdate);

           // 디바운스 타이머 정리
           if (updateTimer) {
            clearTimeout(updateTimer);
            updateTimer = null;
          }
          
          // 안전한 리소스 정리
          cornerMarks.forEach(mark => mark.remove());
          cornerMarks.length = 0;

          if (cornerMarkContainer) {
            cornerMarkContainer.remove();
            cornerMarkContainer = null;
          }
        },
      };
    };
  },


  addProseMirrorPlugins() {
    return [constructChildOnlyClipboardPlugin('pageClipboardPlugin', this.editor.schema, isPageNode)];
  },
});
