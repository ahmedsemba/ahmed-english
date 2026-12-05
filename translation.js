(() => {
  const input = document.getElementById('translationInput');
  const button = document.getElementById('translateButton');
  const status = document.getElementById('translationStatus');
  const result = document.getElementById('translationResult');
  const output = document.getElementById('translatedText');
  const direction = document.getElementById('translationDirection');
  const count = document.getElementById('charCount');
  const arabicPattern = /[\u0600-\u06FF]/;
  let currentTranslation = '';

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.style.color = isError ? '#d94848' : '';
  }

  function updateCount() {
    count.textContent = input.value.length + ' / 500';
  }

  async function translate() {
    const text = input.value.trim();
    if (!text) {
      setStatus('اكتب كلمة أو جملة أولًا.');
      input.focus();
      return;
    }
    if (text.length > 500) {
      setStatus('الحد الأقصى 500 حرف في المرة الواحدة.', true);
      return;
    }

    const isArabic = arabicPattern.test(text);
    const source = isArabic ? 'ar' : 'en';
    const target = isArabic ? 'en' : 'ar';
    const fromLabel = isArabic ? 'العربية' : 'الإنجليزية';
    const toLabel = isArabic ? 'الإنجليزية' : 'العربية';

    button.disabled = true;
    button.textContent = 'جارٍ الترجمة...';
    result.hidden = true;
    setStatus('جارٍ ترجمة النص...');
    try {
      const params = new URLSearchParams({
        q: text,
        langpair: source + '|' + target
      });
      const response = await fetch('https://api.mymemory.translated.net/get?' + params.toString(), {
        headers: { 'Accept': 'application/json' }
      });
      if (!response.ok) throw new Error('network');
      const data = await response.json();
      if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
        throw new Error(data.responseDetails || 'service');
      }
      currentTranslation = data.responseData.translatedText;
      output.textContent = currentTranslation;
      output.lang = target;
      output.dir = target === 'ar' ? 'rtl' : 'ltr';
      direction.textContent = fromLabel + ' ← ' + toLabel;
      result.hidden = false;
      setStatus('تمت الترجمة بنجاح.');
    } catch (error) {
      setStatus('تعذر إتمام الترجمة الآن. قد تكون الخدمة مشغولة أو وصل الاستخدام إلى الحد المجاني؛ حاول مرة أخرى لاحقًا.', true);
    } finally {
      button.disabled = false;
      button.textContent = 'ترجم الآن';
    }
  }

  input.addEventListener('input', updateCount);
  button.addEventListener('click', translate);
  input.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') translate();
  });
  document.getElementById('clearTranslation').addEventListener('click', () => {
    input.value = '';
    currentTranslation = '';
    result.hidden = true;
    updateCount();
    setStatus('اكتب كلمة أو جملة بالعربية أو الإنجليزية.');
    input.focus();
  });
  document.getElementById('copyTranslation').addEventListener('click', async () => {
    if (!currentTranslation) return;
    try {
      await navigator.clipboard.writeText(currentTranslation);
      setStatus('تم نسخ الترجمة.');
    } catch {
      setStatus('لم نتمكن من النسخ تلقائيًا؛ يمكنك تحديد الترجمة ونسخها.', true);
    }
  });
  document.getElementById('speakTranslation').addEventListener('click', () => {
    if (!currentTranslation || !('speechSynthesis' in window)) {
      setStatus('خاصية النطق غير متاحة في هذا المتصفح.', true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentTranslation);
    utterance.lang = output.lang === 'ar' ? 'ar' : 'en-US';
    window.speechSynthesis.speak(utterance);
  });
  updateCount();
})();
