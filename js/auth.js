
    // ═══════════════════════════════════════════════════
    // AUTH SYSTEM
    // ═══════════════════════════════════════════════════
    function showAuth() { show('auth-screen'); buildModeBadge(); }
    function buildModeBadge() {
      const b = id('si-mode-bar'); if (!b) return;
      if (demoMode) {
        b.innerHTML = `<div class="mode-bar demo"><span class="dot" style="background:#f59e0b"></span>Running in Demo Mode (Offline)</div>`;
      } else {
        b.innerHTML = `<div class="mode-bar live"><span class="dot"></span>Connected to PathfinderApp database</div>`;
      }
    }

    // ═══════════════════════════════════════════════════
    // AUTH TABS & ROLE SELECTION
    // ═══════════════════════════════════════════════════
    function authTab(t) {
      id('form-si').style.display = t === 'si' ? 'block' : 'none';
      id('form-su').style.display = t === 'su' ? 'block' : 'none';
      id('at-si').className = 'auth-tab' + (t === 'si' ? ' a' : '');
      id('at-su').className = 'auth-tab' + (t === 'su' ? ' a' : '');
    }
    function pickRole(r) {
      if (r === 'instructor' || r === 'director') {
        const code = prompt('Enter authorized code to select this role:');
        if (code !== '3456') {
          alert('Invalid code. You cannot select this role.');
          return;
        }
      }
      selRole = r;
      ['student', 'instructor', 'director'].forEach(x => { const el = id('rb-' + x); if (el) el.classList.remove('s'); });
      const rb = id('rb-' + r); if (rb) rb.classList.add('s');
      const dirSub = id('dir-subrole'); if (dirSub) dirSub.style.display = r === 'director' ? 'block' : 'none';
      const clsPick = id('cls-picker'); if (clsPick) clsPick.style.display = (r === 'student' || r === 'instructor') ? 'block' : 'none';
      const slotPick = id('slot-picker'); if (slotPick) slotPick.style.display = r === 'instructor' ? 'block' : 'none';
      const instrField = id('instructor-name-field'); if (instrField) instrField.style.display = (r === 'instructor') ? 'block' : 'none';
      const userField = id('username-field'); if (userField) userField.style.display = (r === 'student') ? 'block' : 'none';
      const dirField = id('director-name-field'); if (dirField) dirField.style.display = (r === 'director') ? 'block' : 'none';
      const emailField = id('email-field'); if (emailField) emailField.style.display = (r === 'instructor') ? 'none' : 'block';
      if (!window._isOnboardingSetup && typeof filterDropdownsByAllowedNames === 'function') {
        filterDropdownsByAllowedNames(window._allowedNamesCache || []);
      }
    }
    function pickDirType(t) {
      selDirType = t;
      ['director-main', 'deputy'].forEach(x => id('rb-' + x)?.classList.remove('s'));
      id('rb-' + t)?.classList.add('s');
    }
    function pickSlot(s) {
      selSlot = s;
      ['slot1', 'slot2'].forEach(x => id('rb-' + x)?.classList.remove('s'));
      id('rb-' + s)?.classList.add('s');
    }
    function buildClsGrid() {
      const g = id('cls-grid'); if (!g) return;
      g.innerHTML = CLASSES.map(c => `<div class="c-btn" id="cb-${c.id}" onclick="pickCls('${c.id}')"><span style="font-size:18px;display:block;margin-bottom:3px">${c.e}</span><strong>${c.n}</strong></div>`).join('');
    }
    function pickCls(cid) {
      selClass = cid;
      document.querySelectorAll('.c-btn').forEach(b => b.classList.remove('s'));
      id('cb-' + cid)?.classList.add('s');
      id('mg-note').style.display = cid === 'masterguide' ? 'flex' : 'none';
      if (!window._isOnboardingSetup && typeof filterDropdownsByAllowedNames === 'function') {
        filterDropdownsByAllowedNames(window._allowedNamesCache || []);
      }
    }

    // ═══════════════════════════════════════════════════
    // SIGN IN / SIGN UP
    // ═══════════════════════════════════════════════════
    async function doSignIn() {
      let username = id('si-username').value.trim();
      setErr('si-err', '');
      
      if (!selRole) { setErr('si-err', 'Please select your role.'); return; }
      
      if (selRole === 'instructor') {
        const instr = id('si-instructor').value;
        if (!instr) { setErr('si-err', 'Please select your name.'); return; }
        username = instr;
      } else if (selRole === 'director') {
        const dirName = id('si-director').value;
        if (!dirName) { setErr('si-err', 'Please select your name.'); return; }
        username = dirName;
      }
      
      if (!username) { setErr('si-err', 'Please enter your name or select one from the list.'); return; }
      if (selRole === 'director' && !selDirType) { setErr('si-err', 'Please select Director or Deputy Director.'); return; }
      if ((selRole === 'student' || selRole === 'instructor') && !selClass) { setErr('si-err', 'Please select your class.'); return; }
      if (selRole === 'instructor' && !selSlot) { setErr('si-err', 'Please select Instructor 1 or Instructor 2.'); return; }

      if (Array.isArray(window._allowedAccounts) && window._allowedAccounts.length > 0) {
        const setupAcc = window._allowedAccounts.find(a => a && a.name && a.name.trim().toLowerCase() === username.toLowerCase());
        if (setupAcc) {
          if (setupAcc.role && setupAcc.role !== selRole) {
            setErr('si-err', 'This name is already registered as a ' + setupAcc.role + '.');
            return;
          }
          if ((selRole === 'student' || selRole === 'instructor') && setupAcc.classId && setupAcc.classId !== selClass) {
            const pCls = CLASSES.find(c => c.id === setupAcc.classId);
            const clsName = pCls ? pCls.n : setupAcc.classId;
            setErr('si-err', 'This name is already registered in the ' + clsName + ' class.');
            return;
          }
          if (selRole === 'instructor' && setupAcc.slot && setupAcc.slot !== selSlot) {
            setErr('si-err', 'You are registered as Instructor ' + (setupAcc.slot === 'slot1' ? '1' : '2') + '. Please select your correct position.');
            return;
          }
        }
      }

      load('Signing in...');
      // Look up user by email key in DB
      const usernameKey = san(username);
      let p = await dbGet('accounts/' + usernameKey);
      
      if (!p) {
        // Check if instructor slot is already taken by someone else
        if (selRole === 'instructor') {
          const allAcc = await dbGet('accounts') || {};
          const slotTaken = Object.values(allAcc).some(a =>
            a.role === 'instructor' &&
            san(a.clubName || 'Oasis Pathfinder Club') === san('Oasis Pathfinder Club') &&
            a.classId === selClass &&
            a.slot === selSlot
          );
          if (slotTaken) {
            hideLoad();
            setErr('si-err', 'Instructor ' + (selSlot === 'slot1' ? '1' : '2') + ' is already filled for this class.');
            return;
          }
        }
        
        // Auto-create account if not found
        p = {
          name: username,
          email: username,
          role: selRole,
          dirType: selRole === 'director' ? selDirType : '',
          classId: selClass || 'all',
          slot: selRole === 'instructor' ? selSlot : '',
          clubName: 'Oasis Pathfinder Club',
          setupDone: 'yes',
          createdAt: Date.now()
        };
        await dbSet('accounts/' + usernameKey, p);
      } else {
        // Prevent duplicate creation/signing into wrong role or class
        if (p.role && p.role !== selRole) {
          hideLoad();
          setErr('si-err', 'This name is already registered as a ' + p.role + '.');
          return;
        }
        if ((selRole === 'student' || selRole === 'instructor') && p.classId && p.classId !== selClass) {
          hideLoad();
          const pCls = CLASSES.find(c => c.id === p.classId);
          const clsName = pCls ? pCls.n : p.classId;
          setErr('si-err', 'This name is already registered in the ' + clsName + ' class.');
          return;
        }
        if (selRole === 'instructor') {
          if (p.slot && p.slot !== selSlot) {
            hideLoad();
            setErr('si-err', 'You are registered as Instructor ' + (p.slot === 'slot1' ? '1' : '2') + '. Please select your correct position.');
            return;
          }
          if (!p.slot) {
            const allAcc = await dbGet('accounts') || {};
            const slotTaken = Object.values(allAcc).some(a =>
              a.role === 'instructor' &&
              san(a.clubName || 'Oasis Pathfinder Club') === san(p.clubName || 'Oasis Pathfinder Club') &&
              a.classId === selClass &&
              a.slot === selSlot &&
              san(a.name || '') !== usernameKey
            );
            if (slotTaken) {
              hideLoad();
              setErr('si-err', 'Instructor ' + (selSlot === 'slot1' ? '1' : '2') + ' is already filled for this class.');
              return;
            }
            p.slot = selSlot;
            await dbSet('accounts/' + usernameKey, { slot: selSlot });
          }
        }
        if (selRole === 'director' && !p.dirType && selDirType) {
          p.dirType = selDirType;
          await dbSet('accounts/' + usernameKey, { dirType: selDirType });
        }
      }

      const cls = CLASSES.find(c => c.id === p.classId) || { n: 'All', e: '👔' };
      const name = p.name || 'User';
      cu = { 
        ...p, 
        uid: usernameKey, 
        cn: cls.n, 
        ce: cls.e, 
        ini: name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() 
      };
      clubKey = san(p.clubName || 'default');
      hideLoad(); launch();
    }

    async function doSignUp() {
      const clubName = id('su-club').value.trim();
      const name = id('su-name').value.trim();
      const email = id('su-email').value.trim();
      const pw = id('su-pw').value;
      setErr('su-err', '');
      if (!clubName) { setErr('su-err', 'Please enter your Pathfinder Club name.'); return; }
      if (!name) { setErr('su-err', 'Please enter your name.'); return; }
      if (!email || !pw) { setErr('su-err', 'Please fill email and password.'); return; }
      if (pw.length < 6) { setErr('su-err', 'Password needs at least 6 characters.'); return; }
      if (!selRole) { setErr('su-err', 'Please select your role.'); return; }
      if (selRole === 'director' && !selDirType) { setErr('su-err', 'Please select Director or Deputy Director.'); return; }
      if ((selRole === 'student' || selRole === 'instructor') && !selClass) { setErr('su-err', 'Please select your class.'); return; }

      load('Creating account...');
      const usernameKey = san(username);
      // Check if account already exists
      const existing = await dbGet('accounts/' + usernameKey);
      if (existing) { hideLoad(); setErr('su-err', 'An account with that email already exists. Please sign in.'); return; }
      // Check instructor slot not already taken
      if (selRole === 'instructor') {
        const allAcc = await dbGet('accounts') || {};
        const slotTaken = Object.values(allAcc).some(a =>
          a.role === 'instructor' &&
          san(a.clubName || '') === san(clubName) &&
          a.classId === selClass &&
          a.slot === selSlot
        );
        if (slotTaken) {
          hideLoad();
          const slotName = selSlot === 'slot1' ? 'Instructor 1' : 'Instructor 2';
          setErr('su-err', `${slotName} for this class is already taken. Please choose the other slot or a different class.`);
          return;
        }
      }
      const prof = { 
        name, 
        email, 
        pw: btoa(pw), 
        role: selRole, 
        dirType: selRole === 'director' ? selDirType : '', 
        classId: selClass || 'all', 
        slot: selRole === 'instructor' ? selSlot : '', 
        clubName, 
        createdAt: Date.now() 
      };
      
      const saved = await dbSet('accounts/' + usernameKey, prof);
      if (saved === false) {
        hideLoad();
        setErr('su-err', 'Could not save account. Ensure Cloud Firestore is enabled in your Firebase Console and Rules are set to public for testing.');
        return;
      }
      
      const cls = CLASSES.find(c => c.id === prof.classId) || { n: 'All', e: '🎖' };
      cu = { 
        ...prof, 
        uid: usernameKey, 
        cn: cls.n, 
        ce: cls.e, 
        ini: name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() 
      };
      clubKey = san(clubName);
      hideLoad(); 
      launch();
    }

    function fErr(code) {
      const s = (code || '').toUpperCase();
      if (s.includes('EMAIL_NOT_FOUND') || s.includes('USER_NOT_FOUND')) return 'No account with that email.';
      if (s.includes('INVALID_PASSWORD') || s.includes('WRONG_PASSWORD')) return 'Incorrect password.';
      if (s.includes('EMAIL_EXISTS')) return 'Email already registered — sign in instead.';
      if (s.includes('INVALID_EMAIL')) return 'Invalid email address.';
      if (s.includes('WEAK_PASSWORD')) return 'Password too weak — use at least 6 characters.';
      if (s.includes('NETWORK')) return 'Network error. Check your internet connection.';
      if (s.includes('INVALID_LOGIN_CREDENTIALS') || s.includes('INVALID_CREDENTIAL') || s.includes('INCORRECT')) return 'Email or password is incorrect.';
      return 'Something went wrong. Try again.';
    }

    async function doSignOut() {
      if (confirm('Sign out of PathfinderApp?')) {
        if (msgOff) { clearInterval(msgOff); msgOff = null; }
        localStorage.removeItem('pf-cu');
        localStorage.removeItem('pf-club');
        cu = null;
        resetAuthPickerSelections();
        if (typeof filterDropdownsByAllowedNames === 'function') {
          filterDropdownsByAllowedNames(window._allowedNamesCache || []);
        }
        show('auth-screen');
        id('msg-list').innerHTML = '';
        toast('Signed out.');
      }
    }



    // ═══════════════════════════════════════════════════
    // FIRST-TIME ONBOARDING & DEVICE SETUP
    // ═══════════════════════════════════════════════════
    window._isOnboardingSetup = false;
    window._obTargetCount = 1;
    window._obSelectedNames = [];
    window._obSelectedAccounts = [];
    window._allowedAccounts = [];
    window._obCurrentStep = 1;
    window._originalDropdownOptions = null;

    function getDeviceId() {
      let devId = localStorage.getItem('pf-device-id');
      if (!devId) {
        devId = (typeof crypto !== 'undefined' && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'dev-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem('pf-device-id', devId);
      }
      return devId;
    }

    async function checkDeviceSetup() {
      const devId = getDeviceId();
      try {
        if (!demoMode && typeof dbGet === 'function') {
          const data = await dbGet('devices/' + devId);
          if (data && (data.setupCompleted || data.setupDone === 'yes') && Array.isArray(data.allowedNames)) {
            window._allowedAccounts = Array.isArray(data.allowedAccounts) ? data.allowedAccounts : [];
            localStorage.setItem('pf-device-setup', JSON.stringify(data));
            return data;
          }
          if (!data) {
            await dbSet('devices/' + devId, { setupCompleted: false, setupDone: 'no', updatedAt: Date.now() });
          }
        }
      } catch (e) {
        console.warn('Could not check device setup in Firebase, falling back to local:', e);
      }
      try {
        const local = localStorage.getItem('pf-device-setup');
        if (local) {
          const parsed = JSON.parse(local);
          if (parsed && parsed.setupCompleted && Array.isArray(parsed.allowedNames)) {
            window._allowedAccounts = Array.isArray(parsed.allowedAccounts) ? parsed.allowedAccounts : [];
            return parsed;
          }
        }
      } catch (e) { }
      return { setupCompleted: false, allowedNames: [], allowedAccounts: [] };
    }

    function cacheOriginalDropdowns() {
      if (window._originalDropdownOptions) return;
      window._originalDropdownOptions = {};
      ['si-username', 'si-instructor', 'si-director'].forEach(selId => {
        const sel = id(selId);
        if (!sel) return;
        window._originalDropdownOptions[selId] = Array.from(sel.options).map(opt => ({
          value: opt.value,
          text: opt.textContent
        }));
      });
    }

    function filterDropdownsByAllowedNames(allowedNames) {
      cacheOriginalDropdowns();
      window._allowedNamesCache = Array.isArray(allowedNames) ? allowedNames : [];
      const hasAccounts = Array.isArray(window._allowedAccounts) && window._allowedAccounts.length > 0;
      if (!hasAccounts && window._allowedNamesCache.length === 0) return;

      const allowedSet = new Set(window._allowedNamesCache.map(n => n.trim().toLowerCase()));
      const roleMap = { 'si-username': 'student', 'si-instructor': 'instructor', 'si-director': 'director' };

      ['si-username', 'si-instructor', 'si-director'].forEach(selId => {
        const sel = id(selId);
        const orig = window._originalDropdownOptions[selId];
        if (!sel || !orig) return;
        const targetRole = roleMap[selId];
        sel.innerHTML = '';
        orig.forEach(opt => {
          if (opt.value === '') {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.text;
            sel.appendChild(o);
            return;
          }
          const valLower = opt.value.trim().toLowerCase();
          let isAllowed = false;
          if (hasAccounts) {
            isAllowed = window._allowedAccounts.some(acc => {
              if (!acc || !acc.name) return false;
              if (acc.name.trim().toLowerCase() !== valLower) return false;
              if (acc.role && acc.role !== targetRole) return false;
              return true;
            });
          } else {
            isAllowed = allowedSet.has(valLower);
          }
          if (isAllowed) {
            const o = document.createElement('option');
            o.value = opt.value;
            o.textContent = opt.text;
            sel.appendChild(o);
          }
        });
      });
    }

    function resetDropdownsForSetup() {
      cacheOriginalDropdowns();
      ['si-username', 'si-instructor', 'si-director'].forEach(selId => {
        const sel = id(selId);
        const orig = window._originalDropdownOptions[selId];
        if (!sel || !orig) return;
        sel.innerHTML = '';
        orig.forEach(opt => {
          const o = document.createElement('option');
          o.value = opt.value;
          o.textContent = opt.text;
          sel.appendChild(o);
        });
      });
    }

    function resetAuthPickerSelections() {
      selRole = null;
      selClass = null;
      selSlot = null;
      selDirType = null;
      document.querySelectorAll('.r-btn.s, .c-btn.s').forEach(el => el.classList.remove('s'));
      ['dir-subrole', 'cls-picker', 'slot-picker', 'username-field', 'instructor-name-field', 'director-name-field', 'mg-note'].forEach(f => {
        const el = id(f);
        if (el) el.style.display = 'none';
      });
      ['si-username', 'si-instructor', 'si-director'].forEach(s => {
        const el = id(s);
        if (el) el.value = '';
      });
      setErr('si-err', '');
      setErr('ob-step3-err', '');
    }

    function startOnboarding() {
      window._isOnboardingSetup = true;
      window._obTargetCount = 1;
      window._obSelectedNames = [];
      window._obSelectedAccounts = [];
      window._obCurrentStep = 1;
      resetDropdownsForSetup();
      resetAuthPickerSelections();

      const auth = id('auth-screen');
      if (auth) {
        auth.classList.remove('active');
        auth.style.display = 'none';
      }

      const ob = id('onboarding-screen');
      if (ob) {
        ob.style.display = 'flex';
        ob.classList.add('active');
      }

      ['ob-step-1', 'ob-step-2', 'ob-step-3'].forEach((sId, idx) => {
        const el = id(sId);
        if (!el) return;
        el.classList.remove('ios-zoom-in', 'ios-zoom-out');
        if (idx === 0) {
          el.style.display = 'block';
          el.classList.add('ios-zoom-in');
        } else {
          el.style.display = 'none';
        }
      });
    }

    function obGoToStep(stepNum) {
      const prevEl = id('ob-step-' + window._obCurrentStep);
      const nextEl = id('ob-step-' + stepNum);
      if (!nextEl) return;

      const showNext = () => {
        if (prevEl) {
          prevEl.style.display = 'none';
          prevEl.classList.remove('ios-zoom-out', 'ios-zoom-in');
        }
        if (window._obCurrentStep === 3 && stepNum < 3) {
          obRestorePicker();
        }
        window._obCurrentStep = stepNum;
        if (stepNum === 3) {
          obMountPicker();
          obUpdateProgressUI();
        }
        nextEl.style.display = 'block';
        nextEl.classList.remove('ios-zoom-out');
        void nextEl.offsetWidth;
        nextEl.classList.add('ios-zoom-in');
      };

      if (prevEl && prevEl.style.display !== 'none') {
        prevEl.classList.remove('ios-zoom-in');
        prevEl.classList.add('ios-zoom-out');
        setTimeout(showNext, 220);
      } else {
        showNext();
      }
    }

    function obSubmitCount() {
      const inp = id('ob-count-input');
      setErr('ob-count-err', '');
      const val = parseInt(inp ? inp.value : '0', 10);
      if (isNaN(val) || val < 1) {
        setErr('ob-count-err', 'Please enter at least 1 account.');
        return;
      }
      window._obTargetCount = val;
      window._obSelectedNames = [];
      window._obSelectedAccounts = [];
      obGoToStep(3);
    }

    function obMountPicker() {
      const host = id('ob-picker-host');
      const formSi = id('form-si');
      if (!host || !formSi) return;
      // Move role, dir-subrole, cls-picker, slot-picker, and name fields into ob-picker-host
      const idsToMove = ['dir-subrole', 'cls-picker', 'slot-picker', 'username-field', 'instructor-name-field', 'director-name-field'];
      // Also move the label "I am a..." and .role-row-3
      const roleRow = formSi.querySelector('.role-row-3');
      const roleLbl = roleRow ? roleRow.previousElementSibling : null;
      if (roleLbl && !host.contains(roleLbl)) host.appendChild(roleLbl);
      if (roleRow && !host.contains(roleRow)) host.appendChild(roleRow);
      idsToMove.forEach(elId => {
        const el = id(elId);
        if (el && !host.contains(el)) host.appendChild(el);
      });
    }

    function obRestorePicker() {
      const host = id('ob-picker-host');
      const formSi = id('form-si');
      const siErr = id('si-err');
      if (!host || !formSi || !siErr) return;
      while (host.firstChild) {
        formSi.insertBefore(host.firstChild, siErr);
      }
    }

    function obUpdateProgressUI() {
      const prog = id('ob-progress');
      const chips = id('ob-selected-chips');
      const addBtn = id('ob-add-btn');
      const finBtn = id('ob-finish-btn');
      const count = window._obSelectedNames.length;
      const target = window._obTargetCount;

      if (prog) prog.textContent = 'Selected ' + count + ' of ' + target + ' account' + (target === 1 ? '' : 's');
      if (chips) {
        chips.innerHTML = window._obSelectedNames.map(name =>
          '<span class="ob-chip">' + esc(name) + ' <button type="button" class="ob-chip-rm" onclick="obRemoveAccount(\'' + esc(name).replace(/'/g, "\\'") + '\')">&times;</button></span>'
        ).join('');
      }
      if (addBtn) addBtn.style.display = count >= target ? 'none' : 'block';
      if (finBtn) finBtn.style.display = count >= target ? 'block' : 'none';

      // Disable already-selected names in dropdowns
      const selectedSet = new Set(window._obSelectedNames.map(n => n.toLowerCase()));
      ['si-username', 'si-instructor', 'si-director'].forEach(selId => {
        const sel = id(selId);
        if (!sel) return;
        Array.from(sel.options).forEach(opt => {
          if (opt.value) {
            opt.disabled = selectedSet.has(opt.value.trim().toLowerCase());
          }
        });
      });
    }

    function obAddAccount() {
      setErr('ob-step3-err', '');

      if (!selRole) {
        setErr('ob-step3-err', 'Please select a role first.');
        return;
      }

      if ((selRole === 'student' || selRole === 'instructor') && !selClass) {
        setErr('ob-step3-err', 'Please select a class first.');
        return;
      }

      let name = '';
      if (selRole === 'student') name = id('si-username')?.value.trim() || '';
      else if (selRole === 'instructor') name = id('si-instructor')?.value.trim() || '';
      else if (selRole === 'director') name = id('si-director')?.value.trim() || '';

      if (!name) {
        setErr('ob-step3-err', 'Please select a name from the dropdown.');
        return;
      }

      if (window._obSelectedNames.some(n => n.toLowerCase() === name.toLowerCase())) {
        setErr('ob-step3-err', 'That account is already selected.');
        return;
      }

      if (window._obSelectedNames.length >= window._obTargetCount) {
        setErr('ob-step3-err', 'You have already selected all required accounts.');
        return;
      }

      window._obSelectedNames.push(name);
      window._obSelectedAccounts.push({
        name: name,
        role: selRole,
        classId: (selRole === 'student' || selRole === 'instructor') ? selClass : 'all',
        slot: selRole === 'instructor' ? (selSlot || '') : '',
        dirType: selRole === 'director' ? (selDirType || '') : ''
      });
      // Reset dropdown selection
      if (selRole === 'student' && id('si-username')) id('si-username').value = '';
      if (selRole === 'instructor' && id('si-instructor')) id('si-instructor').value = '';
      if (selRole === 'director' && id('si-director')) id('si-director').value = '';

      obUpdateProgressUI();
    }

    function obRemoveAccount(name) {
      window._obSelectedNames = window._obSelectedNames.filter(n => n !== name);
      window._obSelectedAccounts = window._obSelectedAccounts.filter(a => a.name !== name);
      obUpdateProgressUI();
    }

    async function obFinishSetup() {
      if (window._obSelectedNames.length < window._obTargetCount) return;
      load('Saving device setup...');
      const devId = getDeviceId();
      const payload = {
        setupCompleted: true,
        setupDone: 'yes',
        allowedNames: window._obSelectedNames,
        allowedAccounts: window._obSelectedAccounts,
        updatedAt: Date.now()
      };
      window._allowedAccounts = window._obSelectedAccounts;

      localStorage.setItem('pf-device-setup', JSON.stringify(payload));
      try {
        if (!demoMode && typeof dbSet === 'function') {
          await dbSet('devices/' + devId, payload);
          for (const acc of window._obSelectedAccounts) {
            const accKey = san(acc.name);
            const existingAcc = typeof dbGet === 'function' ? await dbGet('accounts/' + accKey) : null;
            await dbSet('accounts/' + accKey, {
              name: acc.name,
              email: (existingAcc && existingAcc.email) || acc.name,
              role: acc.role,
              dirType: acc.dirType || (existingAcc && existingAcc.dirType) || '',
              classId: acc.classId || 'all',
              slot: acc.slot || (existingAcc && existingAcc.slot) || '',
              clubName: (existingAcc && existingAcc.clubName) || 'Oasis Pathfinder Club',
              setupDone: 'yes',
              createdAt: (existingAcc && existingAcc.createdAt) || Date.now()
            });
          }
        }
      } catch (e) {
        console.warn('Could not save device setup to Firebase:', e);
      }

      hideLoad();
      window._isOnboardingSetup = false;

      const ob = id('onboarding-screen');
      const step3 = id('ob-step-3');
      if (step3) {
        step3.classList.remove('ios-zoom-in');
        step3.classList.add('ios-zoom-out');
      }

      setTimeout(() => {
        if (ob) {
          ob.classList.remove('active');
          ob.style.display = 'none';
        }
        obRestorePicker();
        filterDropdownsByAllowedNames(window._obSelectedNames);
        resetAuthPickerSelections();

        const auth = id('auth-screen');
        if (auth) {
          auth.style.display = 'flex';
          auth.classList.add('active', 'ios-zoom-in');
          buildModeBadge();
        }
      }, 240);
    }
