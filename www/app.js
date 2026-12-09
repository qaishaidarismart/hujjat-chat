/* حجت چت — چت‌بات هوش مصنوعی با Gemini API
   کلید کاربر فقط در localStorage همین موبایل ذخیره می‌شود و
   فقط به generativelanguage.googleapis.com فرستاده می‌شود.
   هیچ کلیدی در کد نیست و هیچ جواب ساختگی داده نمی‌شود. */
(function () {
  "use strict";

  var LS_KEY = "hujjat.apiKey";
  var LS_MODEL = "hujjat.model";
  var LS_CHAT = "hujjat.chat";
  var DEFAULT_MODEL = "gemini-2.5-flash";
  var AI_STUDIO_URL = "https://aistudio.google.com/apikey";

  var SYSTEM_PROMPT =
    "تو یک دستیار هوش مصنوعی مهربان و مفید به نام «حجت چت» هستی. " +
    "به دری (لهجهٔ غزنی افغانستان) جواب بده، مگر اینکه کاربر به زبان دیگری بنویسد؛ " +
    "در آن صورت به همان زبان جواب بده. " +
    "جواب‌ها را کوتاه، روشن و درست بده و اگر چیزی را نمی‌دانی، صادقانه بگو نمی‌دانم.";

  function $(id) { return document.getElementById(id); }

  var chatEl = $("chat");
  var inputEl = $("input");
  var sendBtn = $("sendBtn");
  var typingEl = $("typing");
  var emptyState = $("emptyState");
  var chatView = $("chatView");
  var settingsView = $("settingsView");
  var setupBanner = $("setupBanner");
  var keyInput = $("keyInput");
  var modelInput = $("modelInput");
  var keyMsg = $("keyMsg");
  var keyStatus = $("keyStatus");

  var messages = loadChat();   // [{role: "user"|"model", text: "..."}]
  var sending = false;

  /* ---------- ذخیره و خواندن ---------- */
  function getKey() { try { return (localStorage.getItem(LS_KEY) || "").trim(); } catch (e) { return ""; } }
  function getModel() {
    try { return (localStorage.getItem(LS_MODEL) || "").trim() || DEFAULT_MODEL; }
    catch (e) { return DEFAULT_MODEL; }
  }
  function loadChat() {
    try {
      var raw = localStorage.getItem(LS_CHAT);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (m) {
        return m && (m.role === "user" || m.role === "model") && typeof m.text === "string";
      }).slice(-100);
    } catch (e) { return []; }
  }
  function saveChat() {
    try { localStorage.setItem(LS_CHAT, JSON.stringify(messages.slice(-100))); } catch (e) { /* پر شدن حافظه */ }
  }

  /* ---------- نمایش پیام‌ها ---------- */
  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderInline(s) {
    var out = escapeHtml(s);
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\n/g, "<br>");
    return out;
  }

  // متن ساده + بولد + کد درون‌خطی + بلوک کد
  function renderText(s) {
    var parts = s.split(/```/);
    var html = "";
    for (var i = 0; i < parts.length; i++) {
      if (i % 2 === 1) {
        html += "<pre><code>" + escapeHtml(parts[i].replace(/^\n/, "")) + "</code></pre>";
      } else {
        var paras = parts[i].split(/\n{2,}/);
        for (var j = 0; j < paras.length; j++) {
          if (paras[j].trim() === "") continue;
          html += "<p>" + renderInline(paras[j]) + "</p>";
        }
      }
    }
    return html || "<p></p>";
  }

  function messageEl(msg, index) {
    var div = document.createElement("div");
    div.className = "msg " + (msg.role === "user" ? "msg-user" : "msg-model");
    div.innerHTML = renderText(msg.text);
    if (msg.role === "model") {
      var actions = document.createElement("div");
      actions.className = "msg-actions";
      var copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "copy-btn";
      copyBtn.textContent = "کپی";
      copyBtn.addEventListener("click", function () {
        copyText(msg.text, copyBtn);
      });
      actions.appendChild(copyBtn);
      div.appendChild(actions);
    }
    return div;
  }

  function renderAll() {
    chatEl.innerHTML = "";
    for (var i = 0; i < messages.length; i++) {
      chatEl.appendChild(messageEl(messages[i], i));
    }
    emptyState.style.display = messages.length ? "none" : "";
    scrollToBottom();
  }

  function addErrorMessage(text) {
    var div = document.createElement("div");
    div.className = "msg msg-error";
    div.textContent = text;
    chatEl.appendChild(div);
    emptyState.style.display = "none";
    scrollToBottom();
  }

  function scrollToBottom() {
    requestAnimationFrame(function () {
      chatView.scrollTop = chatView.scrollHeight;
    });
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      btn.textContent = "کپی شد ✓";
      setTimeout(function () { btn.textContent = "کپی"; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* نشد */ }
    document.body.removeChild(ta);
  }

  /* ---------- فرستادن پیام ---------- */
  function buildContents() {
    // ۵ گفت‌وگوی آخر (۱۰ پیام) پیش از پیام تازه — پیام تازه را خود
    // تابع send پیش‌تر به messages اضافه کرده، پس آخرین عنصر را کنار می‌گذاریم
    // تا پیام تازه دو بار فرستاده نشود؛ بعد callGemini خودش اضافه‌اش می‌کند.
    var history = messages.slice(0, -1).slice(-10).map(function (m) {
      return { role: m.role, parts: [{ text: m.text }] };
    });
    return history;
  }

  function friendlyError(status, err) {
    if (err && err.name === "AbortError") return "پاسخ دیر رسید. دوباره امتحان کن.";
    if (status === 400) return "کلید یا نام مدل درست نیست. کلید را در تنظیمات چک کن.";
    if (status === 401 || status === 403) return "کلید قبول نشد. یک کلید تازه بساز و در تنظیمات بگذار.";
    if (status === 404) return "این مدل پیدا نشد. نام مدل را در تنظیمات چک کن (مثلاً gemini-2.5-flash).";
    if (status === 429) return "سقف روزانهٔ کلید رایگان پر شده است. کمی بعد دوباره امتحان کن.";
    if (status === 500 || status === 502 || status === 503) return "سرور گوگل فعلاً جواب نمی‌دهد. کمی بعد دوباره امتحان کن.";
    if (err) return "به انترنت وصل نیستی. وای‌فای یا موبایل دیتا را چک کن.";
    return "خطایی شد. دوباره امتحان کن.";
  }

  function callGemini(userText) {
    var key = getKey();
    var model = getModel();
    var url = "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) + ":generateContent";

    var contents = buildContents();
    contents.push({ role: "user", parts: [{ text: userText }] });

    var body = {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
    };

    var controller = null;
    var timeoutId = null;
    if (typeof AbortController !== "undefined") {
      controller = new AbortController();
      timeoutId = setTimeout(function () { controller.abort(); }, 60000);
    }

    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key
      },
      body: JSON.stringify(body),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timeoutId) clearTimeout(timeoutId);
      if (!res.ok) {
        var err = new Error("HTTP " + res.status);
        err.status = res.status;
        throw err;
      }
      return res.json();
    }).then(function (data) {
      var cands = (data && data.candidates) || [];
      if (!cands.length) throw new Error("NO_CANDIDATES");
      var parts = (cands[0].content && cands[0].content.parts) || [];
      var text = parts.map(function (p) { return p.text || ""; }).join("").trim();
      if (!text) throw new Error("NO_CANDIDATES");
      return text;
    }).catch(function (err) {
      if (timeoutId) clearTimeout(timeoutId);
      if (err && err.message === "NO_CANDIDATES") {
        throw new Error("جوابی برنگشت. دوباره بپرس.");
      }
      var status = (err && err.status) || 0;
      var isNetwork = !status && err && err.name !== "AbortError";
      throw new Error(friendlyError(status, isNetwork ? err : (err.name === "AbortError" ? err : null)));
    });
  }

  function sendMessage(text) {
    var trimmed = (text || "").trim();
    if (!trimmed || sending) return;
    if (!getKey()) {
      showSettings();
      setKeyMsg("اول کلید رایگان Gemini را بگذار.", "error");
      return;
    }
    sending = true;
    sendBtn.disabled = true;
    inputEl.value = "";
    autoResize();

    messages.push({ role: "user", text: trimmed });
    saveChat();
    renderAll();
    typingEl.hidden = false;
    scrollToBottom();

    callGemini(trimmed).then(function (reply) {
      messages.push({ role: "model", text: reply });
      saveChat();
      renderAll();
    }).catch(function (err) {
      // اول رندر دوباره، بعد پیام خطا — وگرنه renderAll پیام خطا را پاک می‌کند
      renderAll();
      addErrorMessage(err && err.message ? err.message : "خطایی شد. دوباره امتحان کن.");
    }).then(function () {
      typingEl.hidden = true;
      sending = false;
      sendBtn.disabled = false;
      inputEl.focus();
    });
  }

  /* ---------- نماها ---------- */
  function showSettings() {
    refreshKeyStatus();
    modelInput.value = getModel();
    settingsView.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function showChat() {
    settingsView.hidden = true;
    document.body.style.overflow = "";
    refreshSetupBanner();
    inputEl.focus();
  }

  function refreshSetupBanner() {
    setupBanner.hidden = !!getKey();
  }

  function refreshKeyStatus() {
    var key = getKey();
    if (key) {
      keyStatus.textContent = "کلید ذخیره شده است (••••" + key.slice(-4) + ").";
      keyStatus.className = "key-status";
    } else {
      keyStatus.textContent = "هنوز کلیدی ذخیره نشده است.";
      keyStatus.className = "key-status none";
    }
  }

  function setKeyMsg(text, kind) {
    keyMsg.textContent = text;
    keyMsg.className = "field-msg " + (kind || "");
    keyMsg.hidden = false;
  }

  function openExternal(url) {
    try {
      if (window.cordova && window.cordova.InAppBrowser) {
        window.cordova.InAppBrowser.open(url, "_system");
        return;
      }
    } catch (e) { /* ادامه با مرورگر */ }
    window.open(url, "_blank");
  }

  /* ---------- ورودی ---------- */
  function autoResize() {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 140) + "px";
  }

  inputEl.addEventListener("input", autoResize);
  inputEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputEl.value);
    }
  });
  sendBtn.addEventListener("click", function () { sendMessage(inputEl.value); });

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      sendMessage(chip.getAttribute("data-prompt") || chip.textContent);
    });
  });

  /* ---------- دکمه‌های سربرگ ---------- */
  $("newChatBtn").addEventListener("click", function () {
    messages = [];
    saveChat();
    renderAll();
    inputEl.focus();
  });
  $("settingsBtn").addEventListener("click", showSettings);
  $("backBtn").addEventListener("click", showChat);
  $("setupBannerBtn").addEventListener("click", showSettings);

  /* ---------- تنظیمات: کلید و مدل ---------- */
  $("toggleKeyBtn").addEventListener("click", function () {
    var show = keyInput.type === "password";
    keyInput.type = show ? "text" : "password";
    this.textContent = show ? "پنهان کن" : "نشان بده";
  });

  $("saveKeyBtn").addEventListener("click", function () {
    var key = keyInput.value.trim();
    if (!key) {
      setKeyMsg("اول کلید را بچسبان.", "error");
      return;
    }
    if (key.indexOf("AIza") !== 0 || key.length < 30) {
      setKeyMsg("این شبیه کلید Gemini نیست — کلید درست با AIza شروع می‌شود (این چهار حرف اول هر کلید گوگل است، اسم کسی نیست). دوباره کپی کن.", "error");
      return;
    }
    try { localStorage.setItem(LS_KEY, key); } catch (e) { /* نشد */ }
    var model = modelInput.value.trim() || DEFAULT_MODEL;
    try { localStorage.setItem(LS_MODEL, model); } catch (e) { /* نشد */ }
    keyInput.value = "";
    setKeyMsg("کلید ذخیره شد ✓", "ok");
    refreshKeyStatus();
    refreshSetupBanner();
  });

  $("deleteKeyBtn").addEventListener("click", function () {
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* نشد */ }
    keyInput.value = "";
    setKeyMsg("کلید حذف شد.", "ok");
    refreshKeyStatus();
    refreshSetupBanner();
  });

  modelInput.addEventListener("change", function () {
    var model = modelInput.value.trim() || DEFAULT_MODEL;
    try { localStorage.setItem(LS_MODEL, model); } catch (e) { /* نشد */ }
  });

  $("openAiStudioBtn").addEventListener("click", function () {
    openExternal(AI_STUDIO_URL);
  });

  /* ---------- شروع ---------- */
  modelInput.value = getModel();
  refreshKeyStatus();
  refreshSetupBanner();
  renderAll();
  autoResize();

  // اگر کلید هست، فوکس روی ورودی؛ اگر نیست، بنر راهنما خودش معلوم است
  if (getKey()) inputEl.focus();
})();
