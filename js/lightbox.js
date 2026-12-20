/* Lightbox - accessible diagram preview with keyboard nav, captions, prev/next, and zoom */
(function () {
  var overlay = document.getElementById('lightbox');
  if (!overlay) return;

  var lbImg = document.getElementById('lightbox-img');
  var closeBtn = document.getElementById('lightbox-close');
  var lastTrigger = null;
  var items = [];
  var currentIndex = -1;

  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Enlarged diagram');
  overlay.setAttribute('aria-hidden', 'true');

  if (closeBtn && !closeBtn.getAttribute('type')) {
    closeBtn.setAttribute('type', 'button');
  }

  // Wrap image in scrollable stage if not already wrapped
  if (lbImg && (!lbImg.parentElement || !lbImg.parentElement.classList.contains('lightbox-stage'))) {
    var stage = document.createElement('div');
    stage.className = 'lightbox-stage';
    lbImg.parentNode.insertBefore(stage, lbImg);
    stage.appendChild(lbImg);
  }

  // Inject Prev / Next controls and Caption bar
  var prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'lightbox-nav-btn prev';
  prevBtn.setAttribute('aria-label', 'Previous diagram');
  prevBtn.innerHTML = '&#8249;';
  prevBtn.hidden = true;

  var nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'lightbox-nav-btn next';
  nextBtn.setAttribute('aria-label', 'Next diagram');
  nextBtn.innerHTML = '&#8250;';
  nextBtn.hidden = true;

  var captionBar = document.createElement('div');
  captionBar.className = 'lightbox-caption-bar';
  captionBar.hidden = true;

  overlay.appendChild(prevBtn);
  overlay.appendChild(nextBtn);
  overlay.appendChild(captionBar);

  function collectItems() {
    items = [];
    document.querySelectorAll('.section-img, .lightbox-trigger').forEach(function (el) {
      var img = el.tagName === 'IMG' ? el : el.querySelector('img');
      if (!img || !img.src) return;
      var idx = items.length;
      items.push({ el: el, img: img, src: img.src, alt: img.alt || '' });

      if (el.tagName === 'IMG') {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', img.alt ? ('Enlarge diagram: ' + img.alt) : 'Enlarge diagram');
      }

      el.addEventListener('click', function () {
        openAt(idx, el);
      });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          openAt(idx, el);
        }
      });
    });
  }

  function renderCurrent() {
    var item = items[currentIndex];
    if (!item || !lbImg) return;
    lbImg.classList.remove('zoomed');
    lbImg.src = item.src;
    lbImg.alt = item.alt || 'Enlarged diagram';
    overlay.scrollTop = 0;
    overlay.scrollLeft = 0;

    var hasMulti = items.length > 1;
    prevBtn.hidden = !hasMulti;
    nextBtn.hidden = !hasMulti;

    if (item.alt || hasMulti) {
      captionBar.innerHTML = '';
      if (hasMulti) {
        var counter = document.createElement('span');
        counter.className = 'lightbox-counter';
        counter.textContent = (currentIndex + 1) + ' / ' + items.length;
        captionBar.appendChild(counter);
      }
      if (item.alt) {
        var text = document.createElement('span');
        text.textContent = item.alt;
        captionBar.appendChild(text);
      }
      captionBar.hidden = false;
    } else {
      captionBar.hidden = true;
    }
  }

  function openAt(idx, triggerEl) {
    if (idx < 0 || idx >= items.length) return;
    lastTrigger = triggerEl || document.activeElement;
    currentIndex = idx;
    renderCurrent();
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!overlay.classList.contains('active')) return;
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    if (lbImg) {
      lbImg.classList.remove('zoomed');
      lbImg.removeAttribute('src');
    }
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function step(delta) {
    if (items.length <= 1) return;
    currentIndex = (currentIndex + delta + items.length) % items.length;
    renderCurrent();
  }

  if (lbImg) {
    lbImg.addEventListener('click', function (e) {
      e.stopPropagation();
      lbImg.classList.toggle('zoomed');
    });
  }

  prevBtn.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
  nextBtn.addEventListener('click', function (e) { e.stopPropagation(); step(1); });

  if (closeBtn) {
    closeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      close();
    });
  }

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay || (e.target && e.target.classList && e.target.classList.contains('lightbox-stage'))) {
      close();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!overlay.classList.contains('active')) return;
    if (e.key === 'Escape') {
      close();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'Tab') {
      var focusables = Array.prototype.slice.call(overlay.querySelectorAll('button:not([hidden])'));
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  collectItems();
}());
