/* eslint-disable import/prefer-default-export */

export function convertToOriginalHTML(html: string): string {
  // DOM 파서를 사용하여 처리
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // 모든 page 노드 찾기
  const pageNodes = doc.querySelectorAll('[data-page]');

  pageNodes.forEach((pageNode) => {
    // body 노드 찾기
    const bodyNode = pageNode.querySelector('[data-page-body]');
    if (bodyNode) {
      // body의 innerHTML을 page 위치에 삽입
      // eslint-disable-next-line no-param-reassign
      pageNode.outerHTML = bodyNode.innerHTML;
    }
  });

  // body 태그의 innerHTML 반환 (html, head 태그 제거)
  return doc.body.innerHTML;
}
