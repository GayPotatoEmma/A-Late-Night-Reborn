// Dynamic Run Signups Module for A Late Night Reborn

(function () {
    const _cfg = window.ALNR_CONFIG || {};
    const _u = window.ALNR_SIGNUP_UTILS || {};
    const DISCORD_CLIENT_ID = _cfg.DISCORD_CLIENT_ID || "1526282207185080411";

    function getApiUrl() {
        if (typeof _cfg.getApiUrl === 'function') return _cfg.getApiUrl(true);
        return _cfg.API_URL || 'https://api.alatenightreborn.com';
    }

    function safeHttpUrl(raw) {
        return typeof _u.safeHttpUrl === 'function' ? _u.safeHttpUrl(raw) : '';
    }

    function matchSignupToEvent(s, ev) {
        if (typeof _u.matchSignupToEvent === 'function') return _u.matchSignupToEvent(s, ev);
        if (!s || !ev) return false;
        return Boolean(
            (s.event_id && ev.id && s.event_id === ev.id) ||
            (s.run_key && ev.run_key && s.run_key === ev.run_key && (!s.content_type || s.content_type === ev.content_type)) ||
            (s.tab_name && ev.tab_name && s.tab_name === ev.tab_name)
        );
    }

    let currentUser = null;
    let allEvents = [];
    let selectedEvent = null;
    let activeFilter = 'all';
    let mySignupsList = [];
    let activePrefsTab = 'Chaotic';
    let prefsModalInitialSnapshot = '';
    let phantomWarningContext = 'form'; // 'form' or 'modal'
    let activeProfileTab = 'signups'; // 'signups' | 'stats' | 'prefs' | 'verify'
    let cachedMyStats = null;
    let myStatsLoading = false;
    let activeStatsRaidFilter = 'all';
    let statsHistoryVisibleCount = 10;
    let pendingVerification = null;
    let verifyReverifyMode = false;
    let verifyBusy = false;
    let verifyAlert = null;
    let verifyDraftInput = '';
    let lastModalTrigger = null;
    let statsNeedsCountUp = true;
    let justSubmittedEventId = null;

    function shouldAnimateRefresh() {
        const html = document.documentElement;
        const theme = html.getAttribute('data-theme') || '';
        if (theme.indexOf('lite') !== -1) return false;
        try {
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
        } catch (e) {}
        return true;
    }

    function triggerPanelEnter(el) {
        if (!el || !shouldAnimateRefresh()) return;
        el.classList.remove('ds-panel-enter');
        void el.offsetWidth;
        el.classList.add('ds-panel-enter');
    }

    function animateCountUp(el, target, suffix = '') {
        if (!el || !shouldAnimateRefresh() || target <= 0) {
            if (el) el.textContent = `${target}${suffix}`;
            return;
        }
        const duration = 360;
        const start = performance.now();
        function tick(now) {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${Math.round(target * eased)}${suffix}`;
            if (p < 1) requestAnimationFrame(tick);
            else el.textContent = `${target}${suffix}`;
        }
        requestAnimationFrame(tick);
    }

    // ── Raid, Role, Job & Progression Definitions (from js/signup-data.js) ──────
    const _data = window.ALNR_SIGNUP_DATA || {};
    const PREFS_STORAGE_KEY = _data.PREFS_STORAGE_KEY || 'alnr_signup_preferences_v1';
    const CONTENT_TYPES = _data.CONTENT_TYPES || ['Chaotic', 'FT:B', 'FT:M', 'BA', 'DRS'];
    const CONTENT_SCHEMA_VERSIONS = _data.CONTENT_SCHEMA_VERSIONS || { 'Chaotic': 1, 'FT:B': 1, 'FT:M': 1, 'BA': 1, 'DRS': 1 };
    const BA_LOGOS_ACTIONS = _data.BA_LOGOS_ACTIONS || [];
    const DRS_LOST_ACTIONS = _data.DRS_LOST_ACTIONS || [];
    const DRS_DUEL_OPTIONS = _data.DRS_DUEL_OPTIONS || [];
    const getPartyOptionsForContent = _data.getPartyOptionsForContent || (() => [{ value: 'Any', label: 'Any Party' }]);
    const ALL_ROLES = _data.ALL_ROLES || [];
    const REGEN_HEALER_JOBS = _data.REGEN_HEALER_JOBS || [];
    const SHIELD_HEALER_JOBS = _data.SHIELD_HEALER_JOBS || [];
    const JOBS_BY_ROLE = _data.JOBS_BY_ROLE || {};
    const PHANTOM_JOBS = _data.PHANTOM_JOBS || [];
    const PROG_OPTIONS = _data.PROG_OPTIONS || {};

    const IS_PROFILE_PAGE = Boolean(document.body && document.body.dataset && document.body.dataset.page === 'profile');

    // ── OAuth2 Flow Handlers ─────────────────────────────────────────────────────

    function getRedirectUri() {
        if (IS_PROFILE_PAGE) {
            return window.location.origin + '/signups';
        }
        return window.location.origin + window.location.pathname;
    }

    function generateOAuthState() {
        try {
            const array = new Uint8Array(16);
            window.crypto.getRandomValues(array);
            return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
        } catch (e) {
            return Math.random().toString(36).substring(2) + Date.now().toString(36);
        }
    }

    function initiateDiscordLogin() {
        const redirect = encodeURIComponent(getRedirectUri());
        const state = generateOAuthState();
        try {
            sessionStorage.setItem('alnr_oauth_state', state);
            if (IS_PROFILE_PAGE) {
                sessionStorage.setItem('alnr_post_auth_redirect', window.location.pathname + window.location.search);
            } else {
                sessionStorage.removeItem('alnr_post_auth_redirect');
                const params = new URLSearchParams(window.location.search);
                const runToSave = (selectedEvent && selectedEvent.id) || params.get('event') || params.get('run');
                if (runToSave) {
                    sessionStorage.setItem('alnr_oauth_run', runToSave);
                }
            }
        } catch (e) {
            console.warn('[Signups Auth] Could not store oauth state:', e);
        }
        const oauthUrl = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&response_type=code&redirect_uri=${redirect}&scope=identify&state=${encodeURIComponent(state)}`;
        window.location.href = oauthUrl;
    }

    async function signOut(allDevices = false) {
        // 1. Invalidate session token(s) on server and clear session cookies
        const endpoint = allDevices ? '/api/public/auth/logout-all' : '/api/public/auth/logout';
        try {
            await fetch(`${getApiUrl()}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                credentials: 'include'
            });
        } catch (err) {
            console.warn('[Signups Auth] Logout request error:', err);
        }

        // 2. Wipe client storage & in-memory session
        localStorage.removeItem('alnr_session_token');
        try {
            sessionStorage.removeItem('alnr_oauth_state');
            sessionStorage.removeItem('alnr_oauth_run');
        } catch (e) {}
        currentUser = null;
        mySignupsList = [];
        pendingVerification = null;
        verifyReverifyMode = false;
        verifyAlert = null;

        // 3. Clear "My Active Signups" list & cached run stats
        const mySignupsListEl = document.getElementById('my-signups-list');
        if (mySignupsListEl) mySignupsListEl.innerHTML = '';
        const tabCountBadge = document.getElementById('profile-tab-signups-count');
        if (tabCountBadge) {
            tabCountBadge.textContent = '0';
            tabCountBadge.style.display = 'none';
        }
        cachedMyStats = null;
        activeStatsRaidFilter = 'all';
        statsHistoryVisibleCount = 10;

        // 4. Close any open Application Details modal & wipe body
        closeApplicationModal();
        const modalBody = document.getElementById('modal-details-body');
        if (modalBody) modalBody.innerHTML = '';

        // 5. Reset user input fields
        const charNameInput = document.getElementById('input-char-name');
        const discordInput = document.getElementById('input-discord-name');
        const friendGroupInput = document.getElementById('input-friend-group');
        const notesInput = document.getElementById('input-notes');
        if (charNameInput) charNameInput.value = '';
        if (discordInput) {
            discordInput.value = '';
            discordInput.disabled = false;
        }
        if (friendGroupInput) friendGroupInput.value = '';
        if (notesInput) notesInput.value = '';

        // 6. Reset already registered notice & status alerts
        const alreadyRegisteredBox = document.getElementById('signup-already-registered-box');
        if (alreadyRegisteredBox) alreadyRegisteredBox.style.display = 'none';
        hideStatusAlert();

        // 7. Re-render UI
        renderAuthBanner();
        renderFormInputs();
    }

    async function handleAuthCodeIfPresent() {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const state = params.get('state');
        if (!code) return;

        // Clean query params from browser URL bar immediately while preserving run/event if present
        let preservedRun = params.get('event') || params.get('run');
        try {
            if (!preservedRun) {
                preservedRun = sessionStorage.getItem('alnr_oauth_run');
            }
        } catch (e) {}
        const cleanUrl = window.location.origin + window.location.pathname + (preservedRun ? `?run=${encodeURIComponent(preservedRun)}` : '');
        window.history.replaceState({}, document.title, cleanUrl);

        // Verify OAuth state to prevent Login CSRF
        let storedState = null;
        try {
            storedState = sessionStorage.getItem('alnr_oauth_state');
            sessionStorage.removeItem('alnr_oauth_state');
        } catch (e) {}

        if (!state || !storedState || state !== storedState) {
            console.error('[Signups Auth] OAuth state verification failed.');
            showStatusAlert('Authentication failed: Security state verification mismatch. Please try signing in again.', 'error');
            return;
        }

        showStatusAlert('Authenticating with Discord...', 'info');

        try {
            const res = await fetch(`${getApiUrl()}/api/public/auth/discord`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                credentials: 'include',
                body: JSON.stringify({ code: code, redirect_uri: getRedirectUri() })
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || 'Discord authentication failed.');
            }

            const data = await res.json();
            currentUser = data.user;
            try {
                const postRedirect = sessionStorage.getItem('alnr_post_auth_redirect');
                if (postRedirect) {
                    sessionStorage.removeItem('alnr_post_auth_redirect');
                    if ((postRedirect.startsWith('/') && !postRedirect.startsWith('//')) || postRedirect.startsWith('profile')) {
                        window.location.replace(postRedirect);
                        return;
                    }
                }
            } catch (e) {}
            showStatusAlert(`Welcome back, ${currentUser.global_name || currentUser.username}!`, 'success');
        } catch (err) {
            console.error('[Signups Auth]', err);
            showStatusAlert(`Login Error: ${err.message}`, 'error');
        }
    }

    async function verifyExistingSession() {
        try {
            const res = await fetch(`${getApiUrl()}/api/public/auth/me`, {
                credentials: 'include'
            });
            if (res.ok) {
                const data = await res.json();
                if (data.authenticated) {
                    currentUser = data.user;
                    pendingVerification = data.pending_verification || null;
                }
            } else {
                localStorage.removeItem('alnr_session_token');
            }
        } catch (e) {
            console.warn('[Signups Auth] Could not verify existing session:', e);
        }
    }

    // ── Rendering Auth State ─────────────────────────────────────────────────────

    function syncProfileHero() {
        if (typeof window.alnrDreamscapeUpdateProfileHero !== 'function') return;
        const summary = cachedMyStats && cachedMyStats.summary;
        const hasRuns = Boolean(cachedMyStats && cachedMyStats.matched && summary && Number(summary.total_runs || 0) > 0);
        const raidingSince = hasRuns && summary.first_run ? formatStatsMonthYear(summary.first_run) : '';
        window.alnrDreamscapeUpdateProfileHero(currentUser, { raidingSince });
    }

    function renderAuthBanner() {
        // Sync auth state into the site-wide header avatar popover & optional Refresh [Beta] hero
        syncProfileHero();
        if (window.alnrHeaderProfile && typeof window.alnrHeaderProfile.setState === 'function') {
            window.alnrHeaderProfile.setState({
                user: currentUser,
                activeSignupsCount: currentUser ? mySignupsList.length : null,
                onSignOut: signOut,
                onLogin: initiateDiscordLogin
            });
        }

        // Update Character Verification warning dot in Profile sidebar
        const verifyDot = document.getElementById('profile-tab-verify-dot');
        if (verifyDot) {
            const needsVerify = Boolean(currentUser && currentUser.is_in_guild && !currentUser.is_verified);
            verifyDot.style.display = needsVerify ? 'inline-flex' : 'none';
        }

        if (IS_PROFILE_PAGE) {
            const loginCard = document.getElementById('profile-login-card');
            const workspaceCard = document.getElementById('profile-workspace-card');
            if (currentUser) {
                if (loginCard) loginCard.style.display = 'none';
                if (workspaceCard) workspaceCard.style.display = '';
            } else {
                if (loginCard) loginCard.style.display = 'block';
                if (workspaceCard) workspaceCard.style.display = 'none';
            }
        }

        updatePrefsCogBadge();
        updateSignupAuthVisibility();
    }

    function buildFallbackGcalUrl(ev) {
        return typeof _u.buildFallbackGcalUrl === 'function' ? _u.buildFallbackGcalUrl(ev) : '';
    }

    function formatAssignedJobDisplay(signup, detailed = false) {
        if (!signup) return '';
        const isHidden = Boolean(signup.assigned_job_hidden) || String(signup.assigned_job || '').trim() === '???';
        if (isHidden) {
            return detailed ? '??? (Revealed at start)' : '???';
        }
        return signup.assigned_job || '';
    }

    function formatAssignmentCallout(signup) {
        if (!signup) return '';
        if (signup.roster_status === 'selected') {
            const parts = [
                signup.assigned_party_label || (signup.assigned_party ? `Party ${signup.assigned_party}` : ''),
                signup.assigned_role || '',
                formatAssignedJobDisplay(signup, false)
            ].filter(Boolean);
            return parts.length ? `Your Spot: ${parts.join(' • ')}` : 'Selected for Main Roster';
        }
        if (signup.roster_status === 'standby') return 'Your Status: Backup';
        return '';
    }

    function syncUserFieldsToForm(overwriteCharName = false) {
        const nameInput = document.getElementById('input-char-name');
        const discordInput = document.getElementById('input-discord-name');
        if (currentUser) {
            if (nameInput && currentUser.character_name && (overwriteCharName || !nameInput.value.trim())) {
                nameInput.value = currentUser.character_name;
            }
            if (discordInput) {
                discordInput.value = currentUser.username || '';
                discordInput.disabled = true;
            }
        } else if (discordInput) {
            discordInput.disabled = false;
        }
    }

    function updateSignupAuthVisibility() {
        const fieldsSection = document.getElementById('signup-fields-section');
        const connectPrompt = document.getElementById('signup-connect-prompt');
        const alreadyRegisteredBox = document.getElementById('signup-already-registered-box');
        const selectedRunBannerWrap = document.getElementById('selected-run-banner-wrap');
        const fullWarningBanner = document.getElementById('selected-run-full-warning');
        const fullWarningCounts = document.getElementById('selected-run-full-counts');
        const promptIcon = connectPrompt ? connectPrompt.querySelector('.signup-connect-icon') : null;
        const promptTitle = document.getElementById('signup-connect-title');
        const promptDesc = document.getElementById('signup-connect-desc');
        const promptAction = document.getElementById('signup-connect-action');

        let isAlreadySignedUp = false;

        if (currentUser && currentUser.is_in_guild) {
            if (connectPrompt) connectPrompt.style.display = 'none';

            // Check if user is already signed up for the selected run block
            const existingSignup = selectedEvent ? mySignupsList.find(s => matchSignupToEvent(s, selectedEvent)) : null;

            if (existingSignup) {
                isAlreadySignedUp = true;
                if (fieldsSection) fieldsSection.style.display = 'none';
                if (alreadyRegisteredBox) {
                    alreadyRegisteredBox.style.display = 'flex';
                    const justSubEl = document.getElementById('already-registered-just-submitted');
                    if (justSubEl) {
                        const showJustSub = Boolean(selectedEvent && justSubmittedEventId && String(selectedEvent.id) === String(justSubmittedEventId));
                        justSubEl.style.display = showJustSub ? 'inline-flex' : 'none';
                    }
                    const titleEl = document.getElementById('already-registered-title');
                    const pillEl = document.getElementById('already-registered-run-pill');
                    const rosterRowEl = document.getElementById('already-registered-roster-row');
                    const descEl = document.getElementById('already-registered-desc');
                    if (titleEl) {
                        if (existingSignup.character_name) {
                            titleEl.innerHTML = `You're signed up as <span>${escapeHtml(existingSignup.character_name)}</span>`;
                        } else {
                            titleEl.textContent = `You're signed up for this run`;
                        }
                    }
                    if (pillEl) {
                        if (selectedEvent) {
                            const rm = typeof _u.getRaidMeta === 'function' ? _u.getRaidMeta(selectedEvent.content_type) : { badgeClass: 'ftb', label: selectedEvent.content_type || 'FT:B' };
                            const cleanName = cleanRunTitle(selectedEvent.name || '');
                            const timeLabel = formatRunDateTime(selectedEvent);
                            pillEl.innerHTML = `
                                <span class="already-registered-raid-tag is-${escapeHtml(rm.badgeClass)}">${escapeHtml(rm.label)}</span>
                                <span class="already-registered-run-name">${escapeHtml(cleanName)}</span>
                                <span class="already-registered-sep" aria-hidden="true">&bull;</span>
                                <span class="already-registered-run-time">${escapeHtml(timeLabel)}</span>
                            `;
                            pillEl.style.display = 'inline-flex';
                        } else {
                            pillEl.style.display = 'none';
                        }
                    }
                    if (rosterRowEl) {
                        if (!existingSignup.is_cancelled) {
                            const rStatus = existingSignup.roster_status || 'pending';
                            let chipHtml = '';
                            if (rStatus === 'selected') {
                                const assignParts = [
                                    existingSignup.assigned_party_label || (existingSignup.assigned_party ? `Party ${existingSignup.assigned_party}` : ''),
                                    existingSignup.assigned_role || '',
                                    formatAssignedJobDisplay(existingSignup, false)
                                ].filter(Boolean);
                                chipHtml = `<span class="already-registered-status-chip is-selected"><span class="material-symbols-outlined" aria-hidden="true" style="font-size:1rem;">verified</span> Selected: ${escapeHtml(assignParts.join(' • ') || 'Main Roster')}</span>`;
                            } else if (rStatus === 'standby') {
                                chipHtml = `<span class="already-registered-status-chip is-standby"><span class="material-symbols-outlined" aria-hidden="true" style="font-size:1rem;">hourglass_top</span> Backup</span>`;
                            } else {
                                chipHtml = `<span class="already-registered-status-chip is-pending"><span class="material-symbols-outlined" aria-hidden="true" style="font-size:1rem;">schedule_send</span> Roster Pending</span>`;
                            }
                            rosterRowEl.innerHTML = chipHtml;
                            rosterRowEl.style.display = 'flex';
                        } else {
                            rosterRowEl.style.display = 'none';
                        }
                    }
                    if (descEl) {
                        descEl.innerHTML = `Need to update roles or withdraw? Open a ticket in our <a href="https://discord.gg/alnr" target="_blank" rel="noopener">Discord</a>.`;
                    }

                    // Wire Universal Calendar menu (Google Calendar + .ics)
                    const calWrap = document.getElementById('already-registered-cal-wrap');
                    const calGcalLink = document.getElementById('already-registered-cal-gcal');
                    const calIcsBtn = document.getElementById('already-registered-cal-ics');
                    const calDropdown = document.getElementById('already-registered-cal-menu');
                    const calTrigger = document.getElementById('btn-already-registered-calendar');
                    const calUrl = safeHttpUrl(existingSignup.gcal_url || (selectedEvent && selectedEvent.gcal_url) || buildFallbackGcalUrl(selectedEvent));
                    if (calWrap) {
                        if (calUrl && !existingSignup.is_cancelled) {
                            calWrap.style.display = 'inline-flex';
                            if (calGcalLink) calGcalLink.href = calUrl;
                            if (calIcsBtn) {
                                calIcsBtn.onclick = () => {
                                    if (calDropdown) calDropdown.hidden = true;
                                    if (calTrigger) calTrigger.setAttribute('aria-expanded', 'false');
                                    if (typeof _u.downloadEventIcs === 'function') {
                                        _u.downloadEventIcs(Object.assign({}, selectedEvent || {}, existingSignup, { gcal_url: calUrl }));
                                    }
                                };
                            }
                        } else {
                            calWrap.style.display = 'none';
                        }
                    }

                    // Wire View Application modal button
                    const viewAppBtn = document.getElementById('btn-already-registered-app');
                    if (viewAppBtn) {
                        viewAppBtn.style.display = 'inline-flex';
                        viewAppBtn.onclick = () => openApplicationModal(existingSignup);
                    }

                    // Wire View Roster in-page lightbox button
                    const rosterBtn = document.getElementById('btn-already-registered-roster');
                    const safeRosterUrl = safeHttpUrl(existingSignup.roster_image_url);
                    if (rosterBtn) {
                        if (safeRosterUrl && !existingSignup.is_cancelled) {
                            rosterBtn.style.display = 'inline-flex';
                            rosterBtn.onclick = () => {
                                if (typeof _u.openRosterLightbox === 'function') {
                                    _u.openRosterLightbox({
                                        url: safeRosterUrl,
                                        title: cleanRunTitle((selectedEvent && selectedEvent.name) || existingSignup.run_name || 'Run Roster'),
                                        assignmentLabel: formatAssignmentCallout(existingSignup),
                                        trigger: rosterBtn
                                    });
                                } else {
                                    window.open(safeRosterUrl, '_blank', 'noopener,noreferrer');
                                }
                            };
                        } else {
                            rosterBtn.style.display = 'none';
                        }
                    }
                }
            } else {
                if (alreadyRegisteredBox) alreadyRegisteredBox.style.display = 'none';
                if (fieldsSection) fieldsSection.style.display = 'block';
                syncUserFieldsToForm(false);
            }

        } else if (currentUser && !currentUser.is_in_guild) {
            if (fieldsSection) fieldsSection.style.display = 'none';
            if (alreadyRegisteredBox) alreadyRegisteredBox.style.display = 'none';
            if (connectPrompt) {
                connectPrompt.style.display = 'flex';
                if (promptIcon) {
                    promptIcon.style.display = 'none';
                }
                if (promptTitle) promptTitle.textContent = 'Join us on Discord to Sign Up';
                if (promptDesc) {
                    promptDesc.innerHTML = `You are signed in as <strong>@${escapeHtml(currentUser.username)}</strong>, but you must be a member of the A Late Night Reborn Discord server so raid leads can contact you for rosters.`;
                }
                if (promptAction) {
                    promptAction.innerHTML = `
                        <div style="display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; align-items: center;">
                            <a href="https://discord.gg/alnr" target="_blank" rel="noopener" class="auth-btn-discord">
                                <span>Join server</span>
                                <span class="material-symbols-outlined" style="font-size: 1.1rem;">open_in_new</span>
                            </a>
                            <button type="button" class="btn-signout" id="btn-recheck-guild">Re-check Status</button>
                        </div>
                    `;
                    const recheckBtn = document.getElementById('btn-recheck-guild');
                    if (recheckBtn) {
                        recheckBtn.onclick = async () => {
                            recheckBtn.disabled = true;
                            recheckBtn.textContent = 'Checking...';
                            await verifyExistingSession();
                            renderAuthBanner();
                            if (currentUser && currentUser.is_in_guild) {
                                renderFormInputs();
                            }
                        };
                    }
                }
            }
        } else {
            if (fieldsSection) fieldsSection.style.display = 'none';
            if (alreadyRegisteredBox) alreadyRegisteredBox.style.display = 'none';
            if (connectPrompt) {
                connectPrompt.style.display = 'flex';
                if (promptIcon) {
                    promptIcon.style.display = '';
                    promptIcon.style.background = '#5865F2';
                    promptIcon.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>`;
                }
                if (promptTitle) promptTitle.textContent = 'Connect Discord to Sign Up';
                if (promptDesc) promptDesc.textContent = 'Please connect your Discord account to continue with your signup.';
                if (promptAction) {
                    promptAction.innerHTML = `
                        <button type="button" class="auth-btn-discord" id="btn-discord-login-inline">
                            <span>Connect Discord</span>
                            <span class="material-symbols-outlined" style="font-size: 1.2rem;">login</span>
                        </button>
                    `;
                    const inlineBtn = document.getElementById('btn-discord-login-inline');
                    if (inlineBtn) inlineBtn.onclick = initiateDiscordLogin;
                }
            }
        }

        if (selectedRunBannerWrap) {
            selectedRunBannerWrap.style.display = isAlreadySignedUp ? 'none' : 'flex';
        }

        if (fullWarningBanner) {
            if (selectedEvent && selectedEvent.is_roster_full && !isAlreadySignedUp) {
                const maxSlots = selectedEvent.max_slots || (selectedEvent.content_type === 'Chaotic' ? 24 : 48);
                const rosterCount = selectedEvent.roster_count || maxSlots;
                if (fullWarningCounts) {
                    fullWarningCounts.textContent = `${rosterCount}/${maxSlots}`;
                }
                fullWarningBanner.style.display = 'flex';
            } else {
                fullWarningBanner.style.display = 'none';
            }
        }
    }

    // ── Fetching & Rendering Events ──────────────────────────────────────────────

    function normalizeEvent(ev) {
        // 1. Detect Content Type
        let ct = ev.content_type;
        const text = ((ev.tab_name || '') + ' ' + (ev.name || '')).toUpperCase();

        if (text.includes('CHAOTIC') || text.includes('[C]')) {
            ct = 'Chaotic';
        } else if (text.includes('[DRS]') || text.includes('DRS') || text.includes('DELUBRUM')) {
            ct = 'DRS';
        } else if (text.includes('[FT:M]') || text.includes('FT:M') || text.includes('MAGIC')) {
            ct = 'FT:M';
        } else if (text.includes('[FT:B]') || text.includes('FT:B') || text.includes('BLOOD')) {
            ct = 'FT:B';
        } else if (text.includes('[BA]') || text.includes('BALDESION')) {
            ct = 'BA';
        } else if (!ct) {
            ct = 'Chaotic';
        }
        ev.content_type = ct;

        // 2. Category key for filter pills
        let catKey = 'chaotic';
        if (ct === 'FT:B') catKey = 'ftb';
        else if (ct === 'FT:M') catKey = 'ftm';
        else if (ct === 'BA') catKey = 'ba';
        else if (ct === 'DRS') catKey = 'drs';
        ev.category_key = catKey;

        // 3. Detect Day
        if (!ev.day) {
            if (ev.tab_name) {
                const parts = ev.tab_name.replace(/[\[\]]/g, '').trim().split(/\s+/);
                const possibleDay = parts[parts.length - 1];
                const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                if (days.includes(possibleDay)) {
                    ev.day = possibleDay;
                }
            }
            if (!ev.day && ev.start_time) {
                const d = new Date(ev.start_time * 1000);
                ev.day = d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
            }
        }

        return ev;
    }

    function cleanRunTitle(name) {
        if (!name) return 'Run';
        return name
            .replace(/^\[.*?\]\s*[-:]?\s*/, '')
            .replace(/^(Forked Tower:\s*(Blood|Magic)|Cloud of Darkness\s*\(Chaotic\)|Baldesion Arsenal|Delubrum Reginae\s*(?:\(Savage\))?)\s*[-:]?\s*/i, '')
            .trim() || name;
    }

    function formatRunDateTime(ev) {
        if (!ev) return '';
        if (!ev.start_time) return ev.start_time_formatted || '';

        // Normalize :58/:59 -> :00 next hour and :28/:29 -> :30 so 21:59 UTC displays cleanly as 22:00 UTC (22ST)
        let d = new Date(ev.start_time * 1000);
        d.setUTCSeconds(0, 0);
        const rawUtcMins = d.getUTCMinutes();
        if (rawUtcMins >= 58) {
            d = new Date(d.getTime() + (60 - rawUtcMins) * 60000);
        } else if (rawUtcMins >= 28 && rawUtcMins <= 29) {
            d = new Date(d.getTime() + (30 - rawUtcMins) * 60000);
        } else if (rawUtcMins <= 2) {
            d = new Date(d.getTime() - rawUtcMins * 60000);
        } else if (rawUtcMins >= 31 && rawUtcMins <= 32) {
            d = new Date(d.getTime() - (rawUtcMins - 30) * 60000);
        }

        // Local date parts
        const dayName = d.toLocaleDateString(undefined, { weekday: 'long' });
        const dayNum = d.getDate();
        const monthName = d.toLocaleDateString(undefined, { month: 'long' });

        // Local time: HH:mm
        const localHours = String(d.getHours()).padStart(2, '0');
        const localMins = String(d.getMinutes()).padStart(2, '0');
        const localTime = `${localHours}:${localMins}`;

        // Server time (UTC) rounded to nearest hour or half-hour: e.g. 22ST or 15:30ST
        let serverTime = ev.rounded_st || '';
        if (!serverTime) {
            const roundedHalfHrSec = Math.round((d.getTime() / 1000) / 1800) * 1800;
            const stDate = new Date(roundedHalfHrSec * 1000);
            const utcHours = stDate.getUTCHours();
            const utcMins = stDate.getUTCMinutes();
            serverTime = utcMins === 0 ? `${utcHours}ST` : `${utcHours}:${String(utcMins).padStart(2, '0')}ST`;
        }

        return `${dayName}, ${dayNum} ${monthName} @ ${localTime} (${serverTime})`;
    }

    async function loadEvents() {
        const container = document.getElementById('runs-selection-container');
        if (!container && !IS_PROFILE_PAGE) return;

        try {
            const res = await fetch(`${getApiUrl()}/api/public/events`);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            const raw = data.events || [];
            allEvents = raw.map(normalizeEvent);

            if (container) {
                renderEventsGrid();
                checkUrlPreselection();
            }
        } catch (e) {
            console.error('[Signups] Failed to fetch events:', e);
            const grid = document.getElementById('runs-grid');
            if (grid) {
                grid.setAttribute('aria-busy', 'false');
                grid.innerHTML = `
                    <div class="stats-empty-box" style="grid-column: 1 / -1;">
                        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.35rem;">Could not load upcoming runs</div>
                        <div style="margin-bottom: 0.85rem;">Check your connection and try again.</div>
                        <button type="button" class="btn-prefs-secondary" id="btn-retry-load-events">
                            <span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1rem;">refresh</span>
                            <span>Retry</span>
                        </button>
                    </div>
                `;
                const retryBtn = document.getElementById('btn-retry-load-events');
                if (retryBtn) retryBtn.onclick = () => loadEvents();
            }
        }
    }

    function renderEventsGrid() {
        const grid = document.getElementById('runs-grid');
        if (!grid) return;
        grid.setAttribute('aria-busy', 'false');

        const filtered = allEvents.filter(ev => {
            if (activeFilter === 'all') return true;
            return ev.category_key === activeFilter;
        });

        if (filtered.length === 0) {
            grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 2rem;">No upcoming runs found for this category.</div>`;
            return;
        }

        grid.innerHTML = filtered.map(ev => {
            const isSelected = selectedEvent && selectedEvent.id === ev.id;
            const rm = typeof _u.getRaidMeta === 'function' ? _u.getRaidMeta(ev.content_type) : { badgeClass: 'ftb', label: ev.content_type || 'FT:B' };
            const typeBadgeClass = rm.badgeClass;
            const badgeLabel = rm.label;

            const isDisabled = Boolean(ev.is_closed || ev.is_cancelled);
            const maxSlots = Number(ev.max_slots || (ev.content_type === 'Chaotic' ? 24 : 48));
            const signupCount = Number(ev.signup_count || 0);
            const rosterCount = Number(ev.roster_count || maxSlots);
            const fullTooltip = `Main roster is full (${rosterCount}/${maxSlots}) - signups are still open for backups`;

            const cardTitleAttr = ev.is_cancelled
                ? 'This run has been cancelled'
                : (ev.is_closed ? 'Signups for this run are closed' : '');

            const matchedMySignup = currentUser ? mySignupsList.find(s => matchSignupToEvent(s, ev)) : null;

            let userPillHtml = '';
            if (matchedMySignup && !ev.is_cancelled) {
                if (matchedMySignup.roster_status === 'selected') {
                    const pLbl = matchedMySignup.assigned_party_label || 'Selected';
                    userPillHtml = `<span class="run-user-status-pill is-selected"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 0.86rem;">verified</span> ${escapeHtml(pLbl)}</span>`;
                } else if (matchedMySignup.roster_status === 'standby') {
                    userPillHtml = `<span class="run-user-status-pill is-standby"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 0.86rem;">hourglass_top</span> Backup</span>`;
                } else {
                    userPillHtml = `<span class="run-user-status-pill is-pending"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 0.86rem;">check_circle</span> Signed Up</span>`;
                }
            }

            let rightBadgeHtml = '';
            if (ev.is_cancelled) {
                rightBadgeHtml = `<span class="ds-run-status is-cancelled"><span class="material-symbols-outlined" aria-hidden="true">cancel</span> Cancelled</span>`;
            } else if (ev.is_closed) {
                rightBadgeHtml = `<span class="ds-run-status is-closed"><span class="material-symbols-outlined" aria-hidden="true">lock</span> Closed (${signupCount})</span>`;
            } else if (ev.is_roster_full) {
                rightBadgeHtml = `<span class="ds-run-status is-full"><span class="material-symbols-outlined" aria-hidden="true">group</span> ${signupCount} / ${maxSlots}</span>`;
            } else {
                rightBadgeHtml = `<span class="ds-run-status is-open"><span class="material-symbols-outlined" aria-hidden="true">group</span> ${signupCount} / ${maxSlots}</span>`;
            }

            const inlineWarnHtml = (ev.is_roster_full && !isDisabled)
                ? `<span class="run-backups-icon" tabindex="0" role="note" data-tooltip="${escapeHtml(fullTooltip)}" aria-label="${escapeHtml(fullTooltip)}" onclick="event.stopPropagation()"><span class="material-symbols-outlined" aria-hidden="true">warning</span></span>`
                : '';

            return `
                <div class="run-select-card ds-run-card raid-${escapeHtml(typeBadgeClass)} ${isSelected ? 'selected' : ''} ${isDisabled ? 'is-closed' : ''} ${ev.is_cancelled ? 'is-cancelled' : ''}" data-run-id="${escapeHtml(ev.id)}" role="button" tabindex="${isDisabled ? '-1' : '0'}" aria-disabled="${isDisabled ? 'true' : 'false'}" aria-pressed="${isSelected ? 'true' : 'false'}" title="${escapeHtml(cardTitleAttr)}">
                    <div class="ds-run-top">
                        <div class="ds-run-title-group">
                            <span class="run-type-badge ${escapeHtml(typeBadgeClass)}">${escapeHtml(badgeLabel)}</span>
                            <span class="run-card-title">${escapeHtml(cleanRunTitle(ev.name))}</span>
                            ${inlineWarnHtml}
                        </div>
                        ${rightBadgeHtml}
                    </div>
                    <div class="ds-run-bottom">
                        <span class="run-card-time">
                            <span class="material-symbols-outlined" aria-hidden="true" style="font-size: 0.95rem;">schedule</span>
                            <span>${escapeHtml(formatRunDateTime(ev))}</span>
                        </span>
                        ${userPillHtml}
                    </div>
                </div>
            `;
        }).join('');

        // Attach click & keyboard handlers
        grid.querySelectorAll('.run-select-card').forEach(card => {
            function activateCard() {
                const runId = card.getAttribute('data-run-id');
                const target = allEvents.find(e => e.id === runId);
                if (!target) return;
                if (target.is_cancelled) {
                    showRunsSelectionAlert(`🚫 "${cleanRunTitle(target.name)}" has been cancelled.`, 'error');
                    return;
                }
                if (target.is_closed) {
                    showRunsSelectionAlert(`🔒 Signups for "${cleanRunTitle(target.name)}" have been closed by the hosts.`, 'error');
                    return;
                }
                hideRunsSelectionAlert();
                selectRun(target);
            }
            card.onclick = activateCard;
            card.onkeydown = (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activateCard();
                }
            };
        });
    }

    function selectRun(ev) {
        if (ev.is_cancelled) {
            showRunsSelectionAlert(`🚫 "${cleanRunTitle(ev.name)}" has been cancelled.`, 'error');
            return;
        }
        if (ev.is_closed) {
            showRunsSelectionAlert(`🔒 Signups for "${cleanRunTitle(ev.name)}" are closed.`, 'error');
            return;
        }
        hideRunsSelectionAlert();
        hideStatusAlert();
        selectedEvent = ev;
        renderEventsGrid();
        
        // Show Form Card & Hide Desktop Empty Placeholder
        const emptyPlaceholder = document.getElementById('signup-empty-placeholder');
        if (emptyPlaceholder) {
            emptyPlaceholder.style.display = 'none';
        }
        const formCard = document.getElementById('signup-form-card');
        if (formCard) {
            formCard.style.display = 'block';
            triggerPanelEnter(formCard);
            if (window.innerWidth < 1024) {
                formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }

        document.getElementById('selected-run-banner').textContent = `${ev.content_type} | ${cleanRunTitle(ev.name)} (${formatRunDateTime(ev)})`;
        renderFormInputs();
        updateSignupAuthVisibility();
    }

    function checkUrlPreselection() {
        const params = new URLSearchParams(window.location.search);
        let runId = params.get('event') || params.get('run') || params.get('run_key');
        try {
            if (!runId) {
                runId = sessionStorage.getItem('alnr_oauth_run');
            }
            sessionStorage.removeItem('alnr_oauth_run');
        } catch (e) {}

        if (runId && allEvents.length > 0) {
            const target = allEvents.find(e => e.id === runId || (e.run_key && e.run_key === runId));
            if (target) {
                if (target.is_cancelled) {
                    showRunsSelectionAlert(`🚫 "${cleanRunTitle(target.name)}" has been cancelled.`, 'error');
                } else if (target.is_closed) {
                    showRunsSelectionAlert(`🔒 Signups for "${cleanRunTitle(target.name)}" have been closed by the hosts.`, 'error');
                } else {
                    hideRunsSelectionAlert();
                    if (target.category_key && activeFilter !== target.category_key) {
                        activeFilter = target.category_key;
                        document.querySelectorAll('.filter-pill').forEach(p => {
                            p.classList.toggle('active', p.getAttribute('data-filter') === target.category_key);
                        });
                        renderEventsGrid();
                    }
                    selectRun(target);
                }
            }
        }
    }

    // ── Dynamic Form Rendering ───────────────────────────────────────────────────

    function setChipSelected(btn, state) {
        const changed = btn.classList.contains('selected') !== Boolean(state);
        btn.classList.toggle('selected', state);
        btn.setAttribute('aria-pressed', state ? 'true' : 'false');
        if (changed && shouldAnimateRefresh()) {
            btn.classList.remove('ds-chip-pop');
            void btn.offsetWidth;
            btn.classList.add('ds-chip-pop');
        }
    }

    function toggleChipSelected(btn) {
        const state = btn.classList.toggle('selected');
        btn.setAttribute('aria-pressed', state ? 'true' : 'false');
        if (shouldAnimateRefresh()) {
            btn.classList.remove('ds-chip-pop');
            void btn.offsetWidth;
            btn.classList.add('ds-chip-pop');
        }
        return state;
    }

    function renderFormInputs() {
        if (!selectedEvent) return;

        const contentType = selectedEvent.content_type;

        // Auto-fill Character Name and Discord Name
        syncUserFieldsToForm(true);

        // Reset Friend Group and Additional Notes
        const friendGroupInput = document.getElementById('input-friend-group');
        const notesInput = document.getElementById('input-notes');
        if (friendGroupInput) {
            friendGroupInput.value = '';
            validateFriendGroup();
        }
        if (notesInput) {
            notesInput.value = '';
            validateNotes();
        }

        // Render Preferred Role Chips
        renderPreferredRoles();

        // Render Playable Roles Chips
        renderPlayableRoles();

        // Render Content-Specific Prog Points
        renderProgPoints(contentType);

        // Render Content-Specific Party Preferences
        renderPartyPreferences(contentType);

        // Render Dynamic Role / Job Sections
        renderDynamicJobSections();

        // Update inline checkbox label & apply saved preferences if present
        const saveChkText = document.getElementById('chk-save-prefs-text');
        if (saveChkText) {
            saveChkText.textContent = `Save as my default preferences for ${contentType} on this device`;
        }
        applySavedPrefsToStep2Form(contentType);
    }

    function renderPreferredRoles() {
        const container = document.getElementById('preferred-role-chips');
        if (!container) return;

        container.innerHTML = ALL_ROLES.map(r => `
            <button type="button" class="chip-btn ${r.class}" data-role="${r.id}" aria-pressed="false">
                ${r.label}
            </button>
        `).join('');

        container.querySelectorAll('.chip-btn').forEach(btn => {
            btn.onclick = () => {
                container.querySelectorAll('.chip-btn').forEach(b => setChipSelected(b, false));
                setChipSelected(btn, true);

                const roleId = btn.getAttribute('data-role');
                const playableContainer = document.getElementById('playable-roles-chips');
                if (playableContainer && roleId) {
                    // Clear any playable role that was only active because of the previous preferred role
                    playableContainer.querySelectorAll('.chip-btn[data-auto-preferred="true"]').forEach(b => {
                        b.removeAttribute('data-auto-preferred');
                        setChipSelected(b, false);
                    });

                    const anyPlayableBtn = playableContainer.querySelector('.chip-btn[data-role="Any"]');
                    if (roleId !== 'Any' && !(anyPlayableBtn && anyPlayableBtn.classList.contains('selected'))) {
                        const matchBtn = playableContainer.querySelector(`.chip-btn[data-role="${roleId}"]`);
                        if (matchBtn && !matchBtn.classList.contains('selected')) {
                            setChipSelected(matchBtn, true);
                            matchBtn.setAttribute('data-auto-preferred', 'true');
                        }
                    }
                    syncChaoticRoleVisibility();
                }
            };
        });

        // Default select 'Any'
        const defaultBtn = container.querySelector('[data-role="Any"]');
        if (defaultBtn) setChipSelected(defaultBtn, true);
    }

    function renderPlayableRoles() {
        const container = document.getElementById('playable-roles-chips');
        if (!container) return;

        container.innerHTML = ALL_ROLES.map(r => `
            <button type="button" class="chip-btn ${r.class}" data-role="${r.id}" aria-pressed="false">
                ${r.label}
            </button>
        `).join('');

        container.querySelectorAll('.chip-btn').forEach(btn => {
            btn.onclick = () => {
                btn.removeAttribute('data-auto-preferred');
                if (typeof _u.syncAnyRoleChips === 'function') {
                    _u.syncAnyRoleChips(container, btn);
                } else {
                    toggleChipSelected(btn);
                }
                syncChaoticRoleVisibility();
            };
        });
    }

    function getSelectedPlayableRoles() {
        const container = document.getElementById('playable-roles-chips');
        if (!container) return [];
        return Array.from(container.querySelectorAll('.chip-btn.selected'))
            .map(b => b.getAttribute('data-role'));
    }

    function renderProgPoints(contentType) {
        const select = document.getElementById('input-prog-point');
        if (!select) return;

        const options = PROG_OPTIONS[contentType] || PROG_OPTIONS['Chaotic'];
        select.innerHTML = `<option value="" disabled selected>Select your progression point...</option>` +
            options.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('');
        select.value = '';
    }

    function renderPartyPreferences(contentType) {
        const container = document.getElementById('party-pref-chips');
        if (!container) return;

        const options = getPartyOptionsForContent(contentType);

        container.innerHTML = options.map(o => `
            <button type="button" class="chip-btn ${o.value === 'Any' ? 'selected' : ''}" data-party="${escapeHtml(o.value)}" aria-pressed="${o.value === 'Any' ? 'true' : 'false'}">
                ${escapeHtml(o.label)}
            </button>
        `).join('');

        container.querySelectorAll('.chip-btn').forEach(btn => {
            btn.onclick = () => {
                const partyVal = btn.getAttribute('data-party');
                const anyBtn = container.querySelector('[data-party="Any"]');
                const specificBtns = Array.from(container.querySelectorAll('.chip-btn:not([data-party="Any"])'));

                if (partyVal === 'Any') {
                    // Selecting Any Party deselects all specific party chips
                    if (anyBtn) setChipSelected(anyBtn, true);
                    specificBtns.forEach(b => setChipSelected(b, false));
                } else {
                    toggleChipSelected(btn);
                    const anySpecificSelected = specificBtns.some(b => b.classList.contains('selected'));
                    if (anySpecificSelected) {
                        if (anyBtn) setChipSelected(anyBtn, false);
                    } else {
                        // If all specific chips were deselected, fall back to Any Party
                        if (anyBtn) setChipSelected(anyBtn, true);
                    }
                }
            };
        });
    }

    function getSelectedPartyPreferences() {
        const container = document.getElementById('party-pref-chips');
        if (!container) return 'Any';

        const anyBtn = container.querySelector('[data-party="Any"]');
        if (anyBtn && anyBtn.classList.contains('selected')) {
            return 'Any';
        }

        const selected = Array.from(container.querySelectorAll('.chip-btn.selected:not([data-party="Any"])'))
            .map(b => b.getAttribute('data-party'));

        return selected.length > 0 ? selected.join(', ') : 'Any';
    }

    // ── Dynamic Jobs Sections (Chaotic / FT / BA) ────────────────────────────────

    function renderDynamicJobSections() {
        if (!selectedEvent) return;
        const contentType = selectedEvent.content_type;
        const container = document.getElementById('dynamic-jobs-container');
        if (!container) return;

        const playableHint = document.getElementById('playable-roles-hint');
        if (playableHint) {
            playableHint.style.display = (contentType === 'Chaotic') ? 'block' : 'none';
        }

        container.innerHTML = '';

        if (contentType === 'Chaotic') {
            let html = '';
            html += createJobChipsGroup('tanks', 'Tanks You Can Play', JOBS_BY_ROLE['Tank'], 'role-tank');
            html += createJobChipsGroup('healers', 'Healers You Can Play', JOBS_BY_ROLE['Healer'], 'role-healer');
            html += createJobChipsGroup('melee_dps', 'Melee DPS You Can Play', JOBS_BY_ROLE['Melee DPS'], 'role-dps');
            html += createJobChipsGroup('magical_dps', 'Magical DPS You Can Play', JOBS_BY_ROLE['Magical DPS'], 'role-dps');
            html += createJobChipsGroup('phys_ranged_dps', 'Physical Ranged You Can Play', JOBS_BY_ROLE['Physical Ranged DPS'], 'role-dps');

            container.innerHTML = html;
            attachJobChipHandlers();
            syncChaoticRoleVisibility();

        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            container.innerHTML = `
                <div class="phantom-jobs-dual-grid">
                    <div class="dynamic-jobs-box" data-pref-field="phantom_jobs_exp">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">auto_fix_high</span> Phantom Jobs Experience
                        </div>
                        <div class="form-hint" style="margin-bottom: 0.75rem;">Select the phantom jobs you have previously played in Forked Tower and feel experienced on.</div>
                        <div class="quick-toggle-actions">
                            <button type="button" class="btn-mini-toggle" data-toggle-target="chips-phantom-exp" data-toggle-state="true">Select All</button>
                            <button type="button" class="btn-mini-toggle" data-toggle-target="chips-phantom-exp" data-toggle-state="false">Clear</button>
                        </div>
                        <div class="chips-group" id="chips-phantom-exp">
                            ${PHANTOM_JOBS.map(j => `<button type="button" class="chip-btn" data-job="${escapeHtml(j)}" aria-pressed="false">${escapeHtml(j)}</button>`).join('')}
                        </div>
                    </div>

                    <div class="dynamic-jobs-box" data-pref-field="phantom_jobs_lvl">
                        <div class="jobs-role-title" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            <span class="material-symbols-outlined" aria-hidden="true">military_tech</span>
                            <span>Phantom Jobs Fully Leveled</span>
                            <span class="form-counter-pill" id="counter-phantom-lvl">0 / 6 min</span>
                        </div>
                        <div class="form-hint" style="margin-bottom: 0.75rem;">You are required to have at least 6 phantom jobs leveled.</div>
                        <div class="quick-toggle-actions">
                            <button type="button" class="btn-mini-toggle" data-toggle-target="chips-phantom-lvl" data-toggle-state="true">Select All</button>
                            <button type="button" class="btn-mini-toggle" data-toggle-target="chips-phantom-lvl" data-toggle-state="false">Clear</button>
                        </div>
                        <div class="chips-group" id="chips-phantom-lvl">
                            ${PHANTOM_JOBS.map(j => `<button type="button" class="chip-btn" data-job="${escapeHtml(j)}" aria-pressed="false">${escapeHtml(j)}</button>`).join('')}
                        </div>
                    </div>
                </div>
            `;
            attachPhantomChipHandlers();
            updatePhantomLvlCounter();

        } else if (contentType === 'BA') {
            container.innerHTML = `
                <div class="dynamic-jobs-box">
                    <div class="form-group" data-pref-field="logos_actions_exp" style="margin-bottom: 1.25rem;">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">magic_button</span> Logos Actions Experience
                        </div>
                        <div class="chips-group" id="chips-logos-exp">
                            ${BA_LOGOS_ACTIONS.map(a => `<button type="button" class="chip-btn" data-action="${escapeHtml(a)}" aria-pressed="false">${escapeHtml(a)}</button>`).join('')}
                        </div>
                    </div>
                    
                    <div class="form-group" data-pref-field="logos_try_new" style="margin-bottom: 0;">
                        <label class="form-label" for="input-logos-try">Would you like to try any new special Logos Actions?</label>
                        <select id="input-logos-try" class="input-select" style="max-width: 200px;">
                            <option value="No">No</option>
                            <option value="Yes">Yes</option>
                        </select>
                    </div>
                </div>
            `;
            document.querySelectorAll('#chips-logos-exp .chip-btn').forEach(b => {
                b.onclick = () => toggleChipSelected(b);
            });

        } else if (contentType === 'DRS') {
            container.innerHTML = `
                <div class="dynamic-jobs-box">
                    <div class="form-group" data-pref-field="lost_actions_exp" style="margin-bottom: 1.25rem;">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">magic_button</span> Lost Actions Experience
                        </div>
                        <div class="chips-group" id="chips-lost-exp">
                            ${DRS_LOST_ACTIONS.map(a => `<button type="button" class="chip-btn" data-action="${escapeHtml(a)}" aria-pressed="false">${escapeHtml(a)}</button>`).join('')}
                        </div>
                    </div>

                    <div class="form-grid-2" style="margin-bottom: 0;">
                        <div class="form-group" data-pref-field="lost_try_new" style="margin-bottom: 0;">
                            <label class="form-label" for="input-lost-try">Would you like to try any new special Lost Actions?</label>
                            <select id="input-lost-try" class="input-select">
                                <option value="No">No</option>
                                <option value="Yes">Yes</option>
                            </select>
                        </div>

                        <div class="form-group" data-pref-field="duel" style="margin-bottom: 0;">
                            <label class="form-label" for="input-drs-duel">Would you like to do the Duel?</label>
                            <select id="input-drs-duel" class="input-select">
                                ${DRS_DUEL_OPTIONS.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
                            </select>
                            <div class="form-hint">Optional 1v1 encounter. Winning grants a strong 2-hour buff, but dying locks you out of the rest of the run.</div>
                        </div>
                    </div>
                </div>
            `;
            document.querySelectorAll('#chips-lost-exp .chip-btn').forEach(b => {
                b.onclick = () => toggleChipSelected(b);
            });
        }
    }

    function syncChaoticRoleVisibility() {
        if (!selectedEvent || selectedEvent.content_type !== 'Chaotic') return;
        const selectedRoles = getSelectedPlayableRoles();
        const hasAny = selectedRoles.includes('Any');
        const hasRegen = hasAny || selectedRoles.includes('Regen Healer');
        const hasShield = hasAny || selectedRoles.includes('Shield Healer');

        const groups = [
            { id: 'tanks', active: hasAny || selectedRoles.includes('Tank') },
            { id: 'healers', active: hasRegen || hasShield },
            { id: 'melee_dps', active: hasAny || selectedRoles.includes('Melee DPS') },
            { id: 'magical_dps', active: hasAny || selectedRoles.includes('Magical DPS') },
            { id: 'phys_ranged_dps', active: hasAny || selectedRoles.includes('Physical Ranged DPS') }
        ];

        groups.forEach(g => {
            const el = document.querySelector(`.dynamic-jobs-box[data-role-group="${g.id}"]`);
            if (el) {
                el.style.display = g.active ? 'block' : 'none';
            }
        });

        const healersGroup = document.querySelector('#dynamic-jobs-container .chips-group[data-group="healers"]');
        if (healersGroup) {
            healersGroup.querySelectorAll('.chip-btn').forEach(btn => {
                const job = btn.getAttribute('data-job');
                const isAllowed = (REGEN_HEALER_JOBS.includes(job) && hasRegen) ||
                                  (SHIELD_HEALER_JOBS.includes(job) && hasShield);
                btn.style.display = isAllowed ? '' : 'none';
                if (!isAllowed && btn.classList.contains('selected')) {
                    setChipSelected(btn, false);
                }
            });
        }
    }

    function createJobChipsGroup(groupId, title, jobs, roleClass) {
        return `
            <div class="dynamic-jobs-box" data-role-group="${groupId}" data-pref-field="${groupId}">
                <div class="jobs-role-title">${escapeHtml(title)}</div>
                <div class="quick-toggle-actions">
                    <button type="button" class="btn-mini-toggle" data-toggle-group="${groupId}" data-toggle-state="true">Select All</button>
                    <button type="button" class="btn-mini-toggle" data-toggle-group="${groupId}" data-toggle-state="false">Clear</button>
                </div>
                <div class="chips-group" data-group="${groupId}">
                    ${jobs.map(j => `<button type="button" class="chip-btn ${roleClass}" data-job="${escapeHtml(j)}" aria-pressed="false">${escapeHtml(j)}</button>`).join('')}
                </div>
            </div>
        `;
    }

    function attachJobChipHandlers() {
        document.querySelectorAll('.dynamic-jobs-box .chips-group .chip-btn').forEach(btn => {
            btn.onclick = () => toggleChipSelected(btn);
        });
        document.querySelectorAll('.dynamic-jobs-box .btn-mini-toggle[data-toggle-group]').forEach(btn => {
            btn.onclick = () => {
                const groupId = btn.getAttribute('data-toggle-group');
                const state = btn.getAttribute('data-toggle-state') === 'true';
                document.querySelectorAll(`.chips-group[data-group="${groupId}"] .chip-btn`).forEach(b => {
                    if (state && b.style.display === 'none') {
                        setChipSelected(b, false);
                        return;
                    }
                    setChipSelected(b, state);
                });
            };
        });
    }

    function openPhantomExpWarningModal(context = 'form') {
        phantomWarningContext = context;
        const backdrop = document.getElementById('phantom-exp-warning-backdrop');
        if (!backdrop) return;
        lastModalTrigger = document.activeElement;
        backdrop.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        const cancelBtn = document.getElementById('phantom-warning-cancel-btn') || document.getElementById('phantom-warning-close-btn');
        if (cancelBtn) cancelBtn.focus();
    }

    function closePhantomExpWarningModal() {
        const backdrop = document.getElementById('phantom-exp-warning-backdrop');
        if (!backdrop || backdrop.style.display === 'none') return;
        backdrop.style.display = 'none';
        const appModal = document.getElementById('application-modal-backdrop');
        if (!appModal || appModal.style.display === 'none') {
            document.body.style.overflow = '';
        }
        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
            lastModalTrigger.focus();
        }
        lastModalTrigger = null;
    }

    function confirmPhantomExpSelectAll() {
        const selector = phantomWarningContext === 'modal'
            ? '#prefs-chips-phantom-exp .chip-btn'
            : '#chips-phantom-exp .chip-btn';
        document.querySelectorAll(selector).forEach(b => {
            setChipSelected(b, true);
        });
        closePhantomExpWarningModal();
    }

    function updatePhantomLvlCounter() {
        const pill = document.getElementById('counter-phantom-lvl');
        const group = document.getElementById('chips-phantom-lvl');
        if (!pill || !group) return;
        const count = group.querySelectorAll('.chip-btn.selected').length;
        pill.textContent = `${count} / 6 min`;
        pill.classList.toggle('is-met', count >= 6);
        pill.classList.toggle('is-warn', count > 0 && count < 6);
    }

    function focusValidationSection(el, message) {
        showStatusAlert(message, 'error');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.remove('form-section-highlight');
            void el.offsetWidth;
            el.classList.add('form-section-highlight');
            if (typeof el.focus === 'function' && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) {
                el.focus();
            }
        }
    }

    function attachPhantomChipHandlers() {
        document.querySelectorAll('#chips-phantom-exp .chip-btn, #chips-phantom-lvl .chip-btn').forEach(btn => {
            btn.onclick = () => {
                toggleChipSelected(btn);
                updatePhantomLvlCounter();
            };
        });
        document.querySelectorAll('.dynamic-jobs-box .btn-mini-toggle[data-toggle-target]').forEach(btn => {
            btn.onclick = () => {
                const targetId = btn.getAttribute('data-toggle-target');
                const state = btn.getAttribute('data-toggle-state') === 'true';
                if (targetId === 'chips-phantom-exp' && state) {
                    openPhantomExpWarningModal();
                    return;
                }
                document.querySelectorAll(`#${targetId} .chip-btn`).forEach(b => {
                    setChipSelected(b, state);
                });
                updatePhantomLvlCounter();
            };
        });
    }

    // ── Form Submission ──────────────────────────────────────────────────────────

    async function submitSignup() {
        const submitBtn = document.getElementById('btn-submit-form');

        if (!selectedEvent) {
            showStatusAlert('Please select an upcoming run first.', 'error');
            return;
        }

        if (selectedEvent.is_cancelled) {
            showStatusAlert(`Cannot submit: "${selectedEvent.name}" has been cancelled.`, 'error');
            return;
        }

        if (selectedEvent.is_closed) {
            showStatusAlert(`Cannot submit: signups for "${selectedEvent.name}" have been closed by the hosts.`, 'error');
            return;
        }

        if (!currentUser) {
            showStatusAlert('Please connect your Discord account before submitting your signup.', 'error');
            return;
        }

        if (!currentUser.is_in_guild) {
            showStatusAlert('You must join the A Late Night Reborn Discord server (https://discord.gg/alnr) before submitting a signup.', 'error');
            return;
        }

        const charName = document.getElementById('input-char-name').value.trim();
        const discordName = document.getElementById('input-discord-name').value.trim();

        if (!charName) {
            focusValidationSection(document.getElementById('input-char-name'), 'Please enter your full in-game character name.');
            return;
        }

        if (!discordName) {
            focusValidationSection(document.getElementById('input-discord-name'), 'Please enter your Discord username.');
            return;
        }

        const preferredRoleBtn = document.querySelector('#preferred-role-chips .chip-btn.selected');
        if (!preferredRoleBtn) {
            focusValidationSection(document.getElementById('preferred-role-chips'), 'Please select your preferred role.');
            return;
        }
        const preferredRole = preferredRoleBtn.getAttribute('data-role');

        const playableRoles = getSelectedPlayableRoles();
        if (playableRoles.length === 0) {
            focusValidationSection(document.getElementById('playable-roles-chips'), 'Please select at least one playable role.');
            return;
        }

        const partyPref = getSelectedPartyPreferences();
        if (!partyPref) {
            focusValidationSection(document.getElementById('party-pref-chips'), 'Please select your party preference.');
            return;
        }

        const progSelect = document.getElementById('input-prog-point');
        const progPoint = progSelect ? progSelect.value : '';
        if (!progPoint) {
            focusValidationSection(progSelect, 'Please select your furthest progression point.');
            return;
        }

        const friendGroupInput = document.getElementById('input-friend-group');
        const notesInput = document.getElementById('input-notes');
        const friendGroupVal = friendGroupInput ? friendGroupInput.value.trim() : '';
        const notesVal = notesInput ? notesInput.value.trim() : '';

        if (!validateFriendGroup() || friendGroupVal.length > 30) {
            showStatusAlert('Friend group name cannot exceed 30 characters.', 'error');
            validateFriendGroup();
            if (friendGroupInput) friendGroupInput.focus();
            return;
        }

        if (!validateNotes() || notesVal.length > 200) {
            showStatusAlert('Additional notes cannot exceed 200 characters.', 'error');
            validateNotes();
            if (notesInput) notesInput.focus();
            return;
        }

        const payload = {
            event_id: selectedEvent.id,
            run_key: selectedEvent.run_key || '',
            run_name: selectedEvent.name,
            start_time: selectedEvent.start_time,
            content_type: selectedEvent.content_type,
            day: selectedEvent.day,
            tab_name: selectedEvent.tab_name,
            ingame_name: charName,
            discord_username: discordName,
            preferred_role: preferredRole,
            playable_roles: playableRoles,
            party_preference: partyPref,
            prog_point: progPoint,
            friend_group: friendGroupVal,
            notes: notesVal
        };

        // Collect & Validate Content-Specific Fields
        if (selectedEvent.content_type === 'Chaotic') {
            function getGroupJobs(group) {
                return Array.from(document.querySelectorAll(`.chips-group[data-group="${group}"] .chip-btn.selected`))
                    .filter(b => b.style.display !== 'none')
                    .map(b => b.getAttribute('data-job'));
            }
            payload.tanks = (playableRoles.includes('Tank') || playableRoles.includes('Any')) ? getGroupJobs('tanks') : [];
            payload.healers = (playableRoles.includes('Regen Healer') || playableRoles.includes('Shield Healer') || playableRoles.includes('Any')) ? getGroupJobs('healers') : [];
            payload.melee_dps = (playableRoles.includes('Melee DPS') || playableRoles.includes('Any')) ? getGroupJobs('melee_dps') : [];
            payload.magical_dps = (playableRoles.includes('Magical DPS') || playableRoles.includes('Any')) ? getGroupJobs('magical_dps') : [];
            payload.phys_ranged_dps = (playableRoles.includes('Physical Ranged DPS') || playableRoles.includes('Any')) ? getGroupJobs('phys_ranged_dps') : [];

            if ((playableRoles.includes('Tank') || playableRoles.includes('Any')) && payload.tanks.length === 0) {
                focusValidationSection(document.querySelector('[data-role-group="tanks"]'), 'Please select at least one job you can play for Tanks.');
                return;
            }
            if ((playableRoles.includes('Regen Healer') || playableRoles.includes('Shield Healer') || playableRoles.includes('Any')) && payload.healers.length === 0) {
                focusValidationSection(document.querySelector('[data-role-group="healers"]'), 'Please select at least one job you can play for Healers.');
                return;
            }
            if ((playableRoles.includes('Melee DPS') || playableRoles.includes('Any')) && payload.melee_dps.length === 0) {
                focusValidationSection(document.querySelector('[data-role-group="melee_dps"]'), 'Please select at least one job you can play for Melee DPS.');
                return;
            }
            if ((playableRoles.includes('Magical DPS') || playableRoles.includes('Any')) && payload.magical_dps.length === 0) {
                focusValidationSection(document.querySelector('[data-role-group="magical_dps"]'), 'Please select at least one job you can play for Magical DPS.');
                return;
            }
            if ((playableRoles.includes('Physical Ranged DPS') || playableRoles.includes('Any')) && payload.phys_ranged_dps.length === 0) {
                focusValidationSection(document.querySelector('[data-role-group="phys_ranged_dps"]'), 'Please select at least one job you can play for Physical Ranged DPS.');
                return;
            }

        } else if (selectedEvent.content_type === 'FT:B' || selectedEvent.content_type === 'FT:M') {
            payload.phantom_jobs_exp = Array.from(document.querySelectorAll('#chips-phantom-exp .chip-btn.selected')).map(b => b.getAttribute('data-job'));
            payload.phantom_jobs_lvl = Array.from(document.querySelectorAll('#chips-phantom-lvl .chip-btn.selected')).map(b => b.getAttribute('data-job'));

            if (payload.phantom_jobs_lvl.length < 6) {
                focusValidationSection(document.querySelector('[data-pref-field="phantom_jobs_lvl"]'), 'You are required to have at least 6 phantom jobs leveled. Please select at least 6 leveled jobs.');
                return;
            }

        } else if (selectedEvent.content_type === 'BA') {
            payload.logos_actions_exp = Array.from(document.querySelectorAll('#chips-logos-exp .chip-btn.selected')).map(b => b.getAttribute('data-action'));
            payload.logos_try_new = document.getElementById('input-logos-try').value;
        } else if (selectedEvent.content_type === 'DRS') {
            payload.lost_actions_exp = Array.from(document.querySelectorAll('#chips-lost-exp .chip-btn.selected')).map(b => b.getAttribute('data-action'));
            payload.lost_try_new = document.getElementById('input-lost-try').value;
            payload.duel = document.getElementById('input-drs-duel').value;
        }

        // Save preferences if checkbox is checked
        const savePrefsChk = document.getElementById('chk-save-prefs');
        if (savePrefsChk && savePrefsChk.checked) {
            const extracted = extractProfileFromStep2Form(selectedEvent.content_type);
            if (!extracted.error && extracted.profile) {
                savePreferencesForContent(selectedEvent.content_type, extracted.profile);
            }
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="material-symbols-outlined" style="animation: spin 1s infinite linear;">sync</span> Submitting...`;

        try {
            const res = await fetch(`${getApiUrl()}/api/public/signups/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                credentials: 'include',
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Submission failed');

            const cleanType = cleanRunTitle(selectedEvent.name);
            const runDisplayName = `${selectedEvent.content_type} ${cleanType}`;
            justSubmittedEventId = selectedEvent.id;
            showStatusAlert(`Successfully signed up for ${runDisplayName} as ${charName}!`, 'success');
            await loadMySignups();
            loadEvents(); // Refresh signup counts

        } catch (err) {
            console.error('[Signups Submit Error]', err);
            showStatusAlert(err.message || 'Submission failed', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = `<span>Submit Signup</span><span class="material-symbols-outlined" aria-hidden="true">send</span>`;
            updateSignupAuthVisibility();
        }
    }

    async function loadMySignups(preFetchedRawSignups) {
        if (!currentUser) return;

        const list = document.getElementById('my-signups-list');

        try {
            let rawSignups = preFetchedRawSignups;
            if (!Array.isArray(rawSignups)) {
                const res = await fetch(`${getApiUrl()}/api/public/signups/my`, {
                    credentials: 'include'
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                rawSignups = data.signups || [];
            }

            // Only keep signups that have an active upcoming event attached
            mySignupsList = rawSignups.filter(s => allEvents.some(e => matchSignupToEvent(s, e)));

            const countBadge = document.getElementById('profile-tab-signups-count');
            if (countBadge) {
                countBadge.textContent = String(mySignupsList.length);
                countBadge.style.display = mySignupsList.length > 0 ? 'inline-flex' : 'none';
            }

            if (list && mySignupsList.length > 0) {
                list.innerHTML = mySignupsList.map((s, idx) => {
                    const matchedEvent = allEvents.find(e => matchSignupToEvent(s, e));
                    const contentType = (matchedEvent && matchedEvent.content_type) || s.content_type || (
                        s.tab_name.includes('[FT:M]') ? 'FT:M' :
                        s.tab_name.includes('[C]') ? 'Chaotic' :
                        s.tab_name.includes('[DRS]') ? 'DRS' :
                        s.tab_name.includes('[BA]') ? 'BA' : 'FT:B'
                    );

                    const rawName = (matchedEvent && matchedEvent.name) || s.run_name || s.tab_name;
                    const runTitle = cleanRunTitle(rawName);
                    const runTimeStr = formatRunDateTime(matchedEvent || s);
                    const isCancelled = Boolean((matchedEvent && matchedEvent.is_cancelled) || s.is_cancelled);

                    const rm = typeof _u.getRaidMeta === 'function' ? _u.getRaidMeta(contentType) : { badgeClass: 'ftb', label: contentType };
                    const typeBadgeClass = rm.badgeClass;
                    const badgeLabel = rm.label;

                    let rosterBannerHtml = '';
                    let quickLinksHtml = '';
                    if (!isCancelled) {
                        const rStatus = s.roster_status || 'pending';
                        if (rStatus === 'selected') {
                            const assignParts = [
                                s.assigned_party_label || (s.assigned_party ? `Party ${s.assigned_party}` : ''),
                                s.assigned_role || '',
                                formatAssignedJobDisplay(s, false)
                            ].filter(Boolean);
                            const assignSummary = assignParts.length > 0 ? assignParts.join(' • ') : 'Main Roster';
                            rosterBannerHtml = `
                                <div class="my-signup-roster-banner is-selected">
                                    <span class="material-symbols-outlined" aria-hidden="true">verified</span>
                                    <span>Selected: ${escapeHtml(assignSummary)}</span>
                                </div>
                            `;
                        } else if (rStatus === 'standby') {
                            rosterBannerHtml = `
                                <div class="my-signup-roster-banner is-standby">
                                    <span class="material-symbols-outlined" aria-hidden="true">hourglass_top</span>
                                    <span>Backup</span>
                                </div>
                            `;
                        } else {
                            rosterBannerHtml = `
                                <div class="my-signup-roster-banner is-pending">
                                    <span class="material-symbols-outlined" aria-hidden="true">schedule_send</span>
                                    <span>Signed Up - Roster Pending</span>
                                </div>
                            `;
                        }

                        const linkItems = [];
                        const safeRoster = safeHttpUrl(s.roster_image_url);
                        if (safeRoster) {
                            linkItems.push(`
                                <button type="button" class="my-signup-quick-link is-roster js-open-roster-btn" data-signup-idx="${idx}" title="View roster">
                                    <span class="material-symbols-outlined" aria-hidden="true">grid_view</span>
                                    <span>View Roster</span>
                                </button>
                            `);
                        }
                        const calUrl = safeHttpUrl(s.gcal_url || buildFallbackGcalUrl(matchedEvent || s));
                        if (calUrl) {
                            linkItems.push(`
                                <a href="${escapeHtml(calUrl)}" target="_blank" rel="noopener noreferrer" class="my-signup-quick-link is-calendar" title="Add to Google Calendar" onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">
                                    <span class="material-symbols-outlined" aria-hidden="true">calendar_add_on</span>
                                    <span>Google Cal</span>
                                </a>
                            `);
                            linkItems.push(`
                                <button type="button" class="my-signup-quick-link is-calendar js-download-ics-btn" data-signup-idx="${idx}" title="Download .ics for Apple / Outlook">
                                    <span class="material-symbols-outlined" aria-hidden="true">download</span>
                                    <span>.ics</span>
                                </button>
                            `);
                        }
                        if (linkItems.length > 0) {
                            quickLinksHtml = `<div class="my-signup-quick-links">${linkItems.join('')}</div>`;
                        }
                    }

                    return `
                        <div class="my-signup-item raid-${escapeHtml(typeBadgeClass)} ds-card-enter" style="--ds-i: ${Math.min(idx, 10)};" data-signup-idx="${idx}" role="button" tabindex="0">
                            <div class="my-signup-item-top">
                                <div class="my-signup-item-title-row">
                                    <span class="run-type-badge ${escapeHtml(typeBadgeClass)}">${escapeHtml(badgeLabel)}</span>
                                    <strong style="color: var(--text-primary); font-weight: 700; ${isCancelled ? 'text-decoration: line-through; opacity: 0.75;' : ''}">${escapeHtml(runTitle)}</strong>
                                    ${isCancelled ? `<span class="run-cancelled-badge"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 0.9rem;">cancel</span> Cancelled</span>` : ''}
                                </div>
                                <span class="btn-view-application-more" aria-label="View application details" title="View application details">
                                    <span class="material-symbols-outlined" aria-hidden="true">more_horiz</span>
                                </span>
                            </div>
                            ${runTimeStr ? `
                            <div class="my-signup-item-time">
                                <span class="material-symbols-outlined" aria-hidden="true" style="font-size: 0.95rem; color: var(--accent-purple);">schedule</span>
                                <span>${escapeHtml(runTimeStr)}</span>
                            </div>` : ''}
                            ${rosterBannerHtml}
                            <div class="my-signup-item-meta">
                                Preferred: ${escapeHtml(s.preferred_role || 'Any')} | Party: ${escapeHtml(s.party_preference || 'Any')}
                            </div>
                            ${quickLinksHtml}
                        </div>
                    `;
                }).join('');

                list.querySelectorAll('.js-open-roster-btn').forEach(btn => {
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        const idx = parseInt(btn.getAttribute('data-signup-idx'), 10);
                        const s = mySignupsList[idx];
                        if (!s) return;
                        const matched = allEvents.find(ev => matchSignupToEvent(s, ev));
                        const url = safeHttpUrl(s.roster_image_url);
                        if (url && typeof _u.openRosterLightbox === 'function') {
                            _u.openRosterLightbox({
                                url,
                                title: cleanRunTitle((matched && matched.name) || s.run_name || 'Run Roster'),
                                assignmentLabel: formatAssignmentCallout(s),
                                trigger: btn
                            });
                        }
                    };
                });

                list.querySelectorAll('.js-download-ics-btn').forEach(btn => {
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        const idx = parseInt(btn.getAttribute('data-signup-idx'), 10);
                        const s = mySignupsList[idx];
                        if (!s) return;
                        const matched = allEvents.find(ev => matchSignupToEvent(s, ev));
                        if (typeof _u.downloadEventIcs === 'function') {
                            _u.downloadEventIcs(Object.assign({}, matched || {}, s, { gcal_url: s.gcal_url || (matched && matched.gcal_url) || '' }));
                        }
                    };
                });

                list.querySelectorAll('.my-signup-item').forEach(item => {
                    const idx = parseInt(item.getAttribute('data-signup-idx'), 10);
                    item.onclick = () => {
                        if (mySignupsList[idx]) {
                            openApplicationModal(mySignupsList[idx]);
                        }
                    };
                    item.onkeydown = (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (mySignupsList[idx]) {
                                openApplicationModal(mySignupsList[idx]);
                            }
                        }
                    };
                });
            } else if (list) {
                list.innerHTML = `
                    <div class="stats-empty-box" style="grid-column: 1 / -1;">
                        <span class="material-symbols-outlined" aria-hidden="true" style="font-size: 2rem; color: var(--accent-purple); display: block; margin-bottom: 0.5rem;">event_busy</span>
                        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.25rem;">No Active Signups Yet</div>
                        <div>Select any open run on the <a href="/signups" style="color: var(--accent-rose); text-decoration: underline;">Run Signups</a> page to register, and your upcoming runs and roster assignments will appear here.</div>
                    </div>
                `;
            }
            updateSignupAuthVisibility();
            renderEventsGrid();
        } catch (e) {
            console.warn('[My Signups]', e);
            if (list) {
                list.innerHTML = `
                    <div class="stats-empty-box" style="grid-column: 1 / -1;">
                        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.35rem;">Could not load your active signups</div>
                        <div style="margin-bottom: 0.85rem;">Please check your connection and try again.</div>
                        <button type="button" class="btn-prefs-secondary" id="btn-retry-my-signups">
                            <span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1rem;">refresh</span>
                            <span>Retry</span>
                        </button>
                    </div>
                `;
                const retryBtn = document.getElementById('btn-retry-my-signups');
                if (retryBtn) retryBtn.onclick = () => loadMySignups();
            }
        } finally {
            if (list) list.setAttribute('aria-busy', 'false');
        }
    }

    // ── Application Details Modal ────────────────────────────────────────────────

    function openApplicationModal(signup) {
        const modalBackdrop = document.getElementById('application-modal-backdrop');
        const modalBody = document.getElementById('modal-details-body');
        const runTitle = document.getElementById('modal-run-title');
        const runSubtitle = document.getElementById('modal-run-subtitle');
        if (!modalBackdrop || !modalBody) return;

        const matchedEvent = allEvents.find(e =>
            (signup.event_id && e.id === signup.event_id) ||
            (signup.run_key && e.run_key === signup.run_key && (!signup.content_type || e.content_type === signup.content_type)) ||
            (signup.tab_name && e.tab_name === signup.tab_name)
        );
        const rawName = (matchedEvent && matchedEvent.name) || signup.run_name || signup.tab_name;
        const cleanName = cleanRunTitle(rawName);
        const contentType = (matchedEvent && matchedEvent.content_type) || signup.content_type || 'FT:B';

        let badgeClass = 'ftb';
        let badgeLabel = 'FT:B';
        if (contentType === 'FT:M') { badgeClass = 'ftm'; badgeLabel = 'FT:M'; }
        else if (contentType === 'Chaotic') { badgeClass = 'chaotic'; badgeLabel = 'Chaotic'; }
        else if (contentType === 'BA') { badgeClass = 'ba'; badgeLabel = 'BA'; }
        else if (contentType === 'DRS') { badgeClass = 'drs'; badgeLabel = 'DRS'; }

        runTitle.textContent = cleanName;
        const eventTimeStr = formatRunDateTime(matchedEvent || signup) || (signup.tab_name || '');
        runSubtitle.innerHTML = `<span class="run-type-badge ${badgeClass}">${badgeLabel}</span> <span>${escapeHtml(eventTimeStr)}</span>`;

        let contentSpecificHtml = '';

        if (contentType === 'Chaotic') {
            const roleJobs = [
                { label: 'Tanks', val: signup.tanks },
                { label: 'Healers', val: signup.healers },
                { label: 'Melee DPS', val: signup.melee },
                { label: 'Magical DPS', val: signup.magical },
                { label: 'Phys Ranged DPS', val: signup.phys_ranged }
            ].filter(j => j.val);

            if (roleJobs.length > 0) {
                contentSpecificHtml = `
                    <div class="modal-section">
                        <div class="modal-section-title">
                            <span class="material-symbols-outlined">swords</span> Job Selections
                        </div>
                        <div class="modal-jobs-grid">
                            ${roleJobs.map(j => `
                                <div class="modal-job-group">
                                    <span class="modal-sublabel">${escapeHtml(j.label)}:</span>
                                    <span class="modal-subvalue">${escapeHtml(j.val)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            contentSpecificHtml = `
                <div class="modal-section">
                    <div class="modal-section-title">
                        <span class="material-symbols-outlined">auto_fix_high</span> Phantom Jobs
                    </div>
                    <div class="modal-key-val">
                        <div class="modal-row">
                            <span class="modal-sublabel">Experience On:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.phantom_exp || 'None specified')}</span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Fully Leveled:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.phantom_level || 'None')}</span>
                        </div>
                    </div>
                </div>
            `;
        } else if (contentType === 'BA') {
            contentSpecificHtml = `
                <div class="modal-section">
                    <div class="modal-section-title">
                        <span class="material-symbols-outlined">magic_button</span> Logos Actions
                    </div>
                    <div class="modal-key-val">
                        <div class="modal-row">
                            <span class="modal-sublabel">Special Logos Experience:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.logos_actions_exp || 'None specified')}</span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Try New Special Logos:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.logos_try_new || 'No')}</span>
                        </div>
                    </div>
                </div>
            `;
        } else if (contentType === 'DRS') {
            contentSpecificHtml = `
                <div class="modal-section">
                    <div class="modal-section-title">
                        <span class="material-symbols-outlined">magic_button</span> Lost Actions & Duel
                    </div>
                    <div class="modal-key-val">
                        <div class="modal-row">
                            <span class="modal-sublabel">Special Lost Actions Experience:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.lost_actions_exp || 'None specified')}</span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Try New Special Lost Actions:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.lost_try_new || 'No')}</span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Duel Preference:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.duel || 'No')}</span>
                        </div>
                    </div>
                </div>
            `;
        }

        const isCancelledModal = Boolean((matchedEvent && matchedEvent.is_cancelled) || signup.is_cancelled);
        let modalRosterHtml = '';
        if (!isCancelledModal) {
            const rStatus = signup.roster_status || 'pending';
            const jobTypeLabel = signup.assigned_job_type || (
                contentType === 'Chaotic' ? 'Combat Job' :
                contentType === 'BA' ? 'Logos Action' :
                contentType === 'DRS' ? 'Lost Action' : 'Phantom Job'
            );

            const modalLinks = [];
            const safeModalRoster = safeHttpUrl(signup.roster_image_url);
            if (safeModalRoster) {
                modalLinks.push(`
                    <button type="button" id="modal-open-roster-btn" class="my-signup-quick-link is-roster">
                        <span class="material-symbols-outlined" aria-hidden="true">grid_view</span>
                        <span>View Full Roster</span>
                    </button>
                `);
            }
            const modalCalUrl = safeHttpUrl(signup.gcal_url || buildFallbackGcalUrl(matchedEvent || signup));
            if (modalCalUrl) {
                modalLinks.push(`
                    <a href="${escapeHtml(modalCalUrl)}" target="_blank" rel="noopener noreferrer" class="my-signup-quick-link is-calendar">
                        <span class="material-symbols-outlined" aria-hidden="true">calendar_add_on</span>
                        <span>Google Calendar</span>
                    </a>
                `);
                modalLinks.push(`
                    <button type="button" id="modal-download-ics-btn" class="my-signup-quick-link is-calendar">
                        <span class="material-symbols-outlined" aria-hidden="true">download</span>
                        <span>Download .ics</span>
                    </button>
                `);
            }
            const modalLinksRow = modalLinks.length > 0 ? `<div class="modal-roster-actions">${modalLinks.join('')}</div>` : '';

            if (rStatus === 'selected') {
                modalRosterHtml = `
                    <div class="modal-roster-card is-selected">
                        <div class="modal-roster-header">
                            <span class="modal-roster-status-title">
                                <span class="material-symbols-outlined">verified</span>
                                Selected for Main Roster
                            </span>
                        </div>
                        <div class="modal-roster-assign-grid">
                            <div class="modal-roster-assign-chip">
                                <span class="modal-sublabel">Assigned Party</span>
                                <strong class="modal-subvalue">${escapeHtml(signup.assigned_party_label || (signup.assigned_party ? `Party ${signup.assigned_party}` : 'Rostered'))}</strong>
                            </div>
                            <div class="modal-roster-assign-chip">
                                <span class="modal-sublabel">Assigned Role</span>
                                <strong class="modal-subvalue">${escapeHtml(signup.assigned_role || 'Assigned')}</strong>
                            </div>
                            ${(signup.assigned_job || signup.assigned_job_hidden) ? `
                            <div class="modal-roster-assign-chip">
                                <span class="modal-sublabel">Assigned ${escapeHtml(jobTypeLabel)}</span>
                                <strong class="modal-subvalue">${escapeHtml(formatAssignedJobDisplay(signup, true))}</strong>
                            </div>` : ''}
                        </div>
                        ${modalLinksRow}
                    </div>
                `;
            } else if (rStatus === 'standby') {
                modalRosterHtml = `
                    <div class="modal-roster-card is-standby">
                        <div class="modal-roster-header">
                            <span class="modal-roster-status-title">
                                <span class="material-symbols-outlined">hourglass_top</span>
                                Backup
                            </span>
                        </div>
                        <div style="font-size: 0.84rem; color: var(--text-secondary); line-height: 1.45;">
                            The main roster for this run has been posted and you are currently listed as a Backup. Hosts may reach out if a fill spot opens.
                        </div>
                        ${modalLinksRow}
                    </div>
                `;
            } else {
                modalRosterHtml = `
                    <div class="modal-roster-card is-pending">
                        <div class="modal-roster-header">
                            <span class="modal-roster-status-title">
                                <span class="material-symbols-outlined">schedule_send</span>
                                Signed Up - Roster Pending
                            </span>
                        </div>
                        <div style="font-size: 0.84rem; color: var(--text-secondary); line-height: 1.45;">
                            Your signup is recorded. Your party and role assignment will appear here once the host posts the roster.
                        </div>
                        ${modalLinksRow}
                    </div>
                `;
            }
        }

        modalBody.innerHTML = `
            <!-- Player Info -->
            <div class="modal-grid-2">
                <div class="modal-info-box">
                    <span class="modal-sublabel">Character Name</span>
                    <strong class="modal-subvalue-lg">${escapeHtml(signup.character_name || 'N/A')}</strong>
                </div>
                <div class="modal-info-box">
                    <span class="modal-sublabel">Discord Username</span>
                    <span class="modal-subvalue-lg">@${escapeHtml(signup.discord_username || 'N/A')}</span>
                </div>
            </div>

            ${modalRosterHtml}

            <div class="modal-sections-grid">
                <!-- Role & Party Info -->
                <div class="modal-section">
                    <div class="modal-section-title">
                        <span class="material-symbols-outlined">group</span> Roles & Parties
                    </div>
                    <div class="modal-key-val">
                        <div class="modal-row">
                            <span class="modal-sublabel">Preferred Role:</span>
                            <span class="modal-subvalue"><span class="badge-role-highlight">${escapeHtml(signup.preferred_role || 'Any')}</span></span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Playable Roles:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.playable_roles || 'Any')}</span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Party Preference:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.party_preference || 'Any')}</span>
                        </div>
                        <div class="modal-row">
                            <span class="modal-sublabel">Progression Point:</span>
                            <span class="modal-subvalue">${escapeHtml(signup.prog_point || 'Not specified')}</span>
                        </div>
                    </div>
                </div>

                ${contentSpecificHtml}
            </div>

            <!-- Team & Notes -->
            <div class="modal-section">
                <div class="modal-section-title">
                    <span class="material-symbols-outlined">chat</span> Additional Info
                </div>
                <div class="modal-key-val">
                    <div class="modal-row">
                        <span class="modal-sublabel">Friend Group:</span>
                        <span class="modal-subvalue">${escapeHtml(signup.friend_group || 'None specified')}</span>
                    </div>
                    <div class="modal-row" style="align-items: flex-start;">
                        <span class="modal-sublabel">Notes:</span>
                        <span class="modal-subvalue" style="white-space: pre-wrap;">${escapeHtml(signup.notes || 'None')}</span>
                    </div>
                    ${signup.timestamp ? `
                    <div class="modal-row">
                        <span class="modal-sublabel">Signed Up At:</span>
                        <span class="modal-subvalue" style="color: var(--text-muted); font-size: 0.85rem;">${escapeHtml(signup.timestamp)} UTC</span>
                    </div>
                    ` : ''}
                </div>
            </div>
        `;

        const modalRosterBtn = document.getElementById('modal-open-roster-btn');
        if (modalRosterBtn && safeHttpUrl(signup.roster_image_url)) {
            modalRosterBtn.onclick = () => {
                if (typeof _u.openRosterLightbox === 'function') {
                    _u.openRosterLightbox({
                        url: safeHttpUrl(signup.roster_image_url),
                        title: cleanRunTitle((matchedEvent && matchedEvent.name) || signup.run_name || 'Run Roster'),
                        assignmentLabel: formatAssignmentCallout(signup),
                        trigger: modalRosterBtn
                    });
                }
            };
        }
        const modalIcsBtn = document.getElementById('modal-download-ics-btn');
        if (modalIcsBtn) {
            modalIcsBtn.onclick = () => {
                if (typeof _u.downloadEventIcs === 'function') {
                    _u.downloadEventIcs(Object.assign({}, matchedEvent || {}, signup, { gcal_url: calUrl }));
                }
            };
        }

        lastModalTrigger = document.activeElement;
        modalBackdrop.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        const closeBtn = document.getElementById('modal-close-btn') || document.getElementById('modal-dismiss-btn');
        if (closeBtn) closeBtn.focus();
    }

    function closeApplicationModal() {
        const modalBackdrop = document.getElementById('application-modal-backdrop');
        if (!modalBackdrop || modalBackdrop.style.display === 'none') return;
        modalBackdrop.style.display = 'none';
        document.body.style.overflow = '';
        if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
            lastModalTrigger.focus();
        }
        lastModalTrigger = null;
    }

    function showStatusAlert(msg, type) {
        if (typeof window.alnrToast === 'function' && msg && type !== 'info') {
            window.alnrToast(msg, type);
        }
        const alertBox = document.getElementById('signup-status-alert');
        if (!alertBox) return;
        alertBox.className = `status-alert ${type}`;
        alertBox.innerHTML = `
            <span class="material-symbols-outlined">${type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info'}</span>
            <span>${escapeHtml(msg)}</span>
        `;
        alertBox.style.display = 'flex';
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function hideStatusAlert() {
        const alertBox = document.getElementById('signup-status-alert');
        if (!alertBox) return;
        alertBox.style.display = 'none';
        alertBox.innerHTML = '';
    }

    function showRunsSelectionAlert(msg, type = 'error') {
        const alertBox = document.getElementById('runs-selection-alert');
        if (!alertBox) return;
        alertBox.className = `status-alert ${type}`;
        alertBox.innerHTML = `
            <span class="material-symbols-outlined">${type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info'}</span>
            <span>${escapeHtml(msg)}</span>
        `;
        alertBox.style.display = 'flex';
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function hideRunsSelectionAlert() {
        const alertBox = document.getElementById('runs-selection-alert');
        if (!alertBox) return;
        alertBox.style.display = 'none';
        alertBox.innerHTML = '';
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // ── Field Character Limit Validations ────────────────────────────────────────

    function validateFriendGroup() {
        const input = document.getElementById('input-friend-group');
        const errEl = document.getElementById('error-friend-group');
        const counterEl = document.getElementById('counter-friend-group');
        if (!input) return true;

        const len = input.value.length;
        if (counterEl) {
            counterEl.textContent = `${len}/30`;
            counterEl.classList.toggle('is-over', len > 30);
            counterEl.classList.toggle('is-warn', len >= 24 && len <= 30);
        }
        if (len > 30) {
            input.classList.add('has-error');
            if (errEl) {
                errEl.style.display = 'flex';
                errEl.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1rem; vertical-align: middle;">error</span> Friend group name cannot exceed 30 characters (${len}/30).`;
            }
            return false;
        } else {
            input.classList.remove('has-error');
            if (errEl) {
                errEl.style.display = 'none';
                errEl.innerHTML = '';
            }
            return true;
        }
    }

    function validateNotes() {
        const input = document.getElementById('input-notes');
        const errEl = document.getElementById('error-notes');
        const counterEl = document.getElementById('counter-notes');
        if (!input) return true;

        const len = input.value.length;
        if (counterEl) {
            counterEl.textContent = `${len}/200`;
            counterEl.classList.toggle('is-over', len > 200);
            counterEl.classList.toggle('is-warn', len >= 170 && len <= 200);
        }
        if (len > 200) {
            input.classList.add('has-error');
            if (errEl) {
                errEl.style.display = 'flex';
                errEl.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1rem; vertical-align: middle;">error</span> Additional notes cannot exceed 200 characters (${len}/200).`;
            }
            return false;
        } else {
            input.classList.remove('has-error');
            if (errEl) {
                errEl.style.display = 'none';
                errEl.innerHTML = '';
            }
            return true;
        }
    }

    function setupCharacterLimitValidations() {
        const friendGroupInput = document.getElementById('input-friend-group');
        const notesInput = document.getElementById('input-notes');

        if (friendGroupInput) {
            friendGroupInput.addEventListener('input', validateFriendGroup);
            validateFriendGroup();
        }
        if (notesInput) {
            notesInput.addEventListener('input', validateNotes);
            validateNotes();
        }
    }

    function setupCalendarMenuDropdown() {
        const trigger = document.getElementById('btn-already-registered-calendar');
        const menu = document.getElementById('already-registered-cal-menu');
        const wrap = document.getElementById('already-registered-cal-wrap');
        if (!trigger || !menu || !wrap) return;

        function closeMenu() {
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        }

        trigger.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const willOpen = menu.hidden;
            menu.hidden = !willOpen;
            trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
        menu.addEventListener('click', (ev) => ev.stopPropagation());
        document.addEventListener('click', closeMenu);
        document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape' && !menu.hidden) {
                closeMenu();
                trigger.focus();
            }
        });
    }

    function setupFieldHelpPopovers() {
        const wraps = Array.from(document.querySelectorAll('.field-help-wrap'));
        if (!wraps.length) return;

        const closeAll = () => {
            wraps.forEach((wrap) => {
                wrap.classList.remove('is-open');
                const btn = wrap.querySelector('.field-help-btn');
                const pop = wrap.querySelector('.field-help-popover');
                if (btn) btn.setAttribute('aria-expanded', 'false');
                if (pop) pop.hidden = true;
            });
        };

        wraps.forEach((wrap) => {
            const btn = wrap.querySelector('.field-help-btn');
            const pop = wrap.querySelector('.field-help-popover');
            if (!btn || !pop) return;

            btn.addEventListener('click', (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                const willOpen = pop.hidden;
                closeAll();
                if (willOpen) {
                    wrap.classList.add('is-open');
                    btn.setAttribute('aria-expanded', 'true');
                    pop.hidden = false;
                }
            });

            pop.addEventListener('click', (ev) => {
                ev.stopPropagation();
            });
        });

        document.addEventListener('click', closeAll);
        document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape') closeAll();
        });
    }

    // ── Saved Preferences Storage & Schema Validation ────────────────────────────

    function loadSavedPreferencesStore() {
        try {
            const raw = localStorage.getItem(PREFS_STORAGE_KEY);
            if (!raw) return { version: 1, profiles: {} };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || typeof parsed.profiles !== 'object' || !parsed.profiles) {
                return { version: 1, profiles: {} };
            }
            return parsed;
        } catch (e) {
            console.warn('[Preferences] Could not load saved preferences:', e);
            return { version: 1, profiles: {} };
        }
    }

    function writeSavedPreferencesStore(store) {
        try {
            store.updated_at = new Date().toISOString();
            localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(store));
            updatePrefsCogBadge();
            renderEventsGrid();
        } catch (e) {
            console.error('[Preferences] Could not write saved preferences:', e);
        }
    }

    function savePreferencesForContent(contentType, profile) {
        const store = loadSavedPreferencesStore();
        const cleanProfile = Object.assign({}, profile, {
            schema_version: CONTENT_SCHEMA_VERSIONS[contentType] || 1
        });
        delete cleanProfile.friend_group;
        delete cleanProfile.notes;
        store.profiles[contentType] = cleanProfile;
        writeSavedPreferencesStore(store);
    }

    function clearPreferencesForContent(contentType) {
        const store = loadSavedPreferencesStore();
        delete store.profiles[contentType];
        writeSavedPreferencesStore(store);
    }

    function clearAllSavedPreferences() {
        try {
            localStorage.removeItem(PREFS_STORAGE_KEY);
        } catch (e) {}
        updatePrefsCogBadge();
        renderEventsGrid();
    }

    function validateSavedProfile(contentType, profile) {
        if (!profile || typeof profile !== 'object') {
            return { status: 'none', outdatedFields: [], sanitized: null };
        }

        const outdatedFields = [];
        const addOutdated = (key, label) => {
            if (!outdatedFields.some(f => f.key === key)) {
                outdatedFields.push({ key, label });
            }
        };

        const validRoleIds = ALL_ROLES.map(r => r.id);
        const validProgOptions = PROG_OPTIONS[contentType] || PROG_OPTIONS['Chaotic'];
        const validPartyValues = getPartyOptionsForContent(contentType).map(o => o.value);

        const sanitized = {
            schema_version: profile.schema_version
        };

        // 1. Preferred Role
        if (typeof profile.preferred_role === 'string' && validRoleIds.includes(profile.preferred_role)) {
            sanitized.preferred_role = profile.preferred_role;
        } else {
            sanitized.preferred_role = 'Any';
            addOutdated('preferred_role', 'Preferred Role');
        }

        // 2. Playable Roles
        if (Array.isArray(profile.playable_roles) && profile.playable_roles.length > 0) {
            const validPlayable = profile.playable_roles.filter(r => validRoleIds.includes(r));
            sanitized.playable_roles = validPlayable;
            if (validPlayable.length === 0 || validPlayable.length !== profile.playable_roles.length) {
                addOutdated('playable_roles', 'Playable Roles');
            }
        } else {
            sanitized.playable_roles = [];
            addOutdated('playable_roles', 'Playable Roles');
        }

        // 3. Prog Point
        if (typeof profile.prog_point === 'string' && validProgOptions.includes(profile.prog_point)) {
            sanitized.prog_point = profile.prog_point;
        } else {
            sanitized.prog_point = '';
            addOutdated('prog_point', 'Furthest Progression Point');
        }

        // 4. Party Preference
        if (typeof profile.party_preference === 'string' && profile.party_preference.trim()) {
            const parts = profile.party_preference.split(',').map(s => s.trim()).filter(Boolean);
            const validParts = parts.filter(p => validPartyValues.includes(p));
            if (validParts.length > 0 && validParts.length === parts.length) {
                sanitized.party_preference = validParts.join(', ');
            } else {
                sanitized.party_preference = validParts.length > 0 ? validParts.join(', ') : 'Any';
                addOutdated('party_preference', 'Party Preference');
            }
        } else {
            sanitized.party_preference = 'Any';
            addOutdated('party_preference', 'Party Preference');
        }

        // 5. Content-Specific Fields
        if (contentType === 'Chaotic') {
            const playable = sanitized.playable_roles;
            const hasAny = playable.includes('Any');
            const hasRegen = hasAny || playable.includes('Regen Healer');
            const hasShield = hasAny || playable.includes('Shield Healer');
            const allowedHealerJobs = [
                ...(hasRegen ? REGEN_HEALER_JOBS : []),
                ...(hasShield ? SHIELD_HEALER_JOBS : [])
            ];
            const roleGroups = [
                { key: 'tanks', label: 'Tanks You Can Play', allowedJobs: JOBS_BY_ROLE['Tank'], active: hasAny || playable.includes('Tank') },
                { key: 'healers', label: 'Healers You Can Play', allowedJobs: allowedHealerJobs, active: hasRegen || hasShield },
                { key: 'melee_dps', label: 'Melee DPS You Can Play', allowedJobs: JOBS_BY_ROLE['Melee DPS'], active: hasAny || playable.includes('Melee DPS') },
                { key: 'magical_dps', label: 'Magical DPS You Can Play', allowedJobs: JOBS_BY_ROLE['Magical DPS'], active: hasAny || playable.includes('Magical DPS') },
                { key: 'phys_ranged_dps', label: 'Physical Ranged You Can Play', allowedJobs: JOBS_BY_ROLE['Physical Ranged DPS'], active: hasAny || playable.includes('Physical Ranged DPS') }
            ];

            roleGroups.forEach(g => {
                const rawJobs = Array.isArray(profile[g.key]) ? profile[g.key] : [];
                const allowedJobs = g.allowedJobs || [];
                const validJobs = rawJobs.filter(j => allowedJobs.includes(j));
                sanitized[g.key] = validJobs;
                if (rawJobs.length !== validJobs.length || (g.active && validJobs.length === 0)) {
                    addOutdated(g.key, g.label);
                }
            });
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            const rawExp = Array.isArray(profile.phantom_jobs_exp) ? profile.phantom_jobs_exp : null;
            if (rawExp) {
                const validExp = rawExp.filter(j => PHANTOM_JOBS.includes(j));
                sanitized.phantom_jobs_exp = validExp;
                if (validExp.length !== rawExp.length) {
                    addOutdated('phantom_jobs_exp', 'Phantom Jobs Experience');
                }
            } else {
                sanitized.phantom_jobs_exp = [];
                addOutdated('phantom_jobs_exp', 'Phantom Jobs Experience');
            }

            const rawLvl = Array.isArray(profile.phantom_jobs_lvl) ? profile.phantom_jobs_lvl : null;
            if (rawLvl) {
                const validLvl = rawLvl.filter(j => PHANTOM_JOBS.includes(j));
                sanitized.phantom_jobs_lvl = validLvl;
                if (validLvl.length !== rawLvl.length || validLvl.length < 6) {
                    addOutdated('phantom_jobs_lvl', 'Phantom Jobs Fully Leveled');
                }
            } else {
                sanitized.phantom_jobs_lvl = [];
                addOutdated('phantom_jobs_lvl', 'Phantom Jobs Fully Leveled');
            }
        } else if (contentType === 'BA') {
            const rawLogos = Array.isArray(profile.logos_actions_exp) ? profile.logos_actions_exp : null;
            if (rawLogos) {
                const validLogos = rawLogos.filter(a => BA_LOGOS_ACTIONS.includes(a));
                sanitized.logos_actions_exp = validLogos;
                if (validLogos.length !== rawLogos.length) {
                    addOutdated('logos_actions_exp', 'Logos Actions Experience');
                }
            } else {
                sanitized.logos_actions_exp = [];
                addOutdated('logos_actions_exp', 'Logos Actions Experience');
            }

            if (profile.logos_try_new === 'Yes' || profile.logos_try_new === 'No') {
                sanitized.logos_try_new = profile.logos_try_new;
            } else {
                sanitized.logos_try_new = 'No';
                addOutdated('logos_try_new', 'Try New Special Logos Actions');
            }
        } else if (contentType === 'DRS') {
            const rawLost = Array.isArray(profile.lost_actions_exp) ? profile.lost_actions_exp : null;
            if (rawLost) {
                const validLost = rawLost.filter(a => DRS_LOST_ACTIONS.includes(a));
                sanitized.lost_actions_exp = validLost;
                if (validLost.length !== rawLost.length) {
                    addOutdated('lost_actions_exp', 'Lost Actions Experience');
                }
            } else {
                sanitized.lost_actions_exp = [];
                addOutdated('lost_actions_exp', 'Lost Actions Experience');
            }

            if (profile.lost_try_new === 'Yes' || profile.lost_try_new === 'No') {
                sanitized.lost_try_new = profile.lost_try_new;
            } else {
                sanitized.lost_try_new = 'No';
                addOutdated('lost_try_new', 'Try New Special Lost Actions');
            }

            if (typeof profile.duel === 'string' && DRS_DUEL_OPTIONS.includes(profile.duel)) {
                sanitized.duel = profile.duel;
            } else {
                sanitized.duel = 'No';
                addOutdated('duel', 'Duel Preference');
            }
        }

        // 6. Schema Version Check
        const expectedSchema = CONTENT_SCHEMA_VERSIONS[contentType] || 1;
        if (profile.schema_version !== expectedSchema && outdatedFields.length === 0) {
            addOutdated('schema', 'Updated Questions');
        }

        return {
            status: outdatedFields.length > 0 ? 'outdated' : 'complete',
            outdatedFields,
            sanitized
        };
    }

    function getValidatedProfile(contentType) {
        const store = loadSavedPreferencesStore();
        const profile = store.profiles[contentType];
        return validateSavedProfile(contentType, profile);
    }

    function updatePrefsCogBadge() {
        const tabDot = document.getElementById('profile-tab-prefs-outdated');

        const store = loadSavedPreferencesStore();
        const outdatedTypes = [];
        CONTENT_TYPES.forEach(ct => {
            if (store.profiles[ct]) {
                const check = validateSavedProfile(ct, store.profiles[ct]);
                if (check.status === 'outdated') {
                    outdatedTypes.push(ct);
                }
            }
        });

        if (window.alnrHeaderProfile && typeof window.alnrHeaderProfile.setState === 'function') {
            window.alnrHeaderProfile.setState({ outdatedPrefs: outdatedTypes.length > 0 });
        }

        if (tabDot) {
            if (outdatedTypes.length > 0) {
                tabDot.style.display = 'inline-flex';
                tabDot.title = `Saved preferences need updating for: ${outdatedTypes.join(', ')}`;
            } else {
                tabDot.style.display = 'none';
            }
        }
    }

    // ── Step 2 Form Auto-Fill & Outdated Field Highlighting ──────────────────────

    function clearFormOutdatedHighlights(rootEl) {
        if (!rootEl) return;
        rootEl.querySelectorAll('.field-outdated-highlight').forEach(el => {
            el.classList.remove('field-outdated-highlight');
        });
        rootEl.querySelectorAll('.field-outdated-tag').forEach(tag => {
            tag.remove();
        });
    }

    function highlightOutdatedFieldsInContainer(rootEl, outdatedFields) {
        if (!rootEl || !Array.isArray(outdatedFields)) return;
        outdatedFields.forEach(item => {
            const fieldBox = rootEl.querySelector(`[data-pref-field="${item.key}"]`);
            if (fieldBox) {
                fieldBox.classList.add('field-outdated-highlight');
                const labelEl = fieldBox.querySelector('.form-label, .jobs-role-title');
                if (labelEl && !labelEl.querySelector('.field-outdated-tag')) {
                    const tag = document.createElement('span');
                    tag.className = 'field-outdated-tag';
                    tag.innerHTML = `<span class="material-symbols-outlined" style="font-size: 0.85rem;">priority_high</span> Needs Update`;
                    labelEl.appendChild(tag);
                }
            }
        });
    }

    function applySavedPrefsToStep2Form(contentType) {
        const fieldsSection = document.getElementById('signup-fields-section');
        const banner = document.getElementById('prefs-form-banner');
        const saveChk = document.getElementById('chk-save-prefs');
        const saveChkText = document.getElementById('chk-save-prefs-text');
        const saveBtnInline = document.getElementById('btn-save-prefs-inline');
        clearFormOutdatedHighlights(fieldsSection);

        const check = getValidatedProfile(contentType);
        if (check.status === 'none' || !check.sanitized) {
            if (banner) {
                banner.style.display = 'none';
                banner.innerHTML = '';
            }
            if (saveChk) saveChk.checked = false;
            if (saveChkText) saveChkText.textContent = `Save as my default preferences for ${contentType} on this device`;
            if (saveBtnInline) {
                saveBtnInline.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1rem;">bookmark_add</span><span>Save Preferences</span>`;
            }
            return;
        }

        const p = check.sanitized;
        if (saveChk) saveChk.checked = true;
        if (saveChkText) saveChkText.textContent = `Keep my saved ${contentType} preferences updated when I submit`;
        if (saveBtnInline) {
            saveBtnInline.innerHTML = `<span class="material-symbols-outlined" style="font-size: 1rem;">bookmark_added</span><span>Update Saved Preferences</span>`;
        }

        // 1. Preferred Role
        const prefRoleContainer = document.getElementById('preferred-role-chips');
        if (prefRoleContainer && p.preferred_role) {
            prefRoleContainer.querySelectorAll('.chip-btn').forEach(b => {
                setChipSelected(b, b.getAttribute('data-role') === p.preferred_role);
            });
        }

        // 2. Playable Roles
        const playableContainer = document.getElementById('playable-roles-chips');
        if (playableContainer && Array.isArray(p.playable_roles)) {
            playableContainer.querySelectorAll('.chip-btn').forEach(b => {
                b.removeAttribute('data-auto-preferred');
                setChipSelected(b, p.playable_roles.includes(b.getAttribute('data-role')));
            });
        }

        // 3. Prog Point
        const progSelect = document.getElementById('input-prog-point');
        if (progSelect) {
            progSelect.value = p.prog_point || '';
        }

        // 4. Party Preference
        const partyContainer = document.getElementById('party-pref-chips');
        if (partyContainer && p.party_preference) {
            const parts = p.party_preference.split(',').map(s => s.trim()).filter(Boolean);
            partyContainer.querySelectorAll('.chip-btn').forEach(b => {
                setChipSelected(b, parts.includes(b.getAttribute('data-party')));
            });
        }

        // 5. Content-Specific Fields
        if (contentType === 'Chaotic') {
            syncChaoticRoleVisibility();
            ['tanks', 'healers', 'melee_dps', 'magical_dps', 'phys_ranged_dps'].forEach(group => {
                const jobs = Array.isArray(p[group]) ? p[group] : [];
                document.querySelectorAll(`#dynamic-jobs-container .chips-group[data-group="${group}"] .chip-btn`).forEach(b => {
                    setChipSelected(b, jobs.includes(b.getAttribute('data-job')));
                });
            });
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            const expJobs = Array.isArray(p.phantom_jobs_exp) ? p.phantom_jobs_exp : [];
            const lvlJobs = Array.isArray(p.phantom_jobs_lvl) ? p.phantom_jobs_lvl : [];
            document.querySelectorAll('#chips-phantom-exp .chip-btn').forEach(b => {
                setChipSelected(b, expJobs.includes(b.getAttribute('data-job')));
            });
            document.querySelectorAll('#chips-phantom-lvl .chip-btn').forEach(b => {
                setChipSelected(b, lvlJobs.includes(b.getAttribute('data-job')));
            });
            updatePhantomLvlCounter();
        } else if (contentType === 'BA') {
            const logosExp = Array.isArray(p.logos_actions_exp) ? p.logos_actions_exp : [];
            document.querySelectorAll('#chips-logos-exp .chip-btn').forEach(b => {
                setChipSelected(b, logosExp.includes(b.getAttribute('data-action')));
            });
            const trySelect = document.getElementById('input-logos-try');
            if (trySelect && p.logos_try_new) trySelect.value = p.logos_try_new;
        } else if (contentType === 'DRS') {
            const lostExp = Array.isArray(p.lost_actions_exp) ? p.lost_actions_exp : [];
            document.querySelectorAll('#chips-lost-exp .chip-btn').forEach(b => {
                setChipSelected(b, lostExp.includes(b.getAttribute('data-action')));
            });
            const trySelect = document.getElementById('input-lost-try');
            if (trySelect && p.lost_try_new) trySelect.value = p.lost_try_new;
            const duelSelect = document.getElementById('input-drs-duel');
            if (duelSelect && p.duel) duelSelect.value = p.duel;
        }

        // 6. Render Banner & Highlight Outdated Fields if any
        if (banner) {
            banner.style.display = 'flex';
            if (check.status === 'outdated') {
                banner.className = 'prefs-form-banner outdated';
                const fieldNames = check.outdatedFields.map(f => f.label).join(', ');
                banner.innerHTML = `
                    <div class="prefs-banner-text">
                        <span class="material-symbols-outlined" style="color: #f59e0b;">error</span>
                        <span><strong>Update Needed:</strong> Questions for ${escapeHtml(contentType)} have changed. Please review <strong>${escapeHtml(fieldNames)}</strong> below and save your preferences.</span>
                    </div>
                    <div class="prefs-banner-actions">
                        <button type="button" class="btn-prefs-banner-action" id="btn-banner-open-prefs">Open Preferences</button>
                    </div>
                `;
                highlightOutdatedFieldsInContainer(fieldsSection, check.outdatedFields);
            } else {
                banner.className = 'prefs-form-banner';
                banner.innerHTML = `
                    <div class="prefs-banner-text">
                        <span class="material-symbols-outlined" style="color: #2ecc71;">auto_awesome</span>
                        <span>Auto-filled from your saved <strong>${escapeHtml(contentType)}</strong> preferences.</span>
                    </div>
                    <div class="prefs-banner-actions">
                        <button type="button" class="btn-prefs-banner-action btn-prefs-banner-jump" id="btn-banner-jump-submit">
                            <span>Jump to Submit</span>
                            <span class="material-symbols-outlined" style="font-size: 0.95rem;">arrow_downward</span>
                        </button>
                        <button type="button" class="btn-prefs-banner-action" id="btn-banner-open-prefs">Edit Preferences</button>
                        <button type="button" class="btn-prefs-banner-action" id="btn-banner-reset-form">Reset Form</button>
                    </div>
                `;
            }

            const jumpSubmitBtn = document.getElementById('btn-banner-jump-submit');
            if (jumpSubmitBtn) {
                jumpSubmitBtn.onclick = () => {
                    const targetEl = document.getElementById('input-friend-group') || document.getElementById('btn-submit-form');
                    if (targetEl) {
                        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                };
            }
            const openPrefsBtn = document.getElementById('btn-banner-open-prefs');
            if (openPrefsBtn) {
                openPrefsBtn.onclick = () => openPrefsModal(contentType);
            }
            const resetFormBtn = document.getElementById('btn-banner-reset-form');
            if (resetFormBtn) {
                resetFormBtn.onclick = () => {
                    renderPreferredRoles();
                    renderPlayableRoles();
                    renderProgPoints(contentType);
                    renderPartyPreferences(contentType);
                    renderDynamicJobSections();
                    clearFormOutdatedHighlights(fieldsSection);
                    const saveChk = document.getElementById('chk-save-prefs');
                    if (saveChk) saveChk.checked = false;
                    banner.style.display = 'none';
                };
            }
        }
    }

    function extractProfileFromStep2Form(contentType) {
        const preferredRoleBtn = document.querySelector('#preferred-role-chips .chip-btn.selected');
        if (!preferredRoleBtn) {
            return { error: 'Please select your preferred role.' };
        }
        const preferredRole = preferredRoleBtn.getAttribute('data-role');

        const playableRoles = getSelectedPlayableRoles();
        if (playableRoles.length === 0) {
            return { error: 'Please select at least one playable role.' };
        }

        const progSelect = document.getElementById('input-prog-point');
        const progPoint = progSelect ? progSelect.value : '';
        if (!progPoint) {
            return { error: 'Please select your furthest progression point.' };
        }

        const partyPref = getSelectedPartyPreferences() || 'Any';

        const profile = {
            schema_version: CONTENT_SCHEMA_VERSIONS[contentType] || 1,
            preferred_role: preferredRole,
            playable_roles: playableRoles,
            prog_point: progPoint,
            party_preference: partyPref
        };

        if (contentType === 'Chaotic') {
            function getGroupJobs(group) {
                return Array.from(document.querySelectorAll(`#dynamic-jobs-container .chips-group[data-group="${group}"] .chip-btn.selected`))
                    .filter(b => b.style.display !== 'none')
                    .map(b => b.getAttribute('data-job'));
            }
            profile.tanks = (playableRoles.includes('Tank') || playableRoles.includes('Any')) ? getGroupJobs('tanks') : [];
            profile.healers = (playableRoles.includes('Regen Healer') || playableRoles.includes('Shield Healer') || playableRoles.includes('Any')) ? getGroupJobs('healers') : [];
            profile.melee_dps = (playableRoles.includes('Melee DPS') || playableRoles.includes('Any')) ? getGroupJobs('melee_dps') : [];
            profile.magical_dps = (playableRoles.includes('Magical DPS') || playableRoles.includes('Any')) ? getGroupJobs('magical_dps') : [];
            profile.phys_ranged_dps = (playableRoles.includes('Physical Ranged DPS') || playableRoles.includes('Any')) ? getGroupJobs('phys_ranged_dps') : [];

            if ((playableRoles.includes('Tank') || playableRoles.includes('Any')) && profile.tanks.length === 0) {
                return { error: 'Please select at least one job you can play for Tanks.' };
            }
            if ((playableRoles.includes('Regen Healer') || playableRoles.includes('Shield Healer') || playableRoles.includes('Any')) && profile.healers.length === 0) {
                return { error: 'Please select at least one job you can play for Healers.' };
            }
            if ((playableRoles.includes('Melee DPS') || playableRoles.includes('Any')) && profile.melee_dps.length === 0) {
                return { error: 'Please select at least one job you can play for Melee DPS.' };
            }
            if ((playableRoles.includes('Magical DPS') || playableRoles.includes('Any')) && profile.magical_dps.length === 0) {
                return { error: 'Please select at least one job you can play for Magical DPS.' };
            }
            if ((playableRoles.includes('Physical Ranged DPS') || playableRoles.includes('Any')) && profile.phys_ranged_dps.length === 0) {
                return { error: 'Please select at least one job you can play for Physical Ranged DPS.' };
            }
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            profile.phantom_jobs_exp = Array.from(document.querySelectorAll('#chips-phantom-exp .chip-btn.selected')).map(b => b.getAttribute('data-job'));
            profile.phantom_jobs_lvl = Array.from(document.querySelectorAll('#chips-phantom-lvl .chip-btn.selected')).map(b => b.getAttribute('data-job'));
            if (profile.phantom_jobs_lvl.length < 6) {
                return { error: 'You are required to have at least 6 phantom jobs leveled.' };
            }
        } else if (contentType === 'BA') {
            profile.logos_actions_exp = Array.from(document.querySelectorAll('#chips-logos-exp .chip-btn.selected')).map(b => b.getAttribute('data-action'));
            const tryEl = document.getElementById('input-logos-try');
            profile.logos_try_new = tryEl ? tryEl.value : 'No';
        } else if (contentType === 'DRS') {
            profile.lost_actions_exp = Array.from(document.querySelectorAll('#chips-lost-exp .chip-btn.selected')).map(b => b.getAttribute('data-action'));
            const tryEl = document.getElementById('input-lost-try');
            const duelEl = document.getElementById('input-drs-duel');
            profile.lost_try_new = tryEl ? tryEl.value : 'No';
            profile.duel = duelEl ? duelEl.value : 'No';
        }

        return { profile };
    }

    function handleSavePrefsInline() {
        if (!selectedEvent) return;
        const contentType = selectedEvent.content_type;
        const result = extractProfileFromStep2Form(contentType);
        if (result.error) {
            showStatusAlert(result.error, 'error');
            return;
        }
        savePreferencesForContent(contentType, result.profile);
        applySavedPrefsToStep2Form(contentType);
        showStatusAlert(`Saved your default ${contentType} preferences on this device!`, 'success');
    }

    // ── Saved Preferences Modal Editor ───────────────────────────────────────────

    function showPrefsModalAlert(msg, type = 'info') {
        const alertEl = document.getElementById('prefs-modal-alert');
        if (!alertEl) return;
        alertEl.className = `status-alert ${type}`;
        alertEl.innerHTML = `
            <span class="material-symbols-outlined">${type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info'}</span>
            <span>${escapeHtml(msg)}</span>
        `;
        alertEl.style.display = 'flex';
    }

    function hidePrefsModalAlert() {
        const alertEl = document.getElementById('prefs-modal-alert');
        if (!alertEl) return;
        alertEl.style.display = 'none';
        alertEl.innerHTML = '';
    }

    function updatePrefsModalTabBadges() {
        const store = loadSavedPreferencesStore();
        CONTENT_TYPES.forEach(ct => {
            const statusSpan = document.querySelector(`.prefs-tab-status[data-tab-status="${ct}"]`);
            if (!statusSpan) return;
            const profile = store.profiles[ct];
            if (!profile) {
                statusSpan.className = 'prefs-tab-status';
                statusSpan.textContent = '';
                statusSpan.title = 'Not saved yet';
                return;
            }
            const check = validateSavedProfile(ct, profile);
            if (check.status === 'complete') {
                statusSpan.className = 'prefs-tab-status complete';
                statusSpan.textContent = '✓';
                statusSpan.title = 'Complete & ready for auto-fill';
            } else if (check.status === 'outdated') {
                statusSpan.className = 'prefs-tab-status outdated';
                statusSpan.textContent = '!';
                statusSpan.title = 'Needs update';
            } else {
                statusSpan.className = 'prefs-tab-status';
                statusSpan.textContent = '';
            }
        });
    }

    function formatStatsMonthYear(dateStr) {
        if (!dateStr) return 'N/A';
        const parts = String(dateStr).slice(0, 10).split('-');
        if (parts.length !== 3) return dateStr;
        const dt = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10)));
        if (Number.isNaN(dt.getTime())) return dateStr;
        return dt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    }

    function getRaidBadgeStyle(raid) {
        const up = String(raid || '').toUpperCase();
        if (up === 'FT:B') return { cls: 'rb-ftb', label: 'FT:B', grad: 'linear-gradient(90deg, #ef4444, #f87171)' };
        if (up === 'FT:M') return { cls: 'rb-ftm', label: 'FT:M', grad: 'linear-gradient(90deg, #9333ea, #c084fc)' };
        if (up === 'CHAOTIC') return { cls: 'rb-chaotic', label: 'CHAOTIC', grad: 'linear-gradient(90deg, #10b981, #4ade80)' };
        if (up === 'DRS') return { cls: 'rb-drs', label: 'DRS', grad: 'linear-gradient(90deg, #d97706, #fbbf24)' };
        if (up === 'BA') return { cls: 'rb-ba', label: 'BA', grad: 'linear-gradient(90deg, #0284c7, #38bdf8)' };
        return { cls: 'rb-other', label: String(raid || 'OTHER').toUpperCase(), grad: 'linear-gradient(90deg, #64748b, #94a3b8)' };
    }

    async function loadMyRunStats(force = false) {
        const container = document.getElementById('profile-stats-content');
        if (!container) return;
        if (!currentUser) {
            container.innerHTML = `<div class="glass-card"><div class="stats-empty-box">Connect your Discord account to view your ALNR run stats.</div></div>`;
            return;
        }
        if (cachedMyStats && !force) {
            renderMyRunStats();
            return;
        }
        if (myStatsLoading) return;

        myStatsLoading = true;
        container.innerHTML = `
            <div class="glass-card alnr-skel-card alnr-skel-stats-card" aria-busy="true" aria-label="Loading run stats">
                <div class="alnr-skel-stats-grid">
                    <div class="alnr-skel-stat-slot"><span class="alnr-skel-line is-num"></span><span class="alnr-skel-line is-sm"></span></div>
                    <div class="alnr-skel-stat-slot"><span class="alnr-skel-line is-num"></span><span class="alnr-skel-line is-sm"></span></div>
                    <div class="alnr-skel-stat-slot"><span class="alnr-skel-line is-num"></span><span class="alnr-skel-line is-sm"></span></div>
                </div>
                <div class="alnr-skel-line is-bar"></div>
                <div class="alnr-skel-tiles">
                    <span class="alnr-skel-block"></span>
                    <span class="alnr-skel-block"></span>
                    <span class="alnr-skel-block"></span>
                </div>
            </div>
        `;
        try {
            const res = await fetch(`${getApiUrl()}/api/public/my-stats`, {
                credentials: 'include'
            });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const data = await res.json();
            if (!data.success) {
                throw new Error(data.error || 'Failed to load run stats');
            }
            cachedMyStats = data;
            activeStatsRaidFilter = 'all';
            statsHistoryVisibleCount = 10;
            syncProfileHero();
            renderMyRunStats();
        } catch (err) {
            container.innerHTML = `
                <div class="glass-card">
                    <div class="stats-empty-box">
                        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.35rem;">Unable to Load Run Stats</div>
                        <div style="margin-bottom: 0.85rem;">${escapeHtml(err.message || 'Please try again in a moment.')}</div>
                        <button type="button" class="btn-prefs-secondary" id="btn-retry-my-stats">
                            <span class="material-symbols-outlined" style="font-size: 1rem;">refresh</span>
                            <span>Try Again</span>
                        </button>
                    </div>
                </div>
            `;
            const retryBtn = document.getElementById('btn-retry-my-stats');
            if (retryBtn) retryBtn.onclick = () => loadMyRunStats(true);
        } finally {
            myStatsLoading = false;
        }
    }

    function renderMyRunStats() {
        const container = document.getElementById('profile-stats-content');
        if (!container || !cachedMyStats) return;

        const summary = cachedMyStats.summary || {};
        const totalRuns = Number(summary.total_runs || 0);
        const byRaid = Array.isArray(cachedMyStats.by_raid) ? cachedMyStats.by_raid : [];
        const allRuns = Array.isArray(cachedMyStats.runs) ? cachedMyStats.runs : [];

        if (!cachedMyStats.matched || totalRuns === 0) {
            const charLabel = cachedMyStats.character_name || (currentUser && currentUser.character_name) || (currentUser && currentUser.username) || 'your character';
            container.innerHTML = `
                <div class="glass-card">
                    <div class="card-heading">
                        <span class="material-symbols-outlined">bar_chart</span>
                        <span>Run Stats Overview</span>
                    </div>
                    <div class="stats-empty-box">
                        <span class="material-symbols-outlined" style="font-size: 2.1rem; color: var(--accent-purple); display: block; margin-bottom: 0.5rem;">bar_chart</span>
                        <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.3rem;">No ALNR Runs Recorded Yet</div>
                        <div>We didn't find any completed runs for <strong>${escapeHtml(charLabel)}</strong> yet. Once you attend a community run, your stats and history will appear here automatically!</div>
                    </div>
                </div>
            `;
            return;
        }

        const totalClears = Number(summary.total_clears || 0);
        const clearedRuns = Number(summary.cleared_runs || 0);

        const filteredRuns = activeStatsRaidFilter === 'all'
            ? allRuns
            : allRuns.filter(r => r.raid === activeStatsRaidFilter);
        const visibleRuns = filteredRuns.slice(0, statsHistoryVisibleCount);

        const filterPillsHtml = [
            `<button type="button" class="stats-filter-pill${activeStatsRaidFilter === 'all' ? ' active' : ''}" data-stats-filter="all">All (${allRuns.length})</button>`,
            ...byRaid.map(r => {
                const st = getRaidBadgeStyle(r.raid);
                return `<button type="button" class="stats-filter-pill${activeStatsRaidFilter === r.raid ? ' active' : ''}" data-stats-filter="${escapeHtml(r.raid)}">${escapeHtml(st.label)}</button>`;
            })
        ].join('');

        const showMoreHtml = filteredRuns.length > visibleRuns.length ? `
            <div class="stats-show-more-wrap">
                <button type="button" class="btn-prefs-secondary" id="btn-stats-show-more">
                    <span>Show More (${filteredRuns.length - visibleRuns.length} remaining)</span>
                </button>
            </div>
        ` : '';

        const clearRatePct = totalRuns > 0 ? Math.round((clearedRuns / totalRuns) * 100) : 0;

        let historyContentHtml = '';
        if (visibleRuns.length === 0) {
            historyContentHtml = `<div class="stats-history-list"><div class="stats-empty-box">No runs found for this filter.</div></div>`;
        } else {
            // Precompute full filtered month totals so monthly summary strip is accurate even before Show More
            const monthTotals = {};
            filteredRuns.forEach(r => {
                const mKey = formatStatsMonthYear(r.date) || 'Other';
                if (!monthTotals[mKey]) monthTotals[mKey] = { runs: 0, clears: 0 };
                monthTotals[mKey].runs += 1;
                monthTotals[mKey].clears += Number(r.clears || (r.is_clear ? 1 : 0));
            });

            const groups = [];
            const groupMap = {};
            visibleRuns.forEach(r => {
                const mKey = formatStatsMonthYear(r.date) || 'Other';
                if (!groupMap[mKey]) {
                    groupMap[mKey] = { label: mKey, items: [] };
                    groups.push(groupMap[mKey]);
                }
                groupMap[mKey].items.push(r);
            });

            historyContentHtml = `<div class="ds-history-months">` + groups.map(g => {
                const mt = monthTotals[g.label] || { runs: g.items.length, clears: 0 };
                const cardsHtml = g.items.map(r => {
                    const st = getRaidBadgeStyle(r.raid);
                    const titleText = r.goal || 'Community Run';
                    let shortDate = r.date || '';
                    try {
                        const dObj = new Date(String(r.date || '') + 'T00:00:00');
                        if (!isNaN(dObj.getTime())) {
                            shortDate = dObj.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
                        }
                    } catch (e) {}
                    let pillText = r.result || (r.is_clear ? 'Cleared' : 'Completed');
                    if (r.is_clear && Number(r.clears || 0) > 1 && !/\d/.test(pillText)) {
                        pillText = `${r.clears} Clears`;
                    }
                    const pillCls = r.is_clear ? 'stats-result-pill' : 'stats-result-pill prog';
                    return `
                        <div class="ds-history-card ${st.cls}">
                            <div class="ds-history-card-left">
                                <div class="ds-history-card-top">
                                    <span class="stats-raid-badge ${st.cls}">${escapeHtml(st.label)}</span>
                                    <span class="ds-history-card-title">${escapeHtml(titleText)}</span>
                                </div>
                                <div class="ds-history-card-date">${escapeHtml(shortDate)}</div>
                            </div>
                            <span class="${pillCls}">${escapeHtml(pillText)}</span>
                        </div>
                    `;
                }).join('');

                return `
                    <div class="ds-history-month-group">
                        <div class="ds-history-month-bar">
                            <span class="ds-history-month-name">${escapeHtml(g.label)}</span>
                            <span class="ds-history-month-meta">${mt.runs} ${mt.runs === 1 ? 'run' : 'runs'} &bull; ${mt.clears} ${mt.clears === 1 ? 'clear' : 'clears'}</span>
                        </div>
                        <div class="ds-history-grid-2">
                            ${cardsHtml}
                        </div>
                    </div>
                `;
            }).join('') + `</div>`;
        }

        const shouldAnimateStatsIntro = activeProfileTab === 'stats' && statsNeedsCountUp;
        const ribbonSegsHtml = byRaid.map(r => {
            const st = getRaidBadgeStyle(r.raid);
            const weight = Math.max(0.001, Number(r.runs || 0));
            const isActive = activeStatsRaidFilter === r.raid;
            const isDim = activeStatsRaidFilter !== 'all' && !isActive;
            return `<button type="button" class="ds-stats-ribbon-seg ${st.cls}${isActive ? ' is-active' : ''}${isDim ? ' is-dim' : ''}" style="flex: ${weight.toFixed(3)} 0 0;" data-stats-raid="${escapeHtml(r.raid)}" title="${escapeHtml(st.label)}: ${r.runs} ${r.runs === 1 ? 'run' : 'runs'}, ${r.clears} ${r.clears === 1 ? 'clear' : 'clears'}"></button>`;
        }).join('');

        const raidTilesHtml = byRaid.map(r => {
            const st = getRaidBadgeStyle(r.raid);
            const isActive = activeStatsRaidFilter === r.raid;
            return `
                <button type="button" class="ds-stats-raid-tile ${st.cls}${isActive ? ' is-active' : ''}" data-stats-raid="${escapeHtml(r.raid)}">
                    <div class="ds-stats-tile-top">
                        <span class="ds-stats-tile-dot ${st.cls}"></span>
                        <span class="ds-stats-tile-name">${escapeHtml(st.label)}</span>
                    </div>
                    <div class="ds-stats-tile-nums"><strong>${r.runs}</strong> ${r.runs === 1 ? 'run' : 'runs'} &bull; ${r.clears} ${r.clears === 1 ? 'clear' : 'clears'}</div>
                </button>
            `;
        }).join('');

        const overviewCardHtml = `
            <div class="glass-card ds-stats-overview-card">
                <div class="ds-stats-open-grid">
                    <div class="ds-stats-open-item">
                        <div class="ds-stats-open-val" data-count-target="${totalRuns}">${totalRuns}</div>
                        <div class="ds-stats-open-label">Total Runs</div>
                    </div>
                    <div class="ds-stats-open-item">
                        <div class="ds-stats-open-val is-clears" data-count-target="${totalClears}">${totalClears}</div>
                        <div class="ds-stats-open-label">Total Clears</div>
                    </div>
                    <div class="ds-stats-open-item">
                        <div class="ds-stats-open-val is-rate" data-count-target="${clearRatePct}" data-count-suffix="%">${clearRatePct}%</div>
                        <div class="ds-stats-open-label">Clear Rate</div>
                    </div>
                </div>

                <div class="ds-stats-ribbon-wrap">
                    <div class="ds-stats-ribbon${shouldAnimateStatsIntro ? ' ds-ribbon-enter' : ''}" role="group" aria-label="Raid breakdown proportion">
                        ${ribbonSegsHtml}
                    </div>
                    <div class="ds-stats-raid-tiles">
                        ${raidTilesHtml}
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = `
            ${overviewCardHtml}

            <div class="glass-card">
                <div class="card-heading card-heading-split">
                    <div class="card-heading-left">
                        <span class="material-symbols-outlined">history</span>
                        <span>Recent Run History</span>
                    </div>
                    <div class="stats-filter-pills">${filterPillsHtml}</div>
                </div>
                ${historyContentHtml}
                ${showMoreHtml}
            </div>
        `;

        if (activeProfileTab === 'stats' && statsNeedsCountUp) {
            statsNeedsCountUp = false;
            container.querySelectorAll('.ds-stats-open-val[data-count-target]').forEach(el => {
                const target = Number(el.getAttribute('data-count-target') || 0);
                const suffix = el.getAttribute('data-count-suffix') || '';
                animateCountUp(el, target, suffix);
            });
        }

        container.querySelectorAll('[data-stats-raid]').forEach(rowBtn => {
            rowBtn.onclick = () => {
                const raid = rowBtn.getAttribute('data-stats-raid');
                activeStatsRaidFilter = (activeStatsRaidFilter === raid) ? 'all' : raid;
                statsHistoryVisibleCount = 10;
                renderMyRunStats();
            };
        });

        container.querySelectorAll('[data-stats-filter]').forEach(pillBtn => {
            pillBtn.onclick = () => {
                const raid = pillBtn.getAttribute('data-stats-filter') || 'all';
                if (activeStatsRaidFilter === raid) return;
                activeStatsRaidFilter = raid;
                statsHistoryVisibleCount = 10;
                renderMyRunStats();
            };
        });

        const showMoreBtn = document.getElementById('btn-stats-show-more');
        if (showMoreBtn) {
            showMoreBtn.onclick = () => {
                statsHistoryVisibleCount += 10;
                renderMyRunStats();
            };
        }
    }

    function renderVerifyTab() {
        const container = document.getElementById('profile-verify-content');
        if (!container) return;

        if (!currentUser) {
            container.innerHTML = `<div class="stats-empty-box">Connect your Discord account to verify your FFXIV character.</div>`;
            return;
        }

        const isVerified = Boolean(currentUser.is_verified);
        const inGuild = Boolean(currentUser.is_in_guild);

        const alertHtml = verifyAlert ? `
            <div class="status-alert ${verifyAlert.type}" style="margin-bottom: 1.15rem; display: flex;">
                <span class="material-symbols-outlined">${verifyAlert.type === 'success' ? 'check_circle' : verifyAlert.type === 'error' ? 'error' : 'info'}</span>
                <span>${escapeHtml(verifyAlert.msg)}</span>
            </div>
        ` : '';

        const statusPillHtml = !inGuild
            ? `<span class="verify-status-pill is-unverified">Not in Server</span>`
            : (isVerified
                ? `<span class="verify-status-pill is-verified"><span class="material-symbols-outlined" style="font-size: 0.92rem;">verified</span> Verified</span>`
                : `<span class="verify-status-pill is-unverified"><span class="material-symbols-outlined" style="font-size: 0.92rem;">warning</span> Unverified</span>`);

        const headerHtml = `
            <div class="card-heading">
                <span class="material-symbols-outlined">verified_user</span>
                <span>FFXIV Character Verification</span>
                ${statusPillHtml}
            </div>
        `;

        if (!inGuild) {
            container.innerHTML = `
                ${headerHtml}
                ${alertHtml}
                <div class="stats-empty-box">
                    <span class="material-symbols-outlined" style="font-size: 2rem; color: #fbbf24; display: block; margin-bottom: 0.5rem;">warning</span>
                    <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 0.35rem;">Join Our Discord Server First</div>
                    <div style="margin-bottom: 1rem;">You need to be a member of the A Late Night Reborn Discord server before verifying your character.</div>
                    <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                        <a href="https://discord.gg/alnr" target="_blank" rel="noopener" class="auth-btn-discord" style="padding: 0.6rem 1.2rem;">
                            <span>Join Discord</span>
                            <span class="material-symbols-outlined" style="font-size: 1.05rem;">open_in_new</span>
                        </a>
                        <button type="button" class="btn-prefs-secondary" id="btn-verify-recheck-guild">Re-check Membership</button>
                    </div>
                </div>
            `;
            const recheckBtn = document.getElementById('btn-verify-recheck-guild');
            if (recheckBtn) {
                recheckBtn.onclick = async () => {
                    recheckBtn.disabled = true;
                    recheckBtn.textContent = 'Checking...';
                    await verifyExistingSession();
                    renderAuthBanner();
                    renderVerifyTab();
                };
            }
            return;
        }

        if (isVerified && !verifyReverifyMode && !pendingVerification) {
            const charName = currentUser.character_name || currentUser.global_name || 'Verified Character';
            const serverLabel = currentUser.server ? ` (${currentUser.server})` : '';
            container.innerHTML = `
                ${headerHtml}
                ${alertHtml}
                <div class="verify-verified-card">
                    <div class="verify-verified-left">
                        <div class="verify-verified-icon">
                            <span class="material-symbols-outlined" style="font-size: 1.5rem;">verified</span>
                        </div>
                        <div>
                            <div class="verify-verified-title">${escapeHtml(charName)}${escapeHtml(serverLabel)}</div>
                            <div class="verify-verified-sub">Your Discord account is verified in A Late Night Reborn.</div>
                        </div>
                    </div>
                    <button type="button" class="btn-prefs-secondary" id="btn-verify-change-char">
                        <span class="material-symbols-outlined" style="font-size: 1rem;">sync</span>
                        <span>Re-verify / Change Character</span>
                    </button>
                </div>
            `;
            const changeBtn = document.getElementById('btn-verify-change-char');
            if (changeBtn) {
                changeBtn.onclick = () => {
                    verifyReverifyMode = true;
                    verifyAlert = null;
                    renderVerifyTab();
                };
            }
            return;
        }

        if (pendingVerification && pendingVerification.code) {
            const p = pendingVerification;
            const lodestoneUrl = safeHttpUrl(p.url) || `https://eu.finalfantasyxiv.com/lodestone/character/${encodeURIComponent(p.char_id || '')}/`;
            const safeAvatar = safeHttpUrl(p.avatar);
            container.innerHTML = `
                ${headerHtml}
                ${alertHtml}
                <div class="verify-char-preview">
                    <div class="verify-char-preview-left">
                        ${safeAvatar ? `<img src="${escapeHtml(safeAvatar)}" alt="" class="verify-char-avatar" />` : ''}
                        <div>
                            <div class="verify-char-name">${escapeHtml(p.char_name || 'Character')}</div>
                            <div class="verify-char-meta">${p.server ? `${escapeHtml(p.server)} • ` : ''}Lodestone ID: ${escapeHtml(p.char_id || '')}</div>
                        </div>
                    </div>
                    <a href="${escapeHtml(lodestoneUrl)}" target="_blank" rel="noopener" class="btn-prefs-secondary">
                        <span>Open Lodestone</span>
                        <span class="material-symbols-outlined" style="font-size: 1rem;">open_in_new</span>
                    </a>
                </div>

                <div class="verify-code-box">
                    <div>
                        <div class="verify-code-label">Verification Code</div>
                        <div class="verify-code-val" id="verify-code-text">${escapeHtml(p.code)}</div>
                    </div>
                    <button type="button" class="btn-prefs-secondary" id="btn-verify-copy-code">
                        <span class="material-symbols-outlined" style="font-size: 1rem;">content_copy</span>
                        <span>Copy Code</span>
                    </button>
                </div>

                <div class="verify-steps">
                    <div class="verify-step-row">
                        <span class="verify-step-num">1</span>
                        <span>Log in to the <a href="https://eu.finalfantasyxiv.com/lodestone/my/setting/profile/" target="_blank" rel="noopener" style="color: var(--accent-rose); text-decoration: underline;">Lodestone Character Profile</a> settings page.</span>
                    </div>
                    <div class="verify-step-row">
                        <span class="verify-step-num">2</span>
                        <span>Paste <strong style="color: var(--text-primary);">${escapeHtml(p.code)}</strong> anywhere in your Character Profile bio and save (you can remove it right after).</span>
                    </div>
                    <div class="verify-step-row">
                        <span class="verify-step-num">3</span>
                        <span>Click <strong>Confirm Verification</strong> below. Your Discord nickname and Verified role will update automatically.</span>
                    </div>
                </div>

                <div class="verify-actions-row">
                    <button type="button" class="btn-prefs-secondary" id="btn-verify-reset" ${verifyBusy ? 'disabled' : ''}>
                        <span class="material-symbols-outlined" style="font-size: 1rem;">arrow_back</span>
                        <span>Use Different Link</span>
                    </button>
                    <button type="button" class="btn-submit-signup prefs-btn-save-tab" id="btn-verify-confirm" ${verifyBusy ? 'disabled' : ''}>
                        <span class="material-symbols-outlined" style="font-size: 1.1rem;">verified</span>
                        <span>${verifyBusy ? 'Checking Lodestone...' : 'Confirm Verification'}</span>
                    </button>
                </div>
            `;

            const copyBtn = document.getElementById('btn-verify-copy-code');
            if (copyBtn) {
                copyBtn.onclick = async () => {
                    try {
                        await navigator.clipboard.writeText(p.code);
                        copyBtn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1rem;">check</span><span>Copied!</span>`;
                        setTimeout(() => {
                            if (document.getElementById('btn-verify-copy-code')) {
                                copyBtn.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1rem;">content_copy</span><span>Copy Code</span>`;
                            }
                        }, 1800);
                    } catch (e) {
                        if (typeof window.alnrToast === 'function') {
                            window.alnrToast('Could not copy automatically. Please copy the code manually.', 'error');
                        }
                    }
                };
            }

            const resetBtn = document.getElementById('btn-verify-reset');
            if (resetBtn) {
                resetBtn.onclick = () => {
                    pendingVerification = null;
                    verifyAlert = null;
                    renderVerifyTab();
                };
            }

            const confirmBtn = document.getElementById('btn-verify-confirm');
            if (confirmBtn) {
                confirmBtn.onclick = handleVerifyConfirm;
            }
            return;
        }

        // Step 1: Enter Lodestone URL / Character ID
        container.innerHTML = `
            ${headerHtml}
            ${alertHtml}
            <p class="verify-lead-desc">
                Paste your FFXIV Lodestone profile link or numeric Character ID below to generate a one-time verification code.
            </p>
            <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" for="input-verify-lodestone">Lodestone Character URL or ID</label>
                <div class="verify-input-row">
                    <input type="text" id="input-verify-lodestone" class="input-text" value="${escapeHtml(verifyDraftInput)}" placeholder="https://eu.finalfantasyxiv.com/lodestone/character/12345678/" ${verifyBusy ? 'disabled' : ''} />
                    <button type="button" class="btn-submit-signup prefs-btn-save-tab" id="btn-verify-start" ${verifyBusy ? 'disabled' : ''}>
                        <span class="material-symbols-outlined" style="font-size: 1.05rem;">search</span>
                        <span>${verifyBusy ? 'Looking Up...' : 'Find Character'}</span>
                    </button>
                </div>
                <div class="form-hint">You can find your character link on <a href="https://eu.finalfantasyxiv.com/lodestone/" target="_blank" rel="noopener" style="color: var(--accent-rose); text-decoration: underline;">finalfantasyxiv.com/lodestone</a>.</div>
            </div>
            ${isVerified ? `
            <div class="verify-actions-row">
                <button type="button" class="btn-prefs-secondary" id="btn-verify-cancel-reverify">Cancel</button>
            </div>` : ''}
        `;

        const inputEl = document.getElementById('input-verify-lodestone');
        const startBtn = document.getElementById('btn-verify-start');
        if (startBtn) startBtn.onclick = handleVerifyStart;
        if (inputEl) {
            inputEl.onkeydown = (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    handleVerifyStart();
                }
            };
        }
        const cancelBtn = document.getElementById('btn-verify-cancel-reverify');
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                verifyReverifyMode = false;
                verifyAlert = null;
                renderVerifyTab();
            };
        }
    }

    async function handleVerifyStart() {
        if (verifyBusy) return;
        const inputEl = document.getElementById('input-verify-lodestone');
        const raw = inputEl ? inputEl.value.trim() : '';
        verifyDraftInput = raw;
        if (!raw) {
            verifyAlert = { type: 'error', msg: 'Please enter your Lodestone profile link or Character ID.' };
            renderVerifyTab();
            return;
        }
        verifyBusy = true;
        verifyAlert = null;
        renderVerifyTab();
        try {
            const res = await fetch(`${getApiUrl()}/api/public/verify/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                credentials: 'include',
                body: JSON.stringify({ lodestone_input: raw })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Could not load character profile from Lodestone.');
            }
            pendingVerification = data.pending;
            verifyAlert = null;
        } catch (err) {
            verifyAlert = { type: 'error', msg: err.message || 'Lookup failed. Please check the link and try again.' };
        } finally {
            verifyBusy = false;
            renderVerifyTab();
        }
    }

    async function handleVerifyConfirm() {
        if (verifyBusy) return;
        verifyBusy = true;
        verifyAlert = null;
        renderVerifyTab();
        try {
            const res = await fetch(`${getApiUrl()}/api/public/verify/confirm`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                credentials: 'include'
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Verification code not found in your Lodestone profile yet.');
            }
            if (data.user) {
                currentUser = data.user;
            }
            pendingVerification = null;
            verifyReverifyMode = false;
            cachedMyStats = null;
            verifyAlert = {
                type: 'success',
                msg: data.warning
                    ? `Verified as ${data.char_name}! Note: ${data.warning}`
                    : `Successfully verified as ${data.char_name}! Your Discord nickname and Verified role have been updated.`
            };
            if (typeof window.alnrToast === 'function') {
                window.alnrToast(`Verified as ${data.char_name}!`, 'success');
            }
            renderAuthBanner();
        } catch (err) {
            verifyAlert = { type: 'error', msg: err.message || 'Verification failed. Please try again.' };
        } finally {
            verifyBusy = false;
            renderVerifyTab();
        }
    }

    function switchProfileTab(tabName, initialPrefsTab = null) {
        if (!['signups', 'stats', 'prefs', 'verify'].includes(tabName)) tabName = 'signups';

        if (activeProfileTab === 'prefs' && tabName !== 'prefs' && hasUnsavedPrefsModalChanges()) {
            if (!window.confirm(`You have unsaved changes for ${activePrefsTab}. Switch tabs without saving?`)) {
                return;
            }
        }

        activeProfileTab = tabName;

        document.querySelectorAll('#profile-top-tabs [data-profile-tab]').forEach(btn => {
            const isAct = btn.getAttribute('data-profile-tab') === tabName;
            btn.classList.toggle('active', isAct);
            btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });

        const pSignups = document.getElementById('profile-panel-signups');
        const pStats = document.getElementById('profile-panel-stats');
        const pPrefs = document.getElementById('profile-panel-prefs');
        const pVerify = document.getElementById('profile-panel-verify');
        if (pSignups) pSignups.style.display = tabName === 'signups' ? 'flex' : 'none';
        if (pStats) pStats.style.display = tabName === 'stats' ? 'flex' : 'none';
        if (pPrefs) pPrefs.style.display = tabName === 'prefs' ? 'flex' : 'none';
        if (pVerify) pVerify.style.display = tabName === 'verify' ? 'flex' : 'none';

        const activePanelEl = tabName === 'signups' ? pSignups : tabName === 'stats' ? pStats : tabName === 'prefs' ? pPrefs : pVerify;
        triggerPanelEnter(activePanelEl);

        if (IS_PROFILE_PAGE && window.location.protocol !== 'file:') {
            try {
                const url = new URL(window.location.href);
                url.searchParams.set('tab', tabName);
                if (tabName !== 'prefs') url.searchParams.delete('raid');
                window.history.replaceState(null, '', url.pathname + url.search + url.hash);
            } catch (e) {}
        }

        if (tabName === 'stats') {
            statsNeedsCountUp = true;
            loadMyRunStats(false);
        } else if (tabName === 'verify') {
            renderVerifyTab();
        } else if (tabName === 'prefs') {
            hidePrefsModalAlert();
            if (initialPrefsTab && CONTENT_TYPES.includes(initialPrefsTab)) {
                activePrefsTab = initialPrefsTab;
            } else {
                const store = loadSavedPreferencesStore();
                const firstOutdated = CONTENT_TYPES.find(ct => store.profiles[ct] && validateSavedProfile(ct, store.profiles[ct]).status === 'outdated');
                if (firstOutdated) {
                    activePrefsTab = firstOutdated;
                } else if (selectedEvent && CONTENT_TYPES.includes(selectedEvent.content_type)) {
                    activePrefsTab = selectedEvent.content_type;
                } else if (!CONTENT_TYPES.includes(activePrefsTab)) {
                    activePrefsTab = 'Chaotic';
                }
            }
            renderPrefsModalTab(activePrefsTab);
        }
    }

    if (IS_PROFILE_PAGE) {
        window.alnrSwitchProfileTab = (tabName) => {
            if (!currentUser) return;
            switchProfileTab(tabName);
        };
    }

    function openProfileModal(initialProfileTab = 'signups', initialPrefsTab = null) {
        if (IS_PROFILE_PAGE) {
            activeProfileTab = '';
            switchProfileTab(initialProfileTab || 'signups', initialPrefsTab);
            return;
        }
        const params = new URLSearchParams();
        if (initialProfileTab) params.set('tab', initialProfileTab);
        if (initialPrefsTab) params.set('raid', initialPrefsTab);
        const qs = params.toString();
        window.location.href = `/profile${qs ? '?' + qs : ''}`;
    }

    function openPrefsModal(initialTab) {
        openProfileModal('prefs', initialTab || null);
    }

    function getPrefsModalStateSnapshot() {
        const editor = document.getElementById('prefs-modal-editor');
        if (!editor) return '';
        const selectedChips = Array.from(editor.querySelectorAll('.chip-btn.selected'))
            .map(b => b.getAttribute('data-role') || b.getAttribute('data-job') || b.getAttribute('data-action') || b.getAttribute('data-party') || b.textContent.trim());
        const selects = Array.from(editor.querySelectorAll('select')).map(s => `${s.id}:${s.value}`);
        return JSON.stringify({ chips: selectedChips, selects });
    }

    function hasUnsavedPrefsModalChanges() {
        if (!IS_PROFILE_PAGE || activeProfileTab !== 'prefs') return false;
        if (!prefsModalInitialSnapshot) return false;
        return getPrefsModalStateSnapshot() !== prefsModalInitialSnapshot;
    }

    function syncPrefsModalChaoticVisibility() {
        const editor = document.getElementById('prefs-modal-editor');
        if (!editor || activePrefsTab !== 'Chaotic') return;
        const selectedRoles = Array.from(editor.querySelectorAll('#prefs-playable-roles-chips .chip-btn.selected'))
            .map(b => b.getAttribute('data-role'));
        const hasAny = selectedRoles.includes('Any');
        const hasRegen = hasAny || selectedRoles.includes('Regen Healer');
        const hasShield = hasAny || selectedRoles.includes('Shield Healer');

        const groups = [
            { id: 'tanks', active: hasAny || selectedRoles.includes('Tank') },
            { id: 'healers', active: hasRegen || hasShield },
            { id: 'melee_dps', active: hasAny || selectedRoles.includes('Melee DPS') },
            { id: 'magical_dps', active: hasAny || selectedRoles.includes('Magical DPS') },
            { id: 'phys_ranged_dps', active: hasAny || selectedRoles.includes('Physical Ranged DPS') }
        ];

        groups.forEach(g => {
            const el = editor.querySelector(`.dynamic-jobs-box[data-role-group="${g.id}"]`);
            if (el) {
                el.style.display = g.active ? 'block' : 'none';
            }
        });

        const healersGroup = editor.querySelector('.chips-group[data-prefs-group="healers"]');
        if (healersGroup) {
            healersGroup.querySelectorAll('.chip-btn').forEach(btn => {
                const job = btn.getAttribute('data-job');
                const isAllowed = (REGEN_HEALER_JOBS.includes(job) && hasRegen) ||
                                  (SHIELD_HEALER_JOBS.includes(job) && hasShield);
                btn.style.display = isAllowed ? '' : 'none';
                if (!isAllowed && btn.classList.contains('selected')) {
                    setChipSelected(btn, false);
                }
            });
        }
    }

    function renderPrefsModalTab(contentType) {
        activePrefsTab = contentType;
        hidePrefsModalAlert();
        updatePrefsModalTabBadges();

        // Update active tab button
        document.querySelectorAll('#prefs-content-tabs .prefs-tab-btn').forEach(btn => {
            const isActive = btn.getAttribute('data-pref-tab') === contentType;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });

        const saveBtnText = document.getElementById('btn-prefs-save-tab-text');
        const clearBtnText = document.getElementById('btn-prefs-clear-tab-text');
        const clearBtn = document.getElementById('btn-prefs-clear-tab');
        if (saveBtnText) saveBtnText.textContent = `Save ${contentType} Preferences`;
        if (clearBtnText) clearBtnText.textContent = `Reset ${contentType} Preferences`;

        const check = getValidatedProfile(contentType);
        if (clearBtn) {
            clearBtn.style.display = check.status === 'none' ? 'none' : 'inline-flex';
        }
        const statusBanner = document.getElementById('prefs-modal-tab-status');
        if (statusBanner) {
            if (check.status === 'complete') {
                statusBanner.className = 'prefs-modal-status-banner complete';
                statusBanner.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="material-symbols-outlined" style="font-size: 1.15rem;">check_circle</span>
                        <span><strong>${escapeHtml(contentType)} preferences saved!</strong> Your answers will automatically fill when selecting a run.</span>
                    </div>
                `;
            } else if (check.status === 'outdated') {
                const labels = check.outdatedFields.map(f => f.label).join(', ');
                statusBanner.className = 'prefs-modal-status-banner outdated';
                statusBanner.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="material-symbols-outlined" style="font-size: 1.15rem; color: #f59e0b;">error</span>
                        <span><strong>Action Needed:</strong> Questions for ${escapeHtml(contentType)} changed. Please update: <strong>${escapeHtml(labels)}</strong> and click Save.</span>
                    </div>
                `;
            } else {
                statusBanner.className = 'prefs-modal-status-banner';
                statusBanner.innerHTML = `
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="material-symbols-outlined" style="font-size: 1.15rem; color: var(--accent-purple);">info</span>
                        <span>No saved preferences for <strong>${escapeHtml(contentType)}</strong> yet. Configure your defaults below and click Save.</span>
                    </div>
                `;
            }
        }

        const editor = document.getElementById('prefs-modal-editor');
        if (!editor) return;

        const progOptions = PROG_OPTIONS[contentType] || PROG_OPTIONS['Chaotic'];
        const partyOptions = getPartyOptionsForContent(contentType);

        let contentSpecificHtml = '';
        if (contentType === 'Chaotic') {
            const createModalJobGroup = (groupId, title, jobs, roleClass) => `
                <div class="dynamic-jobs-box" data-role-group="${groupId}" data-pref-field="${groupId}">
                    <div class="jobs-role-title">${escapeHtml(title)}</div>
                    <div class="quick-toggle-actions">
                        <button type="button" class="btn-mini-toggle" data-prefs-toggle-group="${groupId}" data-toggle-state="true">Select All</button>
                        <button type="button" class="btn-mini-toggle" data-prefs-toggle-group="${groupId}" data-toggle-state="false">Clear</button>
                    </div>
                    <div class="chips-group" data-prefs-group="${groupId}">
                        ${jobs.map(j => `<button type="button" class="chip-btn ${roleClass}" data-job="${escapeHtml(j)}" aria-pressed="false">${escapeHtml(j)}</button>`).join('')}
                    </div>
                </div>
            `;
            contentSpecificHtml = `
                ${createModalJobGroup('tanks', 'Tanks You Can Play', JOBS_BY_ROLE['Tank'], 'role-tank')}
                ${createModalJobGroup('healers', 'Healers You Can Play', JOBS_BY_ROLE['Healer'], 'role-healer')}
                ${createModalJobGroup('melee_dps', 'Melee DPS You Can Play', JOBS_BY_ROLE['Melee DPS'], 'role-dps')}
                ${createModalJobGroup('magical_dps', 'Magical DPS You Can Play', JOBS_BY_ROLE['Magical DPS'], 'role-dps')}
                ${createModalJobGroup('phys_ranged_dps', 'Physical Ranged You Can Play', JOBS_BY_ROLE['Physical Ranged DPS'], 'role-dps')}
            `;
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            const otherFt = contentType === 'FT:B' ? 'FT:M' : 'FT:B';
            const store = loadSavedPreferencesStore();
            const otherProfile = store.profiles[otherFt];
            const hasOtherLeveled = otherProfile && Array.isArray(otherProfile.phantom_jobs_lvl) && otherProfile.phantom_jobs_lvl.length > 0;

            contentSpecificHtml = `
                <div class="phantom-jobs-dual-grid">
                    <div class="dynamic-jobs-box" data-pref-field="phantom_jobs_exp">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">auto_fix_high</span> Phantom Jobs Experience (${escapeHtml(contentType)})
                        </div>
                        <div class="form-hint" style="margin-bottom: 0.75rem;">Select the phantom jobs you have previously played in ${escapeHtml(contentType)} and feel experienced on.</div>
                        <div class="quick-toggle-actions">
                            <button type="button" class="btn-mini-toggle" data-prefs-toggle-target="prefs-chips-phantom-exp" data-toggle-state="true">Select All</button>
                            <button type="button" class="btn-mini-toggle" data-prefs-toggle-target="prefs-chips-phantom-exp" data-toggle-state="false">Clear</button>
                        </div>
                        <div class="chips-group" id="prefs-chips-phantom-exp">
                            ${PHANTOM_JOBS.map(j => `<button type="button" class="chip-btn" data-job="${escapeHtml(j)}" aria-pressed="false">${escapeHtml(j)}</button>`).join('')}
                        </div>
                    </div>

                    <div class="dynamic-jobs-box" data-pref-field="phantom_jobs_lvl">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">military_tech</span> Phantom Jobs Fully Leveled
                        </div>
                        <div class="form-hint" style="margin-bottom: 0.75rem;">You are required to have at least 6 phantom jobs leveled.</div>
                        <div class="quick-toggle-actions">
                            <button type="button" class="btn-mini-toggle" data-prefs-toggle-target="prefs-chips-phantom-lvl" data-toggle-state="true">Select All</button>
                            <button type="button" class="btn-mini-toggle" data-prefs-toggle-target="prefs-chips-phantom-lvl" data-toggle-state="false">Clear</button>
                            ${hasOtherLeveled ? `<button type="button" class="btn-mini-toggle" id="btn-prefs-copy-other-ft" style="color: var(--accent-purple); border-color: rgba(178, 145, 247, 0.4);">Copy Leveled from ${escapeHtml(otherFt)}</button>` : ''}
                        </div>
                        <div class="chips-group" id="prefs-chips-phantom-lvl">
                            ${PHANTOM_JOBS.map(j => `<button type="button" class="chip-btn" data-job="${escapeHtml(j)}" aria-pressed="false">${escapeHtml(j)}</button>`).join('')}
                        </div>
                    </div>
                </div>
            `;
        } else if (contentType === 'BA') {
            contentSpecificHtml = `
                <div class="dynamic-jobs-box">
                    <div class="form-group" data-pref-field="logos_actions_exp" style="margin-bottom: 1.25rem;">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">magic_button</span> Logos Actions Experience
                        </div>
                        <div class="chips-group" id="prefs-chips-logos-exp">
                            ${BA_LOGOS_ACTIONS.map(a => `<button type="button" class="chip-btn" data-action="${escapeHtml(a)}" aria-pressed="false">${escapeHtml(a)}</button>`).join('')}
                        </div>
                    </div>
                    <div class="form-group" data-pref-field="logos_try_new" style="margin-bottom: 0;">
                        <label class="form-label" for="prefs-input-logos-try">Would you like to try any new special Logos Actions?</label>
                        <select id="prefs-input-logos-try" class="input-select" style="max-width: 200px;">
                            <option value="No">No</option>
                            <option value="Yes">Yes</option>
                        </select>
                    </div>
                </div>
            `;
        } else if (contentType === 'DRS') {
            contentSpecificHtml = `
                <div class="dynamic-jobs-box">
                    <div class="form-group" data-pref-field="lost_actions_exp" style="margin-bottom: 1.25rem;">
                        <div class="jobs-role-title">
                            <span class="material-symbols-outlined">magic_button</span> Lost Actions Experience
                        </div>
                        <div class="chips-group" id="prefs-chips-lost-exp">
                            ${DRS_LOST_ACTIONS.map(a => `<button type="button" class="chip-btn" data-action="${escapeHtml(a)}" aria-pressed="false">${escapeHtml(a)}</button>`).join('')}
                        </div>
                    </div>
                    <div class="form-grid-2" style="margin-bottom: 0;">
                        <div class="form-group" data-pref-field="lost_try_new" style="margin-bottom: 0;">
                            <label class="form-label" for="prefs-input-lost-try">Would you like to try any new special Lost Actions?</label>
                            <select id="prefs-input-lost-try" class="input-select">
                                <option value="No">No</option>
                                <option value="Yes">Yes</option>
                            </select>
                        </div>
                        <div class="form-group" data-pref-field="duel" style="margin-bottom: 0;">
                            <label class="form-label" for="prefs-input-drs-duel">Would you like to do the Duel?</label>
                            <select id="prefs-input-drs-duel" class="input-select">
                                ${DRS_DUEL_OPTIONS.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
                            </select>
                            <div class="form-hint">Optional 1v1 encounter. Winning grants a strong 2-hour buff, but dying locks you out of the rest of the run.</div>
                        </div>
                    </div>
                </div>
            `;
        }

        editor.innerHTML = `
            <div class="form-group" data-pref-field="preferred_role">
                <label class="form-label">What is your preferred role?</label>
                <div class="chips-group" id="prefs-preferred-role-chips">
                    ${ALL_ROLES.map(r => `<button type="button" class="chip-btn ${r.class} ${r.id === 'Any' ? 'selected' : ''}" data-role="${r.id}" aria-pressed="${r.id === 'Any' ? 'true' : 'false'}">${r.label}</button>`).join('')}
                </div>
            </div>

            <div class="form-group" data-pref-field="playable_roles">
                <label class="form-label">What roles can you play?</label>
                <div class="chips-group" id="prefs-playable-roles-chips">
                    ${ALL_ROLES.map(r => `<button type="button" class="chip-btn ${r.class}" data-role="${r.id}" aria-pressed="false">${r.label}</button>`).join('')}
                </div>
                ${contentType === 'Chaotic' ? `<div class="form-hint">Selecting a role reveals only the jobs associated with that role below.</div>` : ''}
            </div>

            ${contentSpecificHtml}

            <div class="form-grid-2" style="margin-top: 1.25rem; margin-bottom: 0.25rem;">
                <div class="form-group" data-pref-field="prog_point" style="margin-bottom: 0;">
                    <label class="form-label" for="prefs-input-prog-point">Furthest Progression Point</label>
                    <select id="prefs-input-prog-point" class="input-select">
                        <option value="" disabled selected>Select your progression point...</option>
                        ${progOptions.map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join('')}
                    </select>
                </div>

                <div class="form-group" data-pref-field="party_preference" style="margin-bottom: 0;">
                    <label class="form-label">Party Preference</label>
                    <div class="chips-group" id="prefs-party-pref-chips">
                        ${partyOptions.map(o => `<button type="button" class="chip-btn ${o.value === 'Any' ? 'selected' : ''}" data-party="${escapeHtml(o.value)}" aria-pressed="${o.value === 'Any' ? 'true' : 'false'}">${escapeHtml(o.label)}</button>`).join('')}
                    </div>
                    <div class="form-hint">Choose Any Party or select multiple parties.</div>
                </div>
            </div>
        `;

        // Attach interactive handlers inside modal editor
        const prefRoleContainer = document.getElementById('prefs-preferred-role-chips');
        const playableContainer = document.getElementById('prefs-playable-roles-chips');

        if (prefRoleContainer) {
            prefRoleContainer.querySelectorAll('.chip-btn').forEach(btn => {
                btn.onclick = () => {
                    prefRoleContainer.querySelectorAll('.chip-btn').forEach(b => setChipSelected(b, false));
                    setChipSelected(btn, true);
                    const roleId = btn.getAttribute('data-role');
                    if (playableContainer && roleId) {
                        playableContainer.querySelectorAll('.chip-btn[data-auto-preferred="true"]').forEach(b => {
                            b.removeAttribute('data-auto-preferred');
                            setChipSelected(b, false);
                        });
                        if (roleId !== 'Any') {
                            const matchBtn = playableContainer.querySelector(`.chip-btn[data-role="${roleId}"]`);
                            if (matchBtn && !matchBtn.classList.contains('selected')) {
                                setChipSelected(matchBtn, true);
                                matchBtn.setAttribute('data-auto-preferred', 'true');
                            }
                        }
                        syncPrefsModalChaoticVisibility();
                    }
                };
            });
        }

        if (playableContainer) {
            playableContainer.querySelectorAll('.chip-btn').forEach(btn => {
                btn.onclick = () => {
                    btn.removeAttribute('data-auto-preferred');
                    if (typeof _u.syncAnyRoleChips === 'function') {
                        _u.syncAnyRoleChips(playableContainer, btn);
                    } else {
                        toggleChipSelected(btn);
                    }
                    syncPrefsModalChaoticVisibility();
                };
            });
        }

        const partyContainer = document.getElementById('prefs-party-pref-chips');
        if (partyContainer) {
            partyContainer.querySelectorAll('.chip-btn').forEach(btn => {
                btn.onclick = () => {
                    const partyVal = btn.getAttribute('data-party');
                    const anyBtn = partyContainer.querySelector('[data-party="Any"]');
                    const specificBtns = Array.from(partyContainer.querySelectorAll('.chip-btn:not([data-party="Any"])'));
                    if (partyVal === 'Any') {
                        if (anyBtn) setChipSelected(anyBtn, true);
                        specificBtns.forEach(b => setChipSelected(b, false));
                    } else {
                        toggleChipSelected(btn);
                        const anySpecificSelected = specificBtns.some(b => b.classList.contains('selected'));
                        if (anyBtn) setChipSelected(anyBtn, !anySpecificSelected);
                    }
                };
            });
        }

        if (contentType === 'Chaotic') {
            editor.querySelectorAll('.dynamic-jobs-box .chips-group .chip-btn').forEach(btn => {
                btn.onclick = () => toggleChipSelected(btn);
            });
            editor.querySelectorAll('.btn-mini-toggle[data-prefs-toggle-group]').forEach(btn => {
                btn.onclick = () => {
                    const groupId = btn.getAttribute('data-prefs-toggle-group');
                    const state = btn.getAttribute('data-toggle-state') === 'true';
                    editor.querySelectorAll(`.chips-group[data-prefs-group="${groupId}"] .chip-btn`).forEach(b => {
                        if (state && b.style.display === 'none') {
                            setChipSelected(b, false);
                            return;
                        }
                        setChipSelected(b, state);
                    });
                };
            });
            syncPrefsModalChaoticVisibility();
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            editor.querySelectorAll('#prefs-chips-phantom-exp .chip-btn, #prefs-chips-phantom-lvl .chip-btn').forEach(btn => {
                btn.onclick = () => toggleChipSelected(btn);
            });
            editor.querySelectorAll('.btn-mini-toggle[data-prefs-toggle-target]').forEach(btn => {
                btn.onclick = () => {
                    const targetId = btn.getAttribute('data-prefs-toggle-target');
                    const state = btn.getAttribute('data-toggle-state') === 'true';
                    if (targetId === 'prefs-chips-phantom-exp' && state) {
                        openPhantomExpWarningModal('modal');
                        return;
                    }
                    editor.querySelectorAll(`#${targetId} .chip-btn`).forEach(b => {
                        setChipSelected(b, state);
                    });
                };
            });
            const copyFtBtn = document.getElementById('btn-prefs-copy-other-ft');
            if (copyFtBtn) {
                copyFtBtn.onclick = () => {
                    const otherFt = contentType === 'FT:B' ? 'FT:M' : 'FT:B';
                    const store = loadSavedPreferencesStore();
                    const otherLvl = (store.profiles[otherFt] && Array.isArray(store.profiles[otherFt].phantom_jobs_lvl))
                        ? store.profiles[otherFt].phantom_jobs_lvl
                        : [];
                    editor.querySelectorAll('#prefs-chips-phantom-lvl .chip-btn').forEach(b => {
                        setChipSelected(b, otherLvl.includes(b.getAttribute('data-job')));
                    });
                    showPrefsModalAlert(`Copied ${otherLvl.length} leveled Phantom Jobs from ${otherFt}.`, 'info');
                };
            }
        } else if (contentType === 'BA') {
            editor.querySelectorAll('#prefs-chips-logos-exp .chip-btn').forEach(b => {
                b.onclick = () => toggleChipSelected(b);
            });
        } else if (contentType === 'DRS') {
            editor.querySelectorAll('#prefs-chips-lost-exp .chip-btn').forEach(b => {
                b.onclick = () => toggleChipSelected(b);
            });
        }

        // Pre-populate if saved profile exists
        if (check.sanitized) {
            const p = check.sanitized;
            if (prefRoleContainer && p.preferred_role) {
                prefRoleContainer.querySelectorAll('.chip-btn').forEach(b => {
                    setChipSelected(b, b.getAttribute('data-role') === p.preferred_role);
                });
            }
            if (playableContainer && Array.isArray(p.playable_roles)) {
                playableContainer.querySelectorAll('.chip-btn').forEach(b => {
                    setChipSelected(b, p.playable_roles.includes(b.getAttribute('data-role')));
                });
            }
            const progSelect = document.getElementById('prefs-input-prog-point');
            if (progSelect) progSelect.value = p.prog_point || '';

            if (partyContainer && p.party_preference) {
                const parts = p.party_preference.split(',').map(s => s.trim()).filter(Boolean);
                partyContainer.querySelectorAll('.chip-btn').forEach(b => {
                    setChipSelected(b, parts.includes(b.getAttribute('data-party')));
                });
            }

            if (contentType === 'Chaotic') {
                syncPrefsModalChaoticVisibility();
                ['tanks', 'healers', 'melee_dps', 'magical_dps', 'phys_ranged_dps'].forEach(group => {
                    const jobs = Array.isArray(p[group]) ? p[group] : [];
                    editor.querySelectorAll(`.chips-group[data-prefs-group="${group}"] .chip-btn`).forEach(b => {
                        setChipSelected(b, jobs.includes(b.getAttribute('data-job')));
                    });
                });
            } else if (contentType === 'FT:B' || contentType === 'FT:M') {
                const expJobs = Array.isArray(p.phantom_jobs_exp) ? p.phantom_jobs_exp : [];
                const lvlJobs = Array.isArray(p.phantom_jobs_lvl) ? p.phantom_jobs_lvl : [];
                editor.querySelectorAll('#prefs-chips-phantom-exp .chip-btn').forEach(b => {
                    setChipSelected(b, expJobs.includes(b.getAttribute('data-job')));
                });
                editor.querySelectorAll('#prefs-chips-phantom-lvl .chip-btn').forEach(b => {
                    setChipSelected(b, lvlJobs.includes(b.getAttribute('data-job')));
                });
            } else if (contentType === 'BA') {
                const logosExp = Array.isArray(p.logos_actions_exp) ? p.logos_actions_exp : [];
                editor.querySelectorAll('#prefs-chips-logos-exp .chip-btn').forEach(b => {
                    setChipSelected(b, logosExp.includes(b.getAttribute('data-action')));
                });
                const tryEl = document.getElementById('prefs-input-logos-try');
                if (tryEl && p.logos_try_new) tryEl.value = p.logos_try_new;
            } else if (contentType === 'DRS') {
                const lostExp = Array.isArray(p.lost_actions_exp) ? p.lost_actions_exp : [];
                editor.querySelectorAll('#prefs-chips-lost-exp .chip-btn').forEach(b => {
                    setChipSelected(b, lostExp.includes(b.getAttribute('data-action')));
                });
                const tryEl = document.getElementById('prefs-input-lost-try');
                if (tryEl && p.lost_try_new) tryEl.value = p.lost_try_new;
                const duelEl = document.getElementById('prefs-input-drs-duel');
                if (duelEl && p.duel) duelEl.value = p.duel;
            }

            if (check.status === 'outdated') {
                highlightOutdatedFieldsInContainer(editor, check.outdatedFields);
            }
        }

        prefsModalInitialSnapshot = getPrefsModalStateSnapshot();
    }

    function saveCurrentPrefsModalTab() {
        const contentType = activePrefsTab;
        const editor = document.getElementById('prefs-modal-editor');
        if (!editor) return;

        const prefRoleBtn = editor.querySelector('#prefs-preferred-role-chips .chip-btn.selected');
        if (!prefRoleBtn) {
            showPrefsModalAlert('Please select your preferred role.', 'error');
            return;
        }
        const preferredRole = prefRoleBtn.getAttribute('data-role');

        const playableRoles = Array.from(editor.querySelectorAll('#prefs-playable-roles-chips .chip-btn.selected'))
            .map(b => b.getAttribute('data-role'));
        if (playableRoles.length === 0) {
            showPrefsModalAlert('Please select at least one playable role.', 'error');
            return;
        }

        const progSelect = document.getElementById('prefs-input-prog-point');
        const progPoint = progSelect ? progSelect.value : '';
        if (!progPoint) {
            showPrefsModalAlert('Please select your furthest progression point.', 'error');
            if (progSelect) progSelect.focus();
            return;
        }

        const partyContainer = document.getElementById('prefs-party-pref-chips');
        let partyPref = 'Any';
        if (partyContainer) {
            const anyBtn = partyContainer.querySelector('[data-party="Any"]');
            if (!anyBtn || !anyBtn.classList.contains('selected')) {
                const selectedParties = Array.from(partyContainer.querySelectorAll('.chip-btn.selected:not([data-party="Any"])'))
                    .map(b => b.getAttribute('data-party'));
                partyPref = selectedParties.length > 0 ? selectedParties.join(', ') : 'Any';
            }
        }

        const profile = {
            schema_version: CONTENT_SCHEMA_VERSIONS[contentType] || 1,
            preferred_role: preferredRole,
            playable_roles: playableRoles,
            prog_point: progPoint,
            party_preference: partyPref
        };

        if (contentType === 'Chaotic') {
            const getJobs = (group) => Array.from(editor.querySelectorAll(`.chips-group[data-prefs-group="${group}"] .chip-btn.selected`))
                .filter(b => b.style.display !== 'none')
                .map(b => b.getAttribute('data-job'));
            profile.tanks = (playableRoles.includes('Tank') || playableRoles.includes('Any')) ? getJobs('tanks') : [];
            profile.healers = (playableRoles.includes('Regen Healer') || playableRoles.includes('Shield Healer') || playableRoles.includes('Any')) ? getJobs('healers') : [];
            profile.melee_dps = (playableRoles.includes('Melee DPS') || playableRoles.includes('Any')) ? getJobs('melee_dps') : [];
            profile.magical_dps = (playableRoles.includes('Magical DPS') || playableRoles.includes('Any')) ? getJobs('magical_dps') : [];
            profile.phys_ranged_dps = (playableRoles.includes('Physical Ranged DPS') || playableRoles.includes('Any')) ? getJobs('phys_ranged_dps') : [];

            if ((playableRoles.includes('Tank') || playableRoles.includes('Any')) && profile.tanks.length === 0) {
                showPrefsModalAlert('Please select at least one job you can play for Tanks.', 'error');
                return;
            }
            if ((playableRoles.includes('Regen Healer') || playableRoles.includes('Shield Healer') || playableRoles.includes('Any')) && profile.healers.length === 0) {
                showPrefsModalAlert('Please select at least one job you can play for Healers.', 'error');
                return;
            }
            if ((playableRoles.includes('Melee DPS') || playableRoles.includes('Any')) && profile.melee_dps.length === 0) {
                showPrefsModalAlert('Please select at least one job you can play for Melee DPS.', 'error');
                return;
            }
            if ((playableRoles.includes('Magical DPS') || playableRoles.includes('Any')) && profile.magical_dps.length === 0) {
                showPrefsModalAlert('Please select at least one job you can play for Magical DPS.', 'error');
                return;
            }
            if ((playableRoles.includes('Physical Ranged DPS') || playableRoles.includes('Any')) && profile.phys_ranged_dps.length === 0) {
                showPrefsModalAlert('Please select at least one job you can play for Physical Ranged DPS.', 'error');
                return;
            }
        } else if (contentType === 'FT:B' || contentType === 'FT:M') {
            profile.phantom_jobs_exp = Array.from(editor.querySelectorAll('#prefs-chips-phantom-exp .chip-btn.selected')).map(b => b.getAttribute('data-job'));
            profile.phantom_jobs_lvl = Array.from(editor.querySelectorAll('#prefs-chips-phantom-lvl .chip-btn.selected')).map(b => b.getAttribute('data-job'));
            if (profile.phantom_jobs_lvl.length < 6) {
                showPrefsModalAlert('You are required to have at least 6 phantom jobs leveled.', 'error');
                return;
            }
        } else if (contentType === 'BA') {
            profile.logos_actions_exp = Array.from(editor.querySelectorAll('#prefs-chips-logos-exp .chip-btn.selected')).map(b => b.getAttribute('data-action'));
            const tryEl = document.getElementById('prefs-input-logos-try');
            profile.logos_try_new = tryEl ? tryEl.value : 'No';
        } else if (contentType === 'DRS') {
            profile.lost_actions_exp = Array.from(editor.querySelectorAll('#prefs-chips-lost-exp .chip-btn.selected')).map(b => b.getAttribute('data-action'));
            const tryEl = document.getElementById('prefs-input-lost-try');
            const duelEl = document.getElementById('prefs-input-drs-duel');
            profile.lost_try_new = tryEl ? tryEl.value : 'No';
            profile.duel = duelEl ? duelEl.value : 'No';
        }

        savePreferencesForContent(contentType, profile);
        renderPrefsModalTab(contentType);
        showPrefsModalAlert(`Saved ${contentType} preferences!`, 'success');
        if (typeof window.alnrToast === 'function') {
            window.alnrToast(`Saved ${contentType} preferences`, 'success');
        }

        if (selectedEvent && selectedEvent.content_type === contentType) {
            applySavedPrefsToStep2Form(contentType);
        }
    }

    function clearCurrentPrefsModalTab() {
        const contentType = activePrefsTab;
        if (!window.confirm(`Reset your saved ${contentType} preferences on this device?`)) return;
        clearPreferencesForContent(contentType);
        renderPrefsModalTab(contentType);
        showPrefsModalAlert(`Reset saved preferences for ${contentType}.`, 'info');
        if (typeof window.alnrToast === 'function') {
            window.alnrToast(`Reset ${contentType} preferences`, 'info');
        }
        if (selectedEvent && selectedEvent.content_type === contentType) {
            renderFormInputs();
        }
    }

    // ── Cross-Device Transfer: Share Code & JSON Export/Import ───────────────────

    function encodePrefsShareCode() {
        const store = loadSavedPreferencesStore();
        const keys = Object.keys(store.profiles || {});
        if (keys.length === 0) return null;
        const jsonStr = JSON.stringify({ version: 1, profiles: store.profiles });
        const bytes = new TextEncoder().encode(jsonStr);
        let binary = '';
        bytes.forEach(b => { binary += String.fromCharCode(b); });
        const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return `ALNR1:${b64}`;
    }

    function decodeAndImportPrefsPayload(rawInput) {
        if (!rawInput || typeof rawInput !== 'string') {
            throw new Error('Please provide a valid share code or JSON payload.');
        }
        const trimmed = rawInput.trim();
        let parsed = null;

        if (trimmed.startsWith('ALNR1:')) {
            let b64 = trimmed.slice(6).trim().replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4 !== 0) b64 += '=';
            const binary = atob(b64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            const jsonStr = new TextDecoder().decode(bytes);
            parsed = JSON.parse(jsonStr);
        } else {
            parsed = JSON.parse(trimmed);
        }

        if (!parsed || typeof parsed !== 'object' || typeof parsed.profiles !== 'object' || !parsed.profiles) {
            throw new Error('Invalid preferences format.');
        }

        const store = loadSavedPreferencesStore();
        let importedCount = 0;

        CONTENT_TYPES.forEach(ct => {
            if (parsed.profiles[ct] && typeof parsed.profiles[ct] === 'object') {
                const check = validateSavedProfile(ct, parsed.profiles[ct]);
                if (check.sanitized) {
                    const toSave = Object.assign({}, check.sanitized);
                    // Preserve original schema version if outdated so user gets prompted to review any invalid field
                    if (check.status === 'complete') {
                        toSave.schema_version = CONTENT_SCHEMA_VERSIONS[ct] || 1;
                    }
                    store.profiles[ct] = toSave;
                    importedCount++;
                }
            }
        });

        if (importedCount === 0) {
            throw new Error('No recognized content profiles found in the imported data.');
        }

        writeSavedPreferencesStore(store);
        return importedCount;
    }

    // ── Init on DOM Ready ────────────────────────────────────────────────────────

    document.addEventListener('DOMContentLoaded', async () => {
        // 1. Category Filter Buttons
        document.querySelectorAll('.filter-pill').forEach(pill => {
            pill.onclick = () => {
                document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                activeFilter = pill.getAttribute('data-filter');
                renderEventsGrid();
            };
        });

        // 2. Character limit validation listeners, inline field help popovers & calendar menu
        setupCharacterLimitValidations();
        setupFieldHelpPopovers();
        setupCalendarMenuDropdown();

        // 3. Submit (<form> + button) & Inline Save Preferences buttons
        const detailsForm = document.getElementById('signup-details-form');
        if (detailsForm) {
            detailsForm.addEventListener('submit', (ev) => {
                ev.preventDefault();
                submitSignup();
            });
        }
        const submitBtn = document.getElementById('btn-submit-form');
        if (submitBtn && !detailsForm) {
            submitBtn.onclick = submitSignup;
        }
        const savePrefsInlineBtn = document.getElementById('btn-save-prefs-inline');
        if (savePrefsInlineBtn) {
            savePrefsInlineBtn.onclick = handleSavePrefsInline;
        }

        // 4. Profile page & tab listeners
        const profileLoginBtn = document.getElementById('btn-profile-discord-login');
        if (profileLoginBtn) profileLoginBtn.onclick = initiateDiscordLogin;

        const signOutAllBtn = document.getElementById('btn-profile-signout-all');
        if (signOutAllBtn) {
            signOutAllBtn.onclick = () => {
                if (!window.confirm('Sign out of all devices? This will end your session on every browser you are signed into.')) {
                    return;
                }
                signOut(true).then(() => {
                    if (typeof window.alnrToast === 'function') {
                        window.alnrToast('Signed out of all devices', 'info');
                    }
                });
            };
        }

        document.querySelectorAll('#profile-top-tabs [data-profile-tab]').forEach(tabBtn => {
            tabBtn.onclick = () => {
                const targetTab = tabBtn.getAttribute('data-profile-tab');
                if (!targetTab || targetTab === activeProfileTab) return;
                switchProfileTab(targetTab);
            };
        });

        document.querySelectorAll('#prefs-content-tabs .prefs-tab-btn').forEach(tabBtn => {
            tabBtn.onclick = () => {
                const tab = tabBtn.getAttribute('data-pref-tab');
                if (!tab || tab === activePrefsTab) return;
                if (hasUnsavedPrefsModalChanges()) {
                    if (!window.confirm(`You have unsaved changes for ${activePrefsTab}. Switch to ${tab} without saving?`)) {
                        return;
                    }
                }
                renderPrefsModalTab(tab);
            };
        });

        const prefsSaveTabBtn = document.getElementById('btn-prefs-save-tab');
        const prefsClearTabBtn = document.getElementById('btn-prefs-clear-tab');
        if (prefsSaveTabBtn) prefsSaveTabBtn.onclick = saveCurrentPrefsModalTab;
        if (prefsClearTabBtn) prefsClearTabBtn.onclick = clearCurrentPrefsModalTab;

        // Share code & JSON Export/Import listeners
        const copyShareBtn = document.getElementById('btn-copy-share-code');
        const applyShareBtn = document.getElementById('btn-apply-share-code');
        const shareInput = document.getElementById('input-prefs-share-code');
        const exportJsonBtn = document.getElementById('btn-export-prefs-json');
        const importJsonBtn = document.getElementById('btn-import-prefs-json');
        const importFileInput = document.getElementById('input-import-prefs-file');
        const clearAllPrefsBtn = document.getElementById('btn-clear-all-prefs');

        if (copyShareBtn) {
            copyShareBtn.onclick = async () => {
                const code = encodePrefsShareCode();
                if (!code) {
                    showPrefsModalAlert('No saved preferences to export yet. Save at least one content tab first.', 'error');
                    return;
                }
                if (shareInput) shareInput.value = code;
                try {
                    await navigator.clipboard.writeText(code);
                    showPrefsModalAlert('Share code copied to clipboard! Paste it on your other device.', 'success');
                } catch (e) {
                    showPrefsModalAlert('Share code generated in the box above - copy it to use on another device.', 'info');
                }
            };
        }

        if (applyShareBtn) {
            applyShareBtn.onclick = () => {
                const val = shareInput ? shareInput.value.trim() : '';
                if (!val) {
                    showPrefsModalAlert('Please paste an ALNR1:... share code into the box first.', 'error');
                    return;
                }
                try {
                    const count = decodeAndImportPrefsPayload(val);
                    renderPrefsModalTab(activePrefsTab);
                    if (selectedEvent) applySavedPrefsToStep2Form(selectedEvent.content_type);
                    showPrefsModalAlert(`Successfully imported preferences for ${count} content type(s)!`, 'success');
                } catch (err) {
                    showPrefsModalAlert(`Import failed: ${err.message}`, 'error');
                }
            };
        }

        if (exportJsonBtn) {
            exportJsonBtn.onclick = () => {
                const store = loadSavedPreferencesStore();
                if (Object.keys(store.profiles || {}).length === 0) {
                    showPrefsModalAlert('No saved preferences to export yet. Save at least one content tab first.', 'error');
                    return;
                }
                const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'alnr-signup-preferences.json';
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
                showPrefsModalAlert('Downloaded alnr-signup-preferences.json.', 'success');
            };
        }

        if (importJsonBtn && importFileInput) {
            importJsonBtn.onclick = () => importFileInput.click();
            importFileInput.onchange = (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    try {
                        const count = decodeAndImportPrefsPayload(String(reader.result || ''));
                        renderPrefsModalTab(activePrefsTab);
                        if (selectedEvent) applySavedPrefsToStep2Form(selectedEvent.content_type);
                        showPrefsModalAlert(`Successfully imported preferences for ${count} content type(s) from file!`, 'success');
                    } catch (err) {
                        showPrefsModalAlert(`JSON file import failed: ${err.message}`, 'error');
                    } finally {
                        importFileInput.value = '';
                    }
                };
                reader.readAsText(file);
            };
        }

        if (clearAllPrefsBtn) {
            clearAllPrefsBtn.onclick = () => {
                if (!window.confirm('Are you sure you want to delete all saved signup preferences on this device?')) return;
                clearAllSavedPreferences();
                if (shareInput) shareInput.value = '';
                renderPrefsModalTab(activePrefsTab);
                if (selectedEvent) renderFormInputs();
                showPrefsModalAlert('All saved preferences have been cleared from this device.', 'info');
            };
        }

        // 5. Application modal close listeners
        const modalBackdrop = document.getElementById('application-modal-backdrop');
        const modalCloseBtn = document.getElementById('modal-close-btn');
        const modalDismissBtn = document.getElementById('modal-dismiss-btn');
        if (modalCloseBtn) modalCloseBtn.onclick = closeApplicationModal;
        if (modalDismissBtn) modalDismissBtn.onclick = closeApplicationModal;
        if (modalBackdrop) {
            modalBackdrop.onclick = (e) => {
                if (e.target === modalBackdrop) closeApplicationModal();
            };
        }

        // 6. Phantom Job Experience warning modal listeners
        const phantomWarningBackdrop = document.getElementById('phantom-exp-warning-backdrop');
        const phantomWarningCloseBtn = document.getElementById('phantom-warning-close-btn');
        const phantomWarningCancelBtn = document.getElementById('phantom-warning-cancel-btn');
        const phantomWarningConfirmBtn = document.getElementById('phantom-warning-confirm-btn');
        if (phantomWarningCloseBtn) phantomWarningCloseBtn.onclick = closePhantomExpWarningModal;
        if (phantomWarningCancelBtn) phantomWarningCancelBtn.onclick = closePhantomExpWarningModal;
        if (phantomWarningConfirmBtn) phantomWarningConfirmBtn.onclick = confirmPhantomExpSelectAll;
        if (phantomWarningBackdrop) {
            phantomWarningBackdrop.onclick = (e) => {
                if (e.target === phantomWarningBackdrop) closePhantomExpWarningModal();
            };
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const phantomBackdrop = document.getElementById('phantom-exp-warning-backdrop');
                if (phantomBackdrop && phantomBackdrop.style.display !== 'none') {
                    closePhantomExpWarningModal();
                    return;
                }
                closeApplicationModal();
            }
        });

        // 8. Fetch public events in parallel with auth check to cut startup waterfall
        const eventsPromise = loadEvents();

        await handleAuthCodeIfPresent();
        if (!currentUser) {
            await verifyExistingSession();
        }
        const bootLoading = document.getElementById('profile-boot-loading');
        if (bootLoading) bootLoading.style.display = 'none';

        // Kick off /api/public/signups/my immediately in parallel with eventsPromise
        let preFetchMySignupsPromise = null;
        if (currentUser) {
            preFetchMySignupsPromise = fetch(`${getApiUrl()}/api/public/signups/my`, { credentials: 'include' })
                .then(r => (r.ok ? r.json().then(d => d.signups || []) : null))
                .catch(() => null);
        }

        renderAuthBanner();
        updatePrefsCogBadge();

        if (IS_PROFILE_PAGE) {
            const urlParams = new URLSearchParams(window.location.search);
            const initTab = urlParams.get('tab') || 'signups';
            const initRaid = urlParams.get('raid') || null;
            if (currentUser) {
                activeProfileTab = '';
                switchProfileTab(initTab, initRaid);
                if (initTab !== 'stats') {
                    loadMyRunStats(false);
                }
            }
        }

        await eventsPromise;
        const preFetched = preFetchMySignupsPromise ? await preFetchMySignupsPromise : null;
        await loadMySignups(Array.isArray(preFetched) ? preFetched : undefined);
    });
})();
