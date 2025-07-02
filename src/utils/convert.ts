export function convertToOriginalHTML(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const pageNodes = doc.querySelectorAll('[data-page]');

  pageNodes.forEach((pageNode) => {
    const bodyNode = pageNode.querySelector('[data-page-body]');
    if (bodyNode) {
      // DocumentFragment를 사용하여 안전하게 HTML 파싱
      const tempDiv = doc.createElement('div');
      tempDiv.innerHTML = bodyNode.innerHTML;
      
      // 모든 자식 노드를 배열로 복사 (라이브 NodeList 문제 방지)
      const childNodes = Array.from(tempDiv.childNodes);
      
      // pageNode를 childNodes로 교체
      pageNode.replaceWith(...childNodes);
    }
  });

  return doc.body.innerHTML;
}
