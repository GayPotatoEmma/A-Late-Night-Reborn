// A Late Night Reborn - Shared Signups, Calendar, Security & Roster Viewer Utilities
(function () {
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHttpUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    try {
      var u = new URL(s, window.location.origin);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch (e) {}
    return '';
  }

  function getRaidMeta(contentTypeOrName) {
    var s = String(contentTypeOrName || '').trim();
    var u = s.toUpperCase();
    if (u === 'FT:M' || u === 'FTM' || u.indexOf('MAGIC') !== -1 || u.indexOf('[FT:M]') !== -1) {
      return { key: 'FT:M', filterKey: 'ftm', cls: 'rb-ftm', badgeClass: 'ftm', label: 'FT:M' };
    }
    if (u === 'CHAOTIC' || u === 'C' || u.indexOf('CHAOTIC') !== -1 || u.indexOf('CLOUD OF DARKNESS') !== -1) {
      return { key: 'Chaotic', filterKey: 'chaotic', cls: 'rb-chaotic', badgeClass: 'chaotic', label: 'Chaotic' };
    }
    if (u === 'BA' || u.indexOf('BALDESION') !== -1 || u.indexOf('[BA]') !== -1) {
      return { key: 'BA', filterKey: 'ba', cls: 'rb-ba', badgeClass: 'ba', label: 'BA' };
    }
    if (u === 'DRS' || u.indexOf('DELUBRUM') !== -1 || u.indexOf('[DRS]') !== -1) {
      return { key: 'DRS', filterKey: 'drs', cls: 'rb-drs', badgeClass: 'drs', label: 'DRS' };
    }
    if (u === 'FT:B' || u === 'FTB' || u.indexOf('BLOOD') !== -1 || u.indexOf('[FT:B]') !== -1) {
      return { key: 'FT:B', filterKey: 'ftb', cls: 'rb-ftb', badgeClass: 'ftb', label: 'FT:B' };
    }
    return { key: s || 'Other', filterKey: 'other', cls: 'rb-other', badgeClass: 'ftb', label: s || 'Run' };
  }

  function matchSignupToEvent(signup, ev) {
    if (!signup || !ev) return false;
    if (signup.event_id && ev.id && String(signup.event_id) === String(ev.id)) return true;
    if (
      signup.run_key &&
      ev.run_key &&
      signup.run_key === ev.run_key &&
      (!signup.content_type || !ev.content_type || signup.content_type === ev.content_type)
    ) {
      return true;
    }
    if (signup.tab_name && ev.tab_name && signup.tab_name === ev.tab_name) return true;
    return false;
  }

  function formatUtcIcsDate(ms) {
    return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function escapeIcsText(text) {
    return String(text || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function buildFallbackGcalUrl(ev) {
    if (!ev || ev.is_cancelled || !ev.start_time) return '';
    var startMs = Number(ev.start_time) * 1000;
    if (!Number.isFinite(startMs) || startMs <= 0) return '';
    var startStr = formatUtcIcsDate(startMs);
    var endStr = formatUtcIcsDate(startMs + 3 * 3600 * 1000);
    var title = ev.name || ev.run_name || 'ALNR Community Run';
    var params = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: startStr + '/' + endStr,
      details: 'A Late Night Reborn community run on EU. Discord: https://discord.gg/alnr'
    });
    return 'https://calendar.google.com/calendar/render?' + params.toString();
  }

  function parseGcalDates(gcalUrl) {
    if (!gcalUrl) return null;
    try {
      var u = new URL(String(gcalUrl));
      var dates = u.searchParams.get('dates') || '';
      var m = dates.match(/^(\d{8}T\d{6}Z)\/(\d{8}T\d{6}Z)$/);
      if (m) {
        return { startStr: m[1], endStr: m[2], text: u.searchParams.get('text') || '' };
      }
    } catch (e) {}
    return null;
  }

  function downloadEventIcs(evOrSignup) {
    if (!evOrSignup) return false;
    var gcalParsed = parseGcalDates(evOrSignup.gcal_url);
    var startStr = '';
    var endStr = '';
    var startMs = Number(evOrSignup.start_time) * 1000;

    if (gcalParsed) {
      startStr = gcalParsed.startStr;
      endStr = gcalParsed.endStr;
    } else {
      if (!Number.isFinite(startMs) || startMs <= 0) return false;
      var endMs = evOrSignup.end_time ? Number(evOrSignup.end_time) * 1000 : (startMs + 3 * 3600 * 1000);
      if (!Number.isFinite(endMs) || endMs <= startMs) endMs = startMs + 3 * 3600 * 1000;
      startStr = formatUtcIcsDate(startMs);
      endStr = formatUtcIcsDate(endMs);
    }

    var title = String(evOrSignup.name || evOrSignup.run_name || (gcalParsed && gcalParsed.text) || 'ALNR Community Run').trim();
    var uidBase = String(evOrSignup.event_id || evOrSignup.id || evOrSignup.run_key || startStr).replace(/[^a-zA-Z0-9_-]/g, '');
    var nowStr = formatUtcIcsDate(Date.now());
    var descParts = ['A Late Night Reborn community run on EU.'];
    if (evOrSignup.character_name) descParts.push('Character: ' + evOrSignup.character_name);
    if (evOrSignup.assigned_party_label) descParts.push('Assigned Party: ' + evOrSignup.assigned_party_label);
    descParts.push('Discord: https://discord.gg/alnr');

    var icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//A Late Night Reborn//Run Signups//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:alnr-' + uidBase + '@alatenightreborn.com',
      'DTSTAMP:' + nowStr,
      'DTSTART:' + startStr,
      'DTEND:' + endStr,
      'SUMMARY:' + escapeIcsText(title),
      'DESCRIPTION:' + escapeIcsText(descParts.join('\n')),
      'LOCATION:' + escapeIcsText('FFXIV EU Data Center (https://discord.gg/alnr)'),
      'END:VEVENT',
      'END:VCALENDAR'
    ];

    var blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'alnr-run';
    a.href = url;
    a.download = slug + '.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    if (typeof window.alnrToast === 'function') {
      window.alnrToast('Calendar file (.ics) downloaded', 'success');
    }
    return true;
  }

  function syncAnyRoleChips(container, clickedBtn) {
    if (!container || !clickedBtn) return;
    var roleId = clickedBtn.getAttribute('data-role');
    var allRoleBtns = Array.prototype.slice.call(container.querySelectorAll('.chip-btn[data-role]'));
    var anyBtn = container.querySelector('.chip-btn[data-role="Any"]');
    var specificBtns = allRoleBtns.filter(function (b) { return b.getAttribute('data-role') !== 'Any'; });

    if (roleId === 'Any') {
      var willSelect = !clickedBtn.classList.contains('selected');
      allRoleBtns.forEach(function (b) {
        b.classList.toggle('selected', willSelect);
        b.setAttribute('aria-pressed', willSelect ? 'true' : 'false');
      });
    } else {
      var nowSelected = !clickedBtn.classList.contains('selected');
      clickedBtn.classList.toggle('selected', nowSelected);
      clickedBtn.setAttribute('aria-pressed', nowSelected ? 'true' : 'false');
      if (anyBtn) {
        var allSpecificSelected = specificBtns.length > 0 && specificBtns.every(function (b) {
          return b.classList.contains('selected');
        });
        anyBtn.classList.toggle('selected', allSpecificSelected);
        anyBtn.setAttribute('aria-pressed', allSpecificSelected ? 'true' : 'false');
      }
    }
  }

  var rosterLastTrigger = null;

  function ensureRosterLightbox() {
    var backdrop = document.getElementById('roster-lightbox-backdrop');
    if (backdrop) return backdrop;

    backdrop = document.createElement('div');
    backdrop.id = 'roster-lightbox-backdrop';
    backdrop.className = 'roster-lightbox-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'roster-lightbox-title');
    backdrop.hidden = true;
    backdrop.innerHTML =
      '<div class="roster-lightbox-dialog">' +
        '<div class="roster-lightbox-header">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            '<span class="roster-lightbox-title" id="roster-lightbox-title">Run Roster</span>' +
            '<span class="roster-lightbox-callout" id="roster-lightbox-callout" hidden></span>' +
          '</div>' +
          '<div class="roster-lightbox-actions">' +
            '<a id="roster-lightbox-open-raw" href="#" target="_blank" rel="noopener noreferrer" class="my-signup-quick-link">' +
              '<span class="material-symbols-outlined" aria-hidden="true">open_in_new</span>' +
              '<span>Open Image</span>' +
            '</a>' +
            '<button type="button" class="modal-close-btn" id="roster-lightbox-close" aria-label="Close roster preview">' +
              '<span class="material-symbols-outlined" aria-hidden="true">close</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="roster-lightbox-body">' +
          '<img id="roster-lightbox-img" class="roster-lightbox-img" alt="Published run roster" />' +
        '</div>' +
      '</div>';

    document.body.appendChild(backdrop);

    function closeRoster() {
      if (backdrop.hidden) return;
      backdrop.hidden = true;
      document.body.style.overflow = '';
      var img = document.getElementById('roster-lightbox-img');
      if (img) {
        img.classList.remove('is-zoomed');
        img.removeAttribute('src');
      }
      if (rosterLastTrigger && typeof rosterLastTrigger.focus === 'function') {
        rosterLastTrigger.focus();
      }
      rosterLastTrigger = null;
    }

    backdrop.addEventListener('click', function (ev) {
      if (ev.target === backdrop) closeRoster();
    });
    var closeBtn = document.getElementById('roster-lightbox-close');
    if (closeBtn) closeBtn.addEventListener('click', closeRoster);

    var imgEl = document.getElementById('roster-lightbox-img');
    if (imgEl) {
      imgEl.addEventListener('click', function () {
        imgEl.classList.toggle('is-zoomed');
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && !backdrop.hidden) {
        closeRoster();
      }
    });

    return backdrop;
  }

  function openRosterLightbox(opts) {
    var safeUrl = safeHttpUrl(opts && opts.url);
    if (!safeUrl) return false;
    rosterLastTrigger = (opts && opts.trigger) || document.activeElement;
    var backdrop = ensureRosterLightbox();
    var titleEl = document.getElementById('roster-lightbox-title');
    var calloutEl = document.getElementById('roster-lightbox-callout');
    var rawLink = document.getElementById('roster-lightbox-open-raw');
    var imgEl = document.getElementById('roster-lightbox-img');

    if (titleEl) titleEl.textContent = (opts && opts.title) || 'Run Roster';
    if (calloutEl) {
      if (opts && opts.assignmentLabel) {
        calloutEl.textContent = opts.assignmentLabel;
        calloutEl.hidden = false;
      } else {
        calloutEl.textContent = '';
        calloutEl.hidden = true;
      }
    }
    if (rawLink) rawLink.href = safeUrl;
    if (imgEl) {
      imgEl.classList.remove('is-zoomed');
      imgEl.src = safeUrl;
      imgEl.alt = ((opts && opts.title) || 'Run') + ' roster';
    }
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    var closeBtn = document.getElementById('roster-lightbox-close');
    if (closeBtn) closeBtn.focus();
    return true;
  }

  window.ALNR_SIGNUP_UTILS = {
    escapeHtml: escapeHtml,
    safeHttpUrl: safeHttpUrl,
    getRaidMeta: getRaidMeta,
    matchSignupToEvent: matchSignupToEvent,
    buildFallbackGcalUrl: buildFallbackGcalUrl,
    downloadEventIcs: downloadEventIcs,
    syncAnyRoleChips: syncAnyRoleChips,
    openRosterLightbox: openRosterLightbox
  };
})();
