(() => {
  "use strict";

  /* ===================== State ===================== */
  let chatHistory = [];          // {role, content} — only this browser session, cleared on "Nayi Chat"
  let uploadedImageDataUrl = null;
  let currentLevel = "basic";

  /* ===================== Elements ===================== */
  const navItems = document.querySelectorAll(".nav-item");
  const panels = document.querySelectorAll(".panel");

  const chatThread   = document.getElementById("chat-thread");
  const chatForm      = document.getElementById("chat-form");
  const chatInput     = document.getElementById("chat-input");
  const chatSendBtn   = document.getElementById("chat-send-btn");
  const newChatBtn    = document.getElementById("new-chat-btn");

  const uploadZone     = document.getElementById("upload-zone");
  const imageInput     = document.getElementById("image-input");
  const uploadEmpty    = document.getElementById("upload-empty");
  const imagePreview   = document.getElementById("image-preview");
  const removeImageBtn = document.getElementById("remove-image-btn");
  const visionQuestion = document.getElementById("vision-question");
  const analyzeBtn     = document.getElementById("analyze-btn");
  const visionResult   = document.getElementById("vision-result");

  const quizTopic       = document.getElementById("quiz-topic");
  const levelSelect     = document.getElementById("level-select");
  const generateQuizBtn = document.getElementById("generate-quiz-btn");
  const quizResult      = document.getElementById("quiz-result");

  const DOTS = `<span class="dots"><span></span><span></span><span></span></span>`;

  const GREETING =
`Assalam-o-Alaikum! Main **Wahab AI** hoon — aap ka apna *Doctor of Psychology*.

Abdul Wahab ne mujhe sirf **Psychology** ke liye banaya hai — chahe sawal bilkul basic ho ya BSc/MSc level ka advance topic, har baat main step by step, asaan tareeqe se samjhaunga.

Bataiye, aaj kis topic par baat karni hai?`;

  /* ===================== Navigation ===================== */
  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      navItems.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.panel;
      panels.forEach((p) => p.classList.toggle("active", p.id === `panel-${target}`));
    });
  });

  /* ===================== Safe, lightweight markdown ===================== */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderRich(text) {
    let safe = escapeHtml(text || "");
    safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/(?<!\*)\*(?!\*)([^*\n]+)\*(?!\*)/g, "<em>$1</em>");

    const paragraphs = safe.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    return paragraphs
      .map((p) => {
        const lines = p.split("\n");
        const isNumbered = lines.length > 1 && lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
        const isBulleted  = lines.length > 1 && lines.every((l) => /^\s*[-•]\s+/.test(l));
        if (isNumbered) {
          return `<ol>${lines.map((l) => `<li>${l.replace(/^\s*\d+[.)]\s+/, "")}</li>`).join("")}</ol>`;
        }
        if (isBulleted) {
          return `<ul>${lines.map((l) => `<li>${l.replace(/^\s*[-•]\s+/, "")}</li>`).join("")}</ul>`;
        }
        return `<p>${p.replace(/\n/g, "<br>")}</p>`;
      })
      .join("");
  }

  /* ===================== Chat rendering ===================== */
  function appendMessage(role, text) {
    const wrap = document.createElement("div");
    wrap.className = `msg ${role}`;
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = renderRich(text);
    wrap.appendChild(bubble);
    chatThread.appendChild(wrap);
    chatThread.scrollTop = chatThread.scrollHeight;
    return wrap;
  }

  function showTyping() {
    const wrap = document.createElement("div");
    wrap.className = "msg assistant";
    wrap.id = "typing-indicator";
    wrap.innerHTML = `<div class="msg-bubble">${DOTS}</div>`;
    chatThread.appendChild(wrap);
    chatThread.scrollTop = chatThread.scrollHeight;
  }
  function hideTyping() {
    const el = document.getElementById("typing-indicator");
    if (el) el.remove();
  }

  function startFreshChat() {
    chatHistory = [];
    chatThread.innerHTML = "";
    appendMessage("assistant", GREETING);
  }

  /* ===================== API ===================== */
  async function callApi(mode, messages) {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, messages }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data.reply;
  }

  function friendlyError(err) {
    const msg = ((err && err.message) || "").toLowerCase();
    if (msg.includes("rate") || msg.includes("429")) {
      return "Maazrat — abhi bohat zyada log mujh se baat kar rahe hain. Ek minute baad dobara koshish karein.";
    }
    return "Maazrat, abhi jawab nahi mil saka. Apna internet check karein aur dobara koshish karein.";
  }

  /* ===================== Chat panel ===================== */
  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage("user", text);
    chatHistory.push({ role: "user", content: text });
    chatInput.value = "";
    chatInput.style.height = "auto";
    chatSendBtn.disabled = true;
    showTyping();

    try {
      const reply = await callApi("chat", chatHistory);
      hideTyping();
      appendMessage("assistant", reply);
      chatHistory.push({ role: "assistant", content: reply });
    } catch (err) {
      hideTyping();
      appendMessage("assistant", friendlyError(err));
    } finally {
      chatSendBtn.disabled = false;
      chatInput.focus();
    }
  });

  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });
  chatInput.addEventListener("input", () => {
    chatInput.style.height = "auto";
    chatInput.style.height = Math.min(chatInput.scrollHeight, 140) + "px";
  });

  newChatBtn.addEventListener("click", startFreshChat);

  /* ===================== Vision panel ===================== */
  function handleFile(file) {
    if (!file || !file.type || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadedImageDataUrl = reader.result;
      imagePreview.src = uploadedImageDataUrl;
      imagePreview.hidden = false;
      uploadEmpty.hidden = true;
      removeImageBtn.hidden = false;
      analyzeBtn.disabled = false;
    };
    reader.readAsDataURL(file);
  }

  uploadZone.addEventListener("click", (e) => {
    if (e.target === removeImageBtn) return;
    imageInput.click();
  });
  uploadZone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      imageInput.click();
    }
  });
  imageInput.addEventListener("change", () => handleFile(imageInput.files[0]));

  ["dragover", "dragenter"].forEach((evt) =>
    uploadZone.addEventListener(evt, (e) => {
      e.preventDefault();
      uploadZone.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((evt) =>
    uploadZone.addEventListener(evt, (e) => {
      e.preventDefault();
      uploadZone.classList.remove("dragover");
    })
  );
  uploadZone.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));

  removeImageBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    uploadedImageDataUrl = null;
    imageInput.value = "";
    imagePreview.hidden = true;
    uploadEmpty.hidden = false;
    removeImageBtn.hidden = true;
    analyzeBtn.disabled = true;
  });

  analyzeBtn.addEventListener("click", async () => {
    if (!uploadedImageDataUrl) return;
    const question =
      visionQuestion.value.trim() ||
      "Is tasveer mein kya hai? Mujhe tafseel se, step by step samjhayen — agar yeh psychology se related material (diagram, notes, graph) hai to uski poori tashreeh karein.";

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Parh rahe hain...";
    visionResult.innerHTML = `<div class="vision-loading">${DOTS} Tasveer parhi ja rahi hai...</div>`;

    const messages = [
      {
        role: "user",
        content: [
          { type: "text", text: question },
          { type: "image_url", image_url: { url: uploadedImageDataUrl } },
        ],
      },
    ];

    try {
      const reply = await callApi("vision", messages);
      visionResult.innerHTML = `<div class="result-card">${renderRich(reply)}</div>`;
    } catch (err) {
      visionResult.innerHTML = `<div class="error-note">${friendlyError(err)}</div>`;
    } finally {
      analyzeBtn.disabled = false;
      analyzeBtn.textContent = "Tasveer ka Jawab Lein";
    }
  });

  /* ===================== Quiz panel ===================== */
  levelSelect.addEventListener("click", (e) => {
    const btn = e.target.closest(".level-btn");
    if (!btn) return;
    levelSelect.querySelectorAll(".level-btn").forEach((b) => {
      b.classList.toggle("active", b === btn);
      b.setAttribute("aria-checked", b === btn ? "true" : "false");
    });
    currentLevel = btn.dataset.level;
  });

  quizTopic.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      generateQuizBtn.click();
    }
  });

  function parseQuizJson(raw) {
    const cleaned = raw
      .trim()
      .replace(/^```json/i, "")
      .replace(/^```/, "")
      .replace(/```$/, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("empty quiz");
    return parsed;
  }

  function renderQuiz(items) {
    quizResult.innerHTML = "";
    items.forEach((q, idx) => {
      const card = document.createElement("div");
      card.className = "q-card";
      card.innerHTML = `
        <span class="q-num">Sawal ${idx + 1}</span>
        <div class="q-text"></div>
        <div class="q-options"></div>
      `;
      card.querySelector(".q-text").textContent = q.question;
      const optWrap = card.querySelector(".q-options");

      (q.options || []).forEach((opt, i) => {
        const ob = document.createElement("button");
        ob.className = "q-option";
        ob.type = "button";
        ob.textContent = opt;
        ob.addEventListener("click", () => {
          optWrap.querySelectorAll(".q-option").forEach((o) => (o.disabled = true));
          if (i === q.correctIndex) {
            ob.classList.add("correct");
          } else {
            ob.classList.add("incorrect");
            const correctBtn = optWrap.children[q.correctIndex];
            if (correctBtn) correctBtn.classList.add("correct");
          }
          if (q.explanation) {
            const ex = document.createElement("div");
            ex.className = "q-explain";
            const html = renderRich(q.explanation).replace(/^<p>/, "").replace(/<\/p>$/, "");
            ex.innerHTML = `<strong>Tashreeh:</strong> ${html}`;
            card.appendChild(ex);
          }
        });
        optWrap.appendChild(ob);
      });

      quizResult.appendChild(card);
    });
  }

  generateQuizBtn.addEventListener("click", async () => {
    const topic = quizTopic.value.trim();
    if (!topic) {
      quizResult.innerHTML = `<div class="error-note">Pehle koi topic likhein, phir quiz banayen.</div>`;
      return;
    }

    generateQuizBtn.disabled = true;
    generateQuizBtn.textContent = "Quiz Taiyar Ho Rahi Hai...";
    quizResult.innerHTML = `<div class="quiz-loading">${DOTS} Aap ke topic par MCQs taiyar ki ja rahi hain...</div>`;

    const levelLabel = { basic: "Basic", intermediate: "Intermediate", advanced: "Advanced", expert: "Expert (BSc/MSc)" }[currentLevel];
    const userMsg = `Topic: ${topic}\nDifficulty: ${levelLabel}\nPlease generate the quiz now.`;

    try {
      const reply = await callApi("quiz", [{ role: "user", content: userMsg }]);
      const items = parseQuizJson(reply);
      renderQuiz(items);
    } catch (err) {
      quizResult.innerHTML = `<div class="error-note">Quiz banane mein masla aa gaya. Dobara koshish karein.</div>`;
    } finally {
      generateQuizBtn.disabled = false;
      generateQuizBtn.textContent = "Quiz Banayen";
    }
  });

  /* ===================== Init ===================== */
  startFreshChat();
})();
