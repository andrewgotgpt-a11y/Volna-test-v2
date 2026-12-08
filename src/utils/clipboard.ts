import vkBridge from '@vkontakte/vk-bridge';

export async function copyTextToClipboard(text: string): Promise<boolean> {
  // Inside VK Mobile / Web Mini Apps, native VKWebAppCopyText is far more reliable than navigator.clipboard
  if (vkBridge.isWebView()) {
    try {
      const result = await vkBridge.send('VKWebAppCopyText', { text });
      if (result?.result) {
        return true;
      }
    } catch {
      // Fall through to standard browser clipboard
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
