// 朗讀功能：在每一段文字旁加上「🔊 聽」按鈕，按一下就念出來，再按一下停止。
(function () {
  if (!('speechSynthesis' in window)) return; // 瀏覽器不支援就不顯示按鈕

  // 哪些區塊要加朗讀按鈕：[區塊, 放按鈕的地方, 是不是小按鈕（只有 🔊）]
  // 放按鈕的地方寫 null = 直接放在區塊自己的最後面
  // 大區塊要排在小區塊前面
  var TARGETS = [
    ['.hero', 'h1'],
    ['.info-box', 'h2'],
    ['.chart-box', 'h2'],
    ['.entry', 'h3'],
    ['.steps li', 'h3'],
    ['.food-card', 'h3'],
    ['.project-card', 'h3'],
    ['.ff-demo', 'h2'],
    ['.launch-box', 'h2'],
    ['.baa-box', 'h2'],
    ['.snack-box', 'h2'],
    ['.conclusion', 'h2'],
    ['main figure', 'figcaption', true], // 照片下面的說明
    ['main > h2', null, true],           // 段落的大標題
    ['.site-header nav', null, true],    // 上面的選單
    ['footer', null, true]
  ];

  var synth = window.speechSynthesis;
  var current = null; // 正在朗讀的區塊

  function pickVoice() {
    var voices = synth.getVoices();
    var order = ['zh-TW', 'zh-HK', 'zh-CN', 'zh'];
    for (var i = 0; i < order.length; i++) {
      for (var j = 0; j < voices.length; j++) {
        if (voices[j].lang.replace('_', '-').indexOf(order[i]) === 0) return voices[j];
      }
    }
    return null;
  }

  // 去掉表情符號，避免念出奇怪的英文名稱
  function cleanText(text) {
    return text
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{2190}-\u{21FF}\u{23E9}-\u{23FF}]/gu, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  // 切成短句一句一句念（太長的句子有些瀏覽器會念到一半停掉）
  function splitSentences(text) {
    return text
      .split(/(?<=[。！？!?；])|\n+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.replace(/[\s，。、！？：「」（）｜|]/g, '').length > 0; });
  }

  // 按鈕上的字
  function label(btn, playing) {
    var mini = btn.classList.contains('tts-mini');
    if (playing) return mini ? '⏹' : '⏹ 停';
    return mini ? '🔊' : '🔊 聽';
  }

  // 要念的文字：選單一個一個念，其他的念整個區塊
  function textOf(block) {
    if (block.tagName === 'NAV') {
      return Array.prototype.map.call(block.querySelectorAll('a'), function (a) { return a.textContent; }).join('\n');
    }
    return block.innerText.replace(/🔊 聽|⏹ 停/g, '');
  }

  // 把按鈕變回原來的樣子
  function reset() {
    if (current) {
      current.block.classList.remove('tts-reading');
      current.btn.classList.remove('playing');
      current.btn.textContent = label(current.btn, false);
      current = null;
    }
  }

  function stop() {
    synth.cancel();
    reset();
  }

  function read(block, btn) {
    var wasThis = current && current.block === block;
    stop();
    if (wasThis) return; // 再按一次 = 停止

    var parts = splitSentences(cleanText(textOf(block)));
    if (!parts.length) return;

    current = { block: block, btn: btn };
    block.classList.add('tts-reading');
    btn.classList.add('playing');
    btn.textContent = label(btn, true);

    var voice = pickVoice();
    var me = current;
    parts.forEach(function (part, i) {
      var u = new SpeechSynthesisUtterance(part);
      u.lang = voice ? voice.lang : 'zh-TW';
      if (voice) u.voice = voice;
      u.rate = 0.9; // 念慢一點
      if (i === parts.length - 1) {
        // 念完了，或是被別的聲音（像小羊的「咩～」）打斷
        u.onend = u.onerror = function () { if (current === me) reset(); };
      }
      synth.speak(u);
    });
  }

  function addButtons() {
    TARGETS.forEach(function (t) {
      document.querySelectorAll(t[0]).forEach(function (block) {
        if (block.querySelector('.tts-btn')) return;
        var place = t[1] ? block.querySelector(t[1]) : block;
        if (!place) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = t[2] ? 'tts-btn tts-mini' : 'tts-btn';
        btn.textContent = label(btn, false);
        btn.setAttribute('aria-label', '朗讀這一段');
        btn.addEventListener('click', function (e) {
          e.preventDefault(); // 首頁卡片是連結，按朗讀時不要跳頁
          e.stopPropagation();
          read(block, btn);
        });
        place.appendChild(btn);
      });
    });
  }

  if (synth.onvoiceschanged !== undefined) synth.onvoiceschanged = function () {};
  window.addEventListener('pagehide', stop);
  addButtons();
})();
