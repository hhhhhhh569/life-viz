/**
 * 浏览器端下载工具：用 Blob + <a download> 触发保存，不发起任何网络请求。
 * 放在独立模块里，单测不依赖 DOM，组件只管调用。
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
