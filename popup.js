// 小红书AI文案助手 - Popup脚本

let selectedCategory = "美食";
let currentResult = null;

// 分类选择
document.getElementById("categories").addEventListener("click", (e) => {
  const btn = e.target.closest(".cat-btn");
  if (!btn) return;
  document.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  selectedCategory = btn.dataset.cat;
});

// 从storage获取API Key
async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["apiKey"], (result) => {
      resolve(result.apiKey || "");
    });
  });
}

// 生成文案
async function generate() {
  const topic = document.getElementById("topic").value.trim();
  const style = document.getElementById("style").value;

  if (!topic) {
    showError("请输入笔记主题");
    return;
  }

  const apiKey = await getApiKey();
  if (!apiKey) {
    showError("请先在设置中配置DeepSeek API Key");
    return;
  }

  hideError();
  hideResult();
  showLoading();
  disableBtn();

  try {
    const systemPrompt = `你是一个专业的小红书文案写手，深谙小红书爆款笔记的写作技巧。
生成高质量小红书笔记文案，标题吸引眼球，正文分段清晰，适当使用emoji，结尾有互动引导，5-8个话题标签。`;

    const styleMap = {
      活泼可爱: "语气活泼可爱，多用emoji，像在跟闺蜜聊天一样自然",
      专业干货: "语气专业有条理，内容干货满满，逻辑清晰",
      温柔治愈: "语气温柔治愈，像好朋友在分享，有情感共鸣",
      搞笑有趣: "语气幽默搞笑，适当用一些网络热梗，让人忍不住点赞",
      文艺清新: "语气文艺清新，文字优美有画面感",
    };

    const userPrompt = `请根据以下信息生成一篇小红书笔记文案：

【分类】${selectedCategory}
【主题】${topic}
【风格】${styleMap[style]}

请严格按以下JSON格式返回（不要有任何其他文字）：
{
  "title": "笔记标题",
  "content": "笔记正文内容（包含适当的emoji）",
  "tags": ["标签1", "标签2", "标签3", "标签4", "标签5"]
}`;

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.8,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // 解析JSON
    let parsed;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      parsed = null;
    }

    if (!parsed || !parsed.title) {
      parsed = {
        title: `${topic}分享`,
        content: content,
        tags: [selectedCategory, topic, "小红书", "分享", "推荐"],
      };
    }

    currentResult = parsed;
    showResult(parsed);
  } catch (err) {
    showError("生成失败: " + err.message);
  } finally {
    hideLoading();
    enableBtn();
  }
}

// 复制文本
function copyText(field) {
  if (!currentResult) return;
  let text = "";
  if (field === "title") text = currentResult.title;
  else if (field === "content") text = currentResult.content;
  else if (field === "tags")
    text = currentResult.tags.map((t) => `#${t}`).join(" ");

  navigator.clipboard.writeText(text).then(() => {
    event.target.textContent = "已复制✓";
    event.target.classList.add("copied");
    setTimeout(() => {
      event.target.textContent = "复制";
      event.target.classList.remove("copied");
    }, 2000);
  });
}

// 一键填充到小红书页面
function fillToPage() {
  if (!currentResult) return;
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, {
      action: "fillContent",
      data: currentResult,
    });
  });
}

// UI辅助函数
function showResult(data) {
  document.getElementById("resTitle").textContent = data.title;
  document.getElementById("resContent").textContent = data.content;
  const tagsContainer = document.getElementById("resTags");
  tagsContainer.innerHTML = data.tags
    .map((t) => `<span class="tag">#${t}</span>`)
    .join("");
  document.getElementById("result").classList.add("show");
}

function hideResult() {
  document.getElementById("result").classList.remove("show");
}

function showLoading() {
  document.getElementById("loading").style.display = "block";
}

function hideLoading() {
  document.getElementById("loading").style.display = "none";
}

function showError(msg) {
  const el = document.getElementById("error");
  el.textContent = msg;
  el.style.display = "block";
}

function hideError() {
  document.getElementById("error").style.display = "none";
}

function disableBtn() {
  document.getElementById("generateBtn").disabled = true;
  document.getElementById("generateBtn").textContent = "AI创作中...";
}

function enableBtn() {
  document.getElementById("generateBtn").disabled = false;
  document.getElementById("generateBtn").textContent = "✨ 生成文案";
}
