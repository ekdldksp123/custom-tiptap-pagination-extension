 
 
/**
 * @file /src/Plugins/Pagination.ts
 * @name Pagination
 * @description Custom plugin for paginating the editor content.
 */

import { Editor } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey, EditorState } from '@tiptap/pm/state';
import { EditorView } from '@tiptap/pm/view';

 
 
import { PaginationOptions } from '../PaginationExtension';
import { buildPageView } from '../utils/buildPageView';
import { isNodeEmpty } from '../utils/nodes/node';
import { doesDocHavePageNodes } from '../utils/nodes/page/page';

interface PaginationPluginProps {
  editor: Editor;
  options: PaginationOptions;
}

/**
 * 문서 내용이 페이지네이션을 트리거할만큼 충분한지 확인합니다.
 * @param doc - 문서 노드
 * @returns {boolean} - 페이지네이션을 실행할지 여부
 */
const shouldTriggerPagination = (doc: Node, hasPageNodes: boolean): boolean => {
  // 기본 페이지 구조가 있는지 확인
  if (!doc || doc.childCount === 0) {
    return false;
  }

    // 🔥 새 문서 감지: 페이지 노드가 없는 경우 무조건 페이지 생성
    if (!hasPageNodes) {
      console.log('🔥 새 문서 감지: 페이지 구조가 없어서 자동 생성');
      return true;
    }

  // 문서의 텍스트 내용 길이 확인
  const textContent = doc.textContent || '';
  const MIN_CONTENT_LENGTH = 50; // 최소 50자 이상일 때 페이지네이션 시작

  // 텍스트 길이가 충분하지 않으면 페이지네이션하지 않음
  if (textContent.length < MIN_CONTENT_LENGTH) {
    return false;
  }

  // 내용 노드 수 확인 (너무 적으면 페이지네이션할 필요 없음)
  let contentNodeCount = 0;
  doc.descendants((node) => {
    if (node.isTextblock || node.isInline) {
      contentNodeCount++;
    }
  });

  const MIN_NODE_COUNT = 3; // 최소 3개의 콘텐츠 노드
  return contentNodeCount >= MIN_NODE_COUNT;
};

const PaginationPlugin = ({ editor, options }: PaginationPluginProps) => new Plugin({
  key: new PluginKey('pagination'),
  view() {
    let isPaginating = false;
    let paginationTimeout: NodeJS.Timeout | null = null;
    let prevPageBreakMode: 'on' | 'off' = 'off';

    return {
      update(view: EditorView, prevState: EditorState) {
        if (isPaginating) return;

        const { state } = view;
        const { doc, schema } = state;
        const pageType = schema.nodes.page;

        if (!pageType) return;

        const {pageBreakMode} = options;

        // console.log('🔥 prevPagBreakMode', prevPageBreakMode);
        // console.log('🔥 pageBreakMode', pageBreakMode);

        const docChanged =  !doc.eq(prevState.doc);
        const initialLoad =(prevPageBreakMode === 'off' && pageBreakMode === 'on') ? true: isNodeEmpty(prevState.doc) && !isNodeEmpty(doc);
        const hasPageNodes = doesDocHavePageNodes(state);

        if(prevPageBreakMode !== pageBreakMode) {
          prevPageBreakMode = pageBreakMode;
        }

        // console.log('🔥 hasPageNodes', hasPageNodes);
        // console.log('🔥 initialLoad', initialLoad);
        // console.log('🔥 docChanged', docChanged);

        // docChanged가 false이고 hasPageNodes가 true이고 initialLoad가 false이면 페이지네이션 스킵
        if (!docChanged && hasPageNodes && !initialLoad) return;

        // 새로운 조건: 문서 내용이 충분한지 확인
        if (!shouldTriggerPagination(doc, hasPageNodes)) {
          console.log('페이지네이션 스킵: 문서 내용이 충분하지 않음');
          return;
        }

        // Determine change type based on document comparison
        const isUserInput = docChanged && !initialLoad && hasPageNodes;

        // Calculate document size change to detect large pastes
        const prevDocSize = prevState.doc.content.size;
        const currentDocSize = doc.content.size;
        const sizeChange = Math.abs(currentDocSize - prevDocSize);

        // Detect large content changes (like paste operations)
        const isLargeChange = sizeChange > 100; // More than 100 characters changed
        const isPossiblePaste = isLargeChange && sizeChange > prevDocSize * 0.2; // 20% size increase

        let changeType = '🔵 [초기 로딩]';
        if (isUserInput) {
          if (isPossiblePaste) {
            changeType = '🟡 [붙여넣기]';
          } else {
            changeType = '🔴 [실시간 입력]';
          }
        }

        console.log(`${changeType} Pagination 플러그인에서 감지 - docChanged: ${docChanged}, initialLoad: ${initialLoad}, hasPageNodes: ${hasPageNodes}, sizeChange: ${sizeChange}`);

        // Clear any existing timeout
        if (paginationTimeout) {
          clearTimeout(paginationTimeout);
        }

        const executePagination = () => {
          isPaginating = true;
          try {
            // Pass change type to buildPageView
            buildPageView(editor, view, options, changeType);
          } catch (error) {
            console.error('페이지네이션 중 에러 발생:', error);
          } finally {
            // Reset paginating flag regardless of success or failure because we do not want to get
            // stuck out of this loop.
            isPaginating = false;
          }
        };

        if (isUserInput) {
          // Adjust delay based on change size
          let delay = 100; // Default delay for small changes

          if (isPossiblePaste) {
            // Longer delay for paste operations to ensure DOM is fully updated
            delay = 500; // 50ms for paste operations
          } else if (isLargeChange) {
            // Medium delay for other large changes
            delay = 250; // 25ms for large changes
          }

          // For user input, add delay to ensure DOM is updated
          paginationTimeout = setTimeout(() => {
            executePagination();
            paginationTimeout = null;
          }, delay);
        } else {
          // For initial load, execute immediately
          executePagination();
        }
      },
    };
  },
});

export default PaginationPlugin;
