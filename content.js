// 小红书AI文案助手 - Content Script
// 监听来自popup的消息，自动填充文案到编辑器

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fillContent") {
    fillContent(request.data);
    sendResponse({ success: true });
  }
});

function fillContent(data) {
  // 小红书创作者页面的选择器（可能会变化，需要定期维护）
  const selectors = {
    title:
      '#post-textarea, [placeholder*="标题"], .c-input__inner, input[maxlength], .title-input input, [class*="title"] input, [class*="title"] textarea',
    content:
      '#post-textarea, [placeholder*="正文"], [placeholder*="填写笔记正文"], .ql-editor, [contenteditable="true"], .c-textarea__inner, [class*="content"] textarea, [class*="editor"] [contenteditable]',
  };

  // 尝试填充标题
  const titleEl = document.querySelector(selectors.title);
  if (titleEl) {
    setNativeValue(titleEl, data.title);
    titleEl.dispatchEvent(new Event("input", { bubbles: true }));
    titleEl.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // 尝试填充正文（带标签）
  const contentEl = document.querySelector(selectors.content);
  if (contentEl) {
    const fullContent =
      data.content + "\n\n" + data.tags.map((t) => `#${t}`).join(" ");
    setNativeValue(contentEl, fullContent);
    contentEl.dispatchEvent(new Event("input", { bubbles: true }));
    contentEl.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // 显示成功提示
  showNotification(
    titleEl || contentEl
      ? "✅ 文案已填充！"
      : "⚠️ 未找到编辑器，请手动复制粘贴"
  );
}

function setNativeValue(element, value) {
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  )?.set;
  const nativeTextareaValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    "value"
  )?.set;

  if (element.tagName === "INPUT" && nativeInputValueSetter) {
    nativeInputValueSetter.call(element, value);
  } else if (element.tagName === "TEXTAREA" && nativeTextareaValueSetter) {
    nativeTextareaValueSetter.call(element, value);
  } else if (element.contentEditable === "true") {
    element.textContent = value;
    element.innerHTML = value.replace(/\n/g, "<br>");
  } else {
    element.value = value;
  }
}

function showNotification(message) {
  const notif = document.createElement("div");
  notif.textContent = message;
  Object.assign(notif.style, {
    position: "fixed",
    top: "20px",
    right: "20px",
    padding: "12px 20px",
    background: "linear-gradient(135deg, #ff2442, #ff8c00)",
    color: "white",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "600",
    zIndex: "99999",
    boxShadow: "0 4px 20px rgba(255,36,66,0.3)",
    transition: "all 0.3s ease",
  });
  document.body.appendChild(notif);
  setTimeout(() => {
    notif.style.opacity = "0";
    notif.style.transform = "translateY(-10px)";
    setTimeout(() => notif.remove(), 300);
  }, 3000);
}
