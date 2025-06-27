/**
 * @file /src/Plugins/Pagination.ts
 * @name Pagination
 * @description Custom plugin for paginating the editor content.
 */

import { Editor } from "@tiptap/core";
import { Plugin, PluginKey, EditorState } from "@tiptap/pm/state";
import { EditorView } from "@tiptap/pm/view";
import { buildPageView } from "../utils/buildPageView";
import { isNodeEmpty } from "../utils/nodes/node";
import { doesDocHavePageNodes } from "../utils/nodes/page/page";
import { PaginationOptions } from "../PaginationExtension";

type PaginationPluginProps = {
    editor: Editor;
    options: PaginationOptions;
};

/**
 * 문서 내용이 페이지네이션을 트리거할만큼 충분한지 확인합니다.
 * @param doc - 문서 노드
 * @returns {boolean} - 페이지네이션을 실행할지 여부
 */
const shouldTriggerPagination = (doc: any): boolean => {
    // 기본 페이지 구조가 있는지 확인
    if (!doc || doc.childCount === 0) {
        return false;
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
    doc.descendants((node: any) => {
        if (node.isTextblock || node.isInline) {
            contentNodeCount++;
        }
    });

    const MIN_NODE_COUNT = 3; // 최소 3개의 콘텐츠 노드
    return contentNodeCount >= MIN_NODE_COUNT;
};

const PaginationPlugin = ({ editor, options }: PaginationPluginProps) => {
    return new Plugin({
        key: new PluginKey("pagination"),
        view() {
            let isPaginating = false;

            return {
                update(view: EditorView, prevState: EditorState) {
                    if (isPaginating) return;

                    const { state } = view;
                    const { doc, schema } = state;
                    const pageType = schema.nodes.page;

                    if (!pageType) return;

                    const docChanged = !doc.eq(prevState.doc);
                    const initialLoad = isNodeEmpty(prevState.doc) && !isNodeEmpty(doc);
                    const hasPageNodes = doesDocHavePageNodes(state);

                    if (!docChanged && hasPageNodes && !initialLoad) return;

                    // 새로운 조건: 문서 내용이 충분한지 확인
                    if (!shouldTriggerPagination(doc)) {
                        console.log("페이지네이션 스킵: 문서 내용이 충분하지 않음");
                        return;
                    }

                    isPaginating = true;

                    try {
                        buildPageView(editor, view, options);
                    } catch (error) {
                        console.error("페이지네이션 중 에러 발생:", error);
                    } finally {
                        // Reset paginating flag regardless of success or failure because we do not want to get
                        // stuck out of this loop.
                        isPaginating = false;
                    }
                },
            };
        },
    });
};

export default PaginationPlugin;
