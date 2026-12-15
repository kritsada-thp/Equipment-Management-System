<script>
  // ==========================================
  // 1. FIREBASE INIT & GAS doPost BRIDGE FOR GITHUB PAGES
  // ==========================================
  const firebaseConfig = {
    apiKey: "AIzaSyCwpOeha9V6SC1tD0JKATJyq-2YrXa9iJ8",
    authDomain: "equipment-system-2bba3.firebaseapp.com",
    databaseURL: "https://equipment-system-2bba3-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "equipment-system-2bba3",
    storageBucket: "equipment-system-2bba3.firebasestorage.app",
    messagingSenderId: "990129902454",
    appId: "1:990129902454:web:576a006d7e8244f9b32057"
  };

  if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  // ใส่ URL ของ Google Apps Script Web App (/exec) ที่นี่เมื่อรันบน GitHub Pages
  // หากเปิดจาก script.google.com โดยตรง ระบบจะใช้ google.script.run อัตโนมัติโดยไม่ต้องพึ่ง URL นี้
  const DEFAULT_GAS_WEBAPP_URL = "";

  function getGasApiUrl() {
    try {
      const saved = localStorage.getItem("ems_thpost_gas_api_url");
      if (saved && saved.trim().startsWith("https://")) return saved.trim();
    } catch (e) {}
    return DEFAULT_GAS_WEBAPP_URL;
  }

  function isRunningInsideGasIframe() {
    return typeof google !== "undefined" && google.script && typeof google.script.run !== "undefined";
  }

  // ตัวกลางเรียกฟังก์ชันฝั่ง Google Apps Script:
  // - ถ้าอยู่บน GitHub Pages จะยิง POST JSON (text/plain เพื่อหลีกเลี่ยง CORS Preflight) ไปที่ doPost(e) ของ GAS
  // - ถ้าอยู่ใน GAS Iframe จะเรียก google.script.run ตามปกติ
  function callGasBackend(actionName, payloadObj, onSuccess, onFailure) {
    if (isRunningInsideGasIframe()) {
      const runner = google.script.run
        .withSuccessHandler(res => { if (onSuccess) onSuccess(res); })
        .withFailureHandler(err => {
          if (onFailure) onFailure(err);
          else alert(err && err.message ? err.message : String(err));
        });

      switch (actionName) {
        case "getEquipmentData": return runner.getEquipmentData();
        case "addEquipmentData": return runner.addEquipmentData(payloadObj);
        case "batchImportAssetsChunk": return runner.batchImportAssetsChunk(payloadObj.itemsChunk, payloadObj.userEmail);
        case "deleteAssetsBatch": return runner.deleteAssetsBatch(payloadObj.assetNoList);
        case "updateAssetOperationalStatus": return runner.updateAssetOperationalStatus(payloadObj);
        case "getAssetStatusHistory": return runner.getAssetStatusHistory(payloadObj.assetNo);
        case "getAllP10Documents": return runner.getAllP10Documents();
        case "createP10Document": return runner.createP10Document(payloadObj);
        case "saveP10DigitalSignature": return runner.saveP10DigitalSignature(payloadObj);
        case "updateP10DocStatus": return runner.updateP10DocStatus(payloadObj.docNo, payloadObj.docStatus, payloadObj.statusRemarks, payloadObj.userEmail);
        case "saveCanvasTemplate": return runner.saveCanvasTemplate(payloadObj.templateJson);
        case "getCanvasTemplate": return runner.getCanvasTemplate();
        case "getMasterData": return runner.getMasterData();
        case "saveMasterDataCategory": return runner.saveMasterDataCategory(payloadObj.category, payloadObj.newItem);
        case "removeMasterDataItem": return runner.removeMasterDataItem(payloadObj.category, payloadObj.targetItem);
        case "getAlertSettings": return runner.getAlertSettings();
        case "saveAlertSettings": return runner.saveAlertSettings(payloadObj);
        case "setupDailyOverdueTrigger": return runner.setupDailyOverdueTrigger(payloadObj.hour);
        case "removeOverdueTrigger": return runner.removeOverdueTrigger();
        case "checkOverdueBorrowedAssets": return runner.checkOverdueBorrowedAssets(payloadObj.isManualTest);
        case "getOfficialLogoDataUri": return runner.getOfficialLogoDataUri();
        default:
          if (onFailure) onFailure(new Error("ไม่พบฟังก์ชัน: " + actionName));
          return;
      }
    }

    // โหมด GitHub Pages -> เรียกผ่าน doPost ของ Google Apps Script Web App
    const apiUrl = getGasApiUrl();
    if (!apiUrl) {
      const msg = "ยังไม่ได้ตั้งค่า Google Apps Script Web App URL สำหรับ GitHub Pages\nกรุณาระบุ URL ในตัวแปร DEFAULT_GAS_WEBAPP_URL หรือในหน้าตั้งค่า (เมนู 'ตั้งค่า & แจ้งเตือนอัตโนมัติ')";
      if (onFailure) onFailure(new Error(msg));
      else alert(msg);
      return;
    }

    fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: actionName, payload: payloadObj || {} })
    })
      .then(resp => resp.text())
      .then(rawText => {
        let parsed;
        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          throw new Error("การตอบกลับจาก Google Apps Script ไม่ใช่ JSON ที่ถูกต้อง (ตรวจสอบว่า Deploy เป็น Anyone หรือยัง)");
        }
        if (!parsed.success) {
          throw new Error(parsed.error || "เกิดข้อผิดพลาดจากฝั่ง Google Apps Script");
        }
        if (onSuccess) onSuccess(parsed.data);
      })
      .catch(err => {
        if (onFailure) onFailure(err);
        else alert("เชื่อมต่อ Google Apps Script ล้มเหลว: " + (err.message || String(err)));
      });
  }

  // โลโก้ทางการ บริษัท ไปรษณีย์ไทย จำกัด
  const OFFICIAL_THPOST_SVG_URL = "https://upload.wikimedia.org/wikipedia/commons/f/fc/ThailandPost_Logo_(2021).svg";
  const OFFICIAL_THPOST_PNG_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fc/ThailandPost_Logo_(2021).svg/500px-ThailandPost_Logo_(2021).svg.png";
  window.THPOST_LOGO_SAFE_URI = OFFICIAL_THPOST_PNG_URL;

  function fetchOfficialLogoCache() {
    callGasBackend("getOfficialLogoDataUri", {}, dataUri => {
      if (dataUri) window.THPOST_LOGO_SAFE_URI = dataUri;
    }, () => {});
  }

  let currentUser = null;
  let currentPage = 'dashboardView';
  let assetDataCache = [];
  let filteredAssets = [];
  let p10DocsCache = [];
  let cart = [];
  let html5QrScanner = null;
  let isScannerActive = false;
  let activeCameraDeviceId = null;
  let currentPageNum = 1;
  const pageSize = 15;
  let selectedAssetNos = new Set();
  let activeSignDocNo = null;

  let inlineSigPad = null;
  let modalSigPad = null;

  const INACTIVITY_LIMIT_MS = 10 * 60 * 1000;
  let inactivityTimer = null;

  function resetInactivityTimer() {
    if (!currentUser) return;
    if (inactivityTimer) clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
      if (currentUser) {
        firebase.auth().signOut().then(() => {
          showLoginAlert('เซสชันหมดอายุอัตโนมัติเนื่องจากไม่มีการใช้งานเกิน 10 นาที กรุณาเข้าสู่ระบบใหม่อีกครั้ง', 'warning');
        });
      }
    }, INACTIVITY_LIMIT_MS);
  }

  ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach(evt => {
    window.addEventListener(evt, resetInactivityTimer, { passive: true });
  });

  function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
  }

  function isDateOverdue(dueDateStr) {
    if (!dueDateStr) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDateStr);
    due.setHours(0, 0, 0, 0);
    return due < today;
  }

  // ==========================================
  // 2. LOGIN UX HELPERS
  // ==========================================
  function togglePasswordVisibility() {
    const passInput = document.getElementById('loginPassword');
    const icon = document.getElementById('togglePasswordIcon');
    if (!passInput || !icon) return;

    if (passInput.type === 'password') {
      passInput.type = 'text';
      icon.className = 'ri-eye-line text-lg leading-none text-red-600';
    } else {
      passInput.type = 'password';
      icon.className = 'ri-eye-off-line text-lg leading-none';
    }
    passInput.focus();
  }

  function clearLoginEmail() {
    const emailInput = document.getElementById('loginEmail');
    const clearBtn = document.getElementById('btnClearEmail');
    if (emailInput) {
      emailInput.value = '';
      emailInput.focus();
    }
    if (clearBtn) clearBtn.classList.add('hidden');
  }

  function showLoginAlert(message, type = 'error') {
    const box = document.getElementById('loginAlertBox');
    const icon = document.getElementById('loginAlertIcon');
    const text = document.getElementById('loginAlertText');
    const card = document.getElementById('loginCardContainer');
    if (!box || !text) return;

    box.classList.remove('hidden', 'bg-red-50', 'border-red-200', 'text-red-700', 'bg-emerald-50', 'border-emerald-200', 'text-emerald-700', 'bg-amber-50', 'border-amber-200', 'text-amber-800');

    if (type === 'success') {
      box.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-700');
      icon.className = 'ri-checkbox-circle-fill text-base leading-none mt-0.5 flex-shrink-0 text-emerald-600';
    } else if (type === 'warning') {
      box.classList.add('bg-amber-50', 'border-amber-200', 'text-amber-800');
      icon.className = 'ri-time-fill text-base leading-none mt-0.5 flex-shrink-0 text-amber-600';
    } else {
      box.classList.add('bg-red-50', 'border-red-200', 'text-red-700');
      icon.className = 'ri-error-warning-fill text-base leading-none mt-0.5 flex-shrink-0 text-red-600';
      if (card) {
        card.classList.remove('animate-shake');
        void card.offsetWidth;
        card.classList.add('animate-shake');
      }
    }
    text.innerText = message;
  }

  function hideLoginAlert() {
    const box = document.getElementById('loginAlertBox');
    if (box) box.classList.add('hidden');
  }

  function translateFirebaseAuthError(err) {
    const code = (err && err.code) ? String(err.code) : '';
    if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
      return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
    }
    if (code.includes('invalid-email')) {
      return 'รูปแบบอีเมลไม่ถูกต้อง กรุณาระบุอีเมลให้ครบถ้วน';
    }
    if (code.includes('user-disabled')) {
      return 'บัญชีผู้ใช้งานนี้ถูกระงับสิทธิ์ชั่วคราว กรุณาติดต่อผู้ดูแลระบบ';
    }
    if (code.includes('too-many-requests')) {
      return 'คุณทดลองเข้าสู่ระบบผิดพลาดเกินจำนวนครั้งที่กำหนด กรุณารอสักครู่แล้วลองใหม่ หรือกด "ลืมรหัสผ่าน?"';
    }
    if (code.includes('network-request-failed')) {
      return 'ไม่สามารถเชื่อมต่อเครือข่ายได้ กรุณาตรวจสอบอินเทอร์เน็ตของคุณ';
    }
    return 'เข้าสู่ระบบไม่สำเร็จ: ' + (err.message || 'ข้อผิดพลาดไม่ทราบสาเหตุ');
  }

  function setLoginButtonLoading(isLoading) {
    const btn = document.getElementById('btnLoginSubmit');
    const icon = document.getElementById('btnLoginIcon');
    const txt = document.getElementById('btnLoginText');
    if (!btn) return;
    btn.disabled = isLoading;
    if (isLoading) {
      icon.className = 'ri-loader-4-line text-lg animate-spin';
      txt.innerText = 'กำลังตรวจสอบสิทธิ์...';
    } else {
      icon.className = 'ri-login-circle-line text-lg';
      txt.innerText = 'เข้าสู่ระบบปฏิบัติงาน';
    }
  }

  function openForgotPasswordModal() {
    const loginEmail = document.getElementById('loginEmail').value.trim();
    const resetInput = document.getElementById('resetEmailInput');
    if (resetInput && loginEmail) resetInput.value = loginEmail;
    document.getElementById('forgotPasswordModal').classList.remove('hidden');
  }

  function closeForgotPasswordModal() {
    document.getElementById('forgotPasswordModal').classList.add('hidden');
  }

  function submitPasswordReset() {
    const email = document.getElementById('resetEmailInput').value.trim();
    if (!email) {
      alert('กรุณากรอกอีเมลที่ต้องการรีเซ็ตรหัสผ่าน');
      return;
    }
    const btn = document.getElementById('btnSendResetEmail');
    btn.disabled = true;
    btn.innerText = 'กำลังส่งลิงก์...';

    firebase.auth().sendPasswordResetEmail(email)
      .then(() => {
        closeForgotPasswordModal();
        showLoginAlert(`ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${email} เรียบร้อยแล้ว กรุณาตรวจสอบกล่องจดหมาย`, 'success');
      })
      .catch(err => {
        alert(translateFirebaseAuthError(err));
      })
      .finally(() => {
        btn.disabled = false;
        btn.innerText = 'ส่งลิงก์รีเซ็ต';
      });
  }

  async function applySafeAuthPersistence(preferRemember = true) {
    const modes = preferRemember ? ['local', 'session', 'none'] : ['session', 'none'];
    for (const mode of modes) {
      try {
        await firebase.auth().setPersistence(mode);
        return mode;
      } catch (e) {
        console.warn(`[EMS Auth] Persistence "${mode}" unavailable, trying next mode...`);
      }
    }
    return 'none';
  }

  // ==========================================
  // 3. TOUCH E-SIGNATURE PAD ENGINE
  // ==========================================
  function createSignaturePad(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let hasSigned = false;

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return;
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;
      ctx.scale(ratio, ratio);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - rect.left, y: clientY - rect.top };
    }

    function startDraw(e) {
      if (e.cancelable) e.preventDefault();
      if (canvas.width === 0 || Math.abs(canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1) - canvas.width) > 10) {
        resizeCanvas();
      }
      drawing = true;
      hasSigned = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }

    function moveDraw(e) {
      if (!drawing) return;
      if (e.cancelable) e.preventDefault();
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }

    function endDraw(e) {
      if (!drawing) return;
      if (e && e.cancelable) e.preventDefault();
      drawing = false;
    }

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);

    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw, { passive: false });

    setTimeout(resizeCanvas, 150);

    return {
      clear: () => {
        resizeCanvas();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        hasSigned = false;
      },
      resize: resizeCanvas,
      isEmpty: () => !hasSigned,
      toDataURL: () => hasSigned ? canvas.toDataURL('image/png') : null
    };
  }

  function clearInlineSignature() { if (inlineSigPad) inlineSigPad.clear(); }
  function clearModalSignature() { if (modalSigPad) modalSigPad.clear(); }

  // ==========================================
  // 4. INITIALIZATION & AUTH OBSERVER
  // ==========================================
  document.addEventListener('DOMContentLoaded', async () => {
    const mobileCamSec = document.getElementById('mobileCameraSection');
    const desktopNotice = document.getElementById('desktopCameraNotice');
    const deviceBadge = document.getElementById('deviceBadge');
    const camHint = document.getElementById('cameraDiagHint');

    if (isMobileDevice()) {
      if (mobileCamSec) mobileCamSec.classList.remove('hidden');
      if (desktopNotice) desktopNotice.classList.add('hidden');
      if (deviceBadge) {
        const modeLabel = isRunningInsideGasIframe() ? 'GAS Iframe' : 'GitHub Pages';
        deviceBadge.innerHTML = `<i class="ri-smartphone-line text-emerald-600"></i> โหมดมือถือ (${modeLabel})`;
      }
      if (camHint && window.location.href.includes('script.google.com')) {
        camHint.classList.remove('hidden');
        camHint.innerHTML = 'หากเปิดจากแอป LINE แล้วติดบล็อกกล้อง ให้กดเมนู <b>...</b> แล้วเลือก <b>เปิดในเบราว์เซอร์เริ่มต้น (Safari/Chrome)</b> หรือใช้งานผ่านลิงก์ GitHub Pages ครับ';
      }
    } else {
      if (mobileCamSec) mobileCamSec.classList.add('hidden');
      if (desktopNotice) desktopNotice.classList.remove('hidden');
    }

    const emailInput = document.getElementById('loginEmail');
    const clearEmailBtn = document.getElementById('btnClearEmail');
    const passInput = document.getElementById('loginPassword');
    const capsWarning = document.getElementById('capsLockWarning');

    try {
      const savedEmail = localStorage.getItem('ems_thpost_saved_email');
      if (savedEmail && emailInput) {
        emailInput.value = savedEmail;
        if (clearEmailBtn) clearEmailBtn.classList.remove('hidden');
      }
    } catch (e) {}

    if (emailInput && clearEmailBtn) {
      emailInput.addEventListener('input', () => {
        clearEmailBtn.classList.toggle('hidden', !emailInput.value);
      });
    }

    if (passInput && capsWarning) {
      const checkCaps = (e) => {
        if (e.getModifierState) {
          capsWarning.classList.toggle('hidden', !e.getModifierState('CapsLock'));
        }
      };
      passInput.addEventListener('keyup', checkCaps);
      passInput.addEventListener('keydown', checkCaps);
      passInput.addEventListener('blur', () => capsWarning.classList.add('hidden'));
    }

    const defaultDue = new Date();
    defaultDue.setDate(defaultDue.getDate() + 7);
    const dueInput = document.getElementById('p10DueDate');
    if (dueInput) dueInput.value = defaultDue.toISOString().slice(0, 10);

    inlineSigPad = createSignaturePad('inlineSignatureCanvas');
    modalSigPad = createSignaturePad('modalSignatureCanvas');

    await applySafeAuthPersistence(true);

    firebase.auth().onAuthStateChanged(user => {
      const authView = document.getElementById('authView');
      const mainApp = document.getElementById('mainApp');
      if (user) {
        currentUser = user;
        hideLoginAlert();
        authView.classList.add('hidden');
        mainApp.classList.remove('hidden');
        document.getElementById('userEmailDisplay').innerText = user.email;
        resetInactivityTimer();
        refreshAllData();
      } else {
        currentUser = null;
        if (inactivityTimer) clearTimeout(inactivityTimer);
        authView.classList.remove('hidden');
        mainApp.classList.add('hidden');
      }
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      hideLoginAlert();

      const email = emailInput.value.trim();
      const password = passInput.value;
      const remember = document.getElementById('rememberEmailChk').checked;

      if (!email) {
        showLoginAlert('กรุณากรอกอีเมลผู้ใช้งาน', 'error');
        emailInput.focus();
        return;
      }
      if (!password) {
        showLoginAlert('กรุณากรอกรหัสผ่าน', 'error');
        passInput.focus();
        return;
      }

      setLoginButtonLoading(true);
      await applySafeAuthPersistence(remember);

      firebase.auth().signInWithEmailAndPassword(email, password)
        .then(() => {
          try {
            if (remember) localStorage.setItem('ems_thpost_saved_email', email);
            else localStorage.removeItem('ems_thpost_saved_email');
          } catch (storageErr) {}
          passInput.value = '';
        })
        .catch(err => {
          showLoginAlert(translateFirebaseAuthError(err), 'error');
        })
        .finally(() => {
          setLoginButtonLoading(false);
        });
    });

    document.getElementById('assetForm').addEventListener('submit', (e) => {
      e.preventDefault();
      showSpinner(true, 'กำลังบันทึกข้อมูลครุภัณฑ์...');
      const payload = {
        assetNo: document.getElementById('f_assetNo').value.trim(),
        assetClass: document.getElementById('f_assetClass').value,
        description1: document.getElementById('f_description1').value.trim(),
        costCenter: document.getElementById('f_costCenter').value,
        assetValue: document.getElementById('f_assetValue').value,
        current_status: document.getElementById('f_status').value,
        current_holder: document.getElementById('f_holder').value.trim() || '-',
        dueDate: document.getElementById('f_dueDate').value || '',
        borrowerEmail: document.getElementById('f_borrowerEmail').value.trim() || ''
      };

      callGasBackend("addEquipmentData", payload, () => {
        showSpinner(false);
        closeAssetModal();
        loadAssetData();
      }, err => {
        showSpinner(false);
        alert(err.message || String(err));
      });
    });
  });

  function refreshAllData() {
    fetchOfficialLogoCache();
    loadMasterData();
    loadAssetData();
    loadP10DocumentsList();
    loadAlertConfigUI();
  }

  function handleLogout() {
    firebase.auth().signOut();
  }

  function showSpinner(show, text = 'กำลังประมวลผล...', progress = null) {
    const overlay = document.getElementById('loadingOverlay');
    const container = document.getElementById('progressBarContainer');
    if (show) {
      document.getElementById('loadingText').innerText = text;
      overlay.classList.remove('hidden');
      if (progress) {
        container.classList.remove('hidden');
        const pct = Math.round((progress.current / progress.total) * 100);
        document.getElementById('progressBarFill').style.width = pct + '%';
        document.getElementById('progressPercent').innerText = pct + '%';
        document.getElementById('progressCounter').innerText = `${progress.current} / ${progress.total}`;
      } else {
        container.classList.add('hidden');
      }
    } else {
      overlay.classList.add('hidden');
    }
  }

  // ==========================================
  // 5. SPA NAVIGATION
  // ==========================================
  function toggleMobileSidebar() {
    document.getElementById('sidebar').classList.toggle('-translate-x-full');
  }

  function switchPage(targetPage) {
    if (currentPage === targetPage) return;
    document.getElementById(currentPage).classList.add('hidden');
    document.getElementById(targetPage).classList.remove('hidden');

    document.querySelectorAll('.sidebar-item').forEach(el => el.classList.remove('active'));
    const activeMenu = document.getElementById('menu-' + targetPage);
    if (activeMenu) activeMenu.classList.add('active');

    const titles = {
      dashboardView: ['แดชบอร์ดภาพรวม', 'สรุปสถานะและสถิติครุภัณฑ์ ไปรษณีย์ไทย'],
      assetListView: ['ทะเบียนครุภัณฑ์ทั้งหมด', 'ค้นหา เพิ่ม แก้ไข พิมพ์ป้าย QR และนำเข้า Excel'],
      assetStatusView: ['ยืม-คืน / ออกใบ พ.10 & เซ็นชื่อดิจิทัล', 'สแกน QR มือถือ ลงลายมือชื่อรับของ และติดตามกำหนดส่งคืน'],
      designerView: ['ออกแบบฟอร์มใบส่งของ พ.10 (Canva Editor)', 'ปรับแต่งตำแหน่งโลโก้ ปณท ข้อความ ตาราง และลายเซ็นบนกระดาษ A4'],
      masterDataView: ['ตั้งค่าข้อมูลพื้นฐาน & แจ้งเตือนอัตโนมัติ', 'ตั้งค่า GAS API, หมวดหมู่ และ Trigger แจ้งเตือนเกินกำหนด']
    };
    if (titles[targetPage]) {
      document.getElementById('pageTitle').innerText = titles[targetPage][0];
      document.getElementById('pageSubTitle').innerText = titles[targetPage][1];
    }

    if (targetPage === 'designerView') {
      setTimeout(() => {
        if (typeof initP10Canvas === 'function') initP10Canvas();
        if (window.p10CanvasInstance) window.p10CanvasInstance.calcOffset();
      }, 150);
    }

    currentPage = targetPage;
    if (window.innerWidth <= 768 && !document.getElementById('sidebar').classList.contains('-translate-x-full')) {
      toggleMobileSidebar();
    }
  }

  function switchStatusTab(tabNum) {
    for (let i = 1; i <= 3; i++) {
      document.getElementById('statusTab' + i).classList.toggle('hidden', i !== tabNum);
      const btn = document.getElementById('tabBtn' + i);
      btn.className = i === tabNum
        ? "px-4 py-2.5 bg-red-600 text-white rounded-xl text-xs font-bold whitespace-nowrap"
        : "px-4 py-2 bg-white text-slate-600 border border-slate-200 rounded-xl text-xs font-bold whitespace-nowrap";
    }
    if (tabNum === 2 && inlineSigPad) setTimeout(() => inlineSigPad.resize(), 120);
    if (tabNum === 3) applyStatusFilters();
  }

  function toggleBorrowFields() {
    const type = document.getElementById('p10Type').value;
    document.getElementById('borrowExtraFields').classList.toggle('hidden', type !== 'BORROW');
  }

  // ==========================================
  // 6. DATA FETCHING, OVERDUE CHECK & DASHBOARD
  // ==========================================
  function loadAssetData() {
    callGasBackend("getEquipmentData", {}, data => {
      assetDataCache = data || [];
      filteredAssets = [...assetDataCache];

      const classes = [...new Set(assetDataCache.map(i => i.assetClass).filter(Boolean))].sort();
      document.getElementById('filterAssetClass').innerHTML = '<option value="">-- ทุกหมวดหมู่ --</option>' + classes.map(c => `<option value="${c}">${c}</option>`).join('');
      document.getElementById('assetSearchList').innerHTML = assetDataCache.map(i => `<option value="${i.assetNo}">${i.description1 || ''}</option>`).join('');

      renderDashboard(assetDataCache);
      applyFilters();
      applyStatusFilters();
    });
  }

  let catChart, ccChart;
  function renderDashboard(data) {
    document.getElementById('statTotal').innerText = data.length;
    const normal = data.filter(i => i.current_status === 'ใช้งานปกติ').length;
    const borrowed = data.filter(i => i.current_status === 'ถูกยืม' || i.current_status === 'โอนย้ายแล้ว').length;
    const overdueItems = data.filter(i => i.current_status === 'ถูกยืม' && isDateOverdue(i.dueDate));
    const repair = data.filter(i => i.current_status.includes('ชำรุด') || i.current_status.includes('ซ่อม')).length;
    const disposed = data.filter(i => i.current_status.includes('ตัดจำหน่าย')).length;

    document.getElementById('statNormal').innerText = normal;
    document.getElementById('statBorrowed').innerText = borrowed;
    document.getElementById('statOverdue').innerText = overdueItems.length;
    document.getElementById('statRepairable').innerText = repair;
    document.getElementById('statDisposed').innerText = disposed;

    updateOverdueBanners(overdueItems.length);

    const sorted = [...data].sort((a, b) => new Date(b.lastUpdated || 0) - new Date(a.lastUpdated || 0)).slice(0, 6);
    document.getElementById('recentActivitiesBody').innerHTML = sorted.map(item => {
      const overdue = item.current_status === 'ถูกยืม' && isDateOverdue(item.dueDate);
      return `
        <tr class="hover:bg-slate-50">
          <td class="p-3 font-bold text-slate-800">${item.assetNo}</td>
          <td class="p-3 text-slate-600">${item.description1 || '-'}</td>
          <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${overdue ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}">${overdue ? 'เกินกำหนดคืน!' : item.current_status}</span></td>
          <td class="p-3 text-slate-500">${item.current_holder || '-'}</td>
          <td class="p-3 ${overdue ? 'text-red-600 font-bold' : 'text-slate-500'}">${item.dueDate || '-'}</td>
          <td class="p-3 text-slate-400 text-[11px]">${item.lastUpdated ? new Date(item.lastUpdated).toLocaleString('th-TH') : '-'}</td>
        </tr>
      `;
    }).join('');

    if (catChart) catChart.destroy();
    catChart = new Chart(document.getElementById('categoryChart'), {
      type: 'doughnut',
      data: {
        labels: ['ใช้งานปกติ', 'ถูกยืม/โอนย้าย', 'ยืมเกินกำหนด', 'ชำรุด/ซ่อม', 'รอตัดจำหน่าย'],
        datasets: [{ data: [normal, Math.max(0, borrowed - overdueItems.length), overdueItems.length, repair, disposed], backgroundColor: ['#10b981', '#3b82f6', '#e11d48', '#f59e0b', '#64748b'] }]
      },
      options: { maintainAspectRatio: false }
    });

    const classMap = {};
    data.forEach(i => { classMap[i.assetClass || 'อื่นๆ'] = (classMap[i.assetClass || 'อื่นๆ'] || 0) + 1; });
    if (ccChart) ccChart.destroy();
    ccChart = new Chart(document.getElementById('costCenterChart'), {
      type: 'bar',
      data: {
        labels: Object.keys(classMap).slice(0, 6),
        datasets: [{ label: 'จำนวน (รายการ)', data: Object.values(classMap).slice(0, 6), backgroundColor: '#ed1c24', borderRadius: 6 }]
      },
      options: { maintainAspectRatio: false }
    });
  }

  function updateOverdueBanners(assetOverdueCount) {
    const docOverdueCount = p10DocsCache.filter(d => d.docStatus === 'ยืมใช้งานอยู่' && isDateOverdue(d.dueDate)).length;
    const totalOverdue = Math.max(assetOverdueCount, docOverdueCount);

    const banner = document.getElementById('overdueAlertBanner');
    const navBadge = document.getElementById('navOverdueBadge');
    if (totalOverdue > 0) {
      banner.classList.remove('hidden');
      document.getElementById('overdueBannerCount').innerText = totalOverdue;
      navBadge.classList.remove('hidden');
      navBadge.innerText = totalOverdue;
    } else {
      banner.classList.add('hidden');
      navBadge.classList.add('hidden');
    }
  }

  // ==========================================
  // 7. ASSET TABLE & EXCEL IMPORT/EXPORT
  // ==========================================
  function applyFilters() {
    const q = document.getElementById('searchTableInput').value.toLowerCase();
    const cls = document.getElementById('filterAssetClass').value;
    const st = document.getElementById('filterAssetStatus').value;

    filteredAssets = assetDataCache.filter(item => {
      const matchQ = !q || String(item.assetNo).toLowerCase().includes(q) || (item.description1 && item.description1.toLowerCase().includes(q)) || (item.current_holder && item.current_holder.toLowerCase().includes(q));
      const matchC = !cls || item.assetClass === cls;
      let matchS = true;
      if (st === 'OVERDUE') matchS = item.current_status === 'ถูกยืม' && isDateOverdue(item.dueDate);
      else if (st) matchS = item.current_status === st;
      return matchQ && matchC && matchS;
    });

    document.getElementById('filteredTotalBadge').innerText = `${filteredAssets.length} รายการ`;
    currentPageNum = 1;
    renderTable();
  }

  function renderTable() {
    const tbody = document.getElementById('assetTableBody');
    const total = filteredAssets.length;
    if (total === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="p-8 text-center text-slate-400">ไม่พบข้อมูลครุภัณฑ์ตามเงื่อนไข</td></tr>';
      return;
    }

    const totalPages = Math.ceil(total / pageSize);
    const start = (currentPageNum - 1) * pageSize;
    const end = Math.min(start + pageSize, total);
    const pageData = filteredAssets.slice(start, end);

    tbody.innerHTML = pageData.map(item => {
      const checked = selectedAssetNos.has(item.assetNo) ? 'checked' : '';
      const overdue = item.current_status === 'ถูกยืม' && isDateOverdue(item.dueDate);
      return `
        <tr class="hover:bg-slate-50">
          <td class="p-3.5 text-center"><input type="checkbox" value="${item.assetNo}" ${checked} onchange="toggleRowSelect(this)" class="rounded text-red-600"></td>
          <td class="p-3.5 font-bold text-slate-800">${item.assetNo}</td>
          <td class="p-3.5 text-slate-500">${item.assetClass || '-'}</td>
          <td class="p-3.5 text-slate-700 font-medium">${item.description1 || '-'}</td>
          <td class="p-3.5">
            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${overdue ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}">
              ${overdue ? 'เกินกำหนดคืน (' + item.dueDate + ')' : item.current_status}
            </span>
          </td>
          <td class="p-3.5 text-slate-500">${item.current_holder || '-'}${item.dueDate && !overdue ? ` <span class="text-[10px] text-blue-600">(คืน: ${item.dueDate})</span>` : ''}</td>
          <td class="p-3.5 text-right space-x-1 whitespace-nowrap">
            <button onclick="openEditAssetModal('${item.assetNo}')" class="px-2.5 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg font-bold">แก้ไข</button>
            <button onclick="addToCart('${item.assetNo}')" class="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-bold">+ พ.10</button>
          </td>
        </tr>
      `;
    }).join('');

    document.getElementById('paginationInfo').innerText = `แสดง ${start + 1} - ${end} จาก ${total}`;
    document.getElementById('pageNumberDisplay').innerText = `${currentPageNum} / ${totalPages}`;
    document.getElementById('btnPrevPage').disabled = currentPageNum <= 1;
    document.getElementById('btnNextPage').disabled = currentPageNum >= totalPages;
  }

  function changePage(delta) { currentPageNum += delta; renderTable(); }
  function toggleRowSelect(chk) {
    if (chk.checked) selectedAssetNos.add(chk.value); else selectedAssetNos.delete(chk.value);
    document.getElementById('multiSelectBar').classList.toggle('hidden', selectedAssetNos.size === 0);
    document.getElementById('multiSelectCount').innerText = `เลือกอยู่ ${selectedAssetNos.size} รายการ`;
  }
  function toggleSelectAll(chk) {
    if (chk.checked) filteredAssets.forEach(i => selectedAssetNos.add(i.assetNo)); else selectedAssetNos.clear();
    renderTable();
    document.getElementById('multiSelectBar').classList.toggle('hidden', selectedAssetNos.size === 0);
    document.getElementById('multiSelectCount').innerText = `เลือกอยู่ ${selectedAssetNos.size} รายการ`;
  }
  function clearMultiSelection() { selectedAssetNos.clear(); renderTable(); document.getElementById('multiSelectBar').classList.add('hidden'); }

  function bulkDeleteSelected() {
    const arr = Array.from(selectedAssetNos);
    if (!confirm(`ยืนยันการลบครุภัณฑ์ ${arr.length} รายการ?`)) return;
    showSpinner(true, 'กำลังลบข้อมูล...');
    callGasBackend("deleteAssetsBatch", { assetNoList: arr }, () => {
      showSpinner(false);
      selectedAssetNos.clear();
      document.getElementById('multiSelectBar').classList.add('hidden');
      loadAssetData();
    });
  }

  function openAddAssetModal() {
    document.getElementById('assetModalTitle').innerText = 'เพิ่มข้อมูลครุภัณฑ์ใหม่';
    document.getElementById('assetForm').reset();
    document.getElementById('f_assetNo').readOnly = false;
    document.getElementById('assetModal').classList.remove('hidden');
  }
  function openEditAssetModal(assetNo) {
    const item = assetDataCache.find(x => x.assetNo === assetNo);
    if (!item) return;
    document.getElementById('assetModalTitle').innerText = 'แก้ไขข้อมูลครุภัณฑ์: ' + assetNo;
    document.getElementById('f_assetNo').value = item.assetNo;
    document.getElementById('f_assetNo').readOnly = true;
    document.getElementById('f_assetClass').value = item.assetClass || '';
    document.getElementById('f_description1').value = item.description1 || '';
    document.getElementById('f_costCenter').value = item.costCenter || '';
    document.getElementById('f_assetValue').value = item.assetValue || '';
    document.getElementById('f_status').value = item.current_status || 'ใช้งานปกติ';
    document.getElementById('f_holder').value = item.current_holder !== '-' ? item.current_holder : '';
    document.getElementById('f_dueDate').value = item.dueDate || '';
    document.getElementById('f_borrowerEmail').value = item.borrowerEmail || '';
    document.getElementById('assetModal').classList.remove('hidden');
  }
  function closeAssetModal() { document.getElementById('assetModal').classList.add('hidden'); }

  function downloadExcelTemplate() {
    const headers = [[
      "assetNo", "assetClass", "description1", "costCenter", "assetValue",
      "current_status", "current_holder", "dueDate", "borrowerEmail", "remarks", "attachmentUrl"
    ]];
    const sample = [[
      "104000000099", "คอมพิวเตอร์และอุปกรณ์", "เครื่องคอมพิวเตอร์ All-in-One", "11130004 - บธ. ส่วนบริการพิเศษ", "25000",
      "ถูกยืม", "หน.ปจ.ตาก (63000)", "2026-12-31", "borrower@thailandpost.com", "ยืมใช้งานภารกิจพิเศษ", ""
    ]];
    const ws = XLSX.utils.aoa_to_sheet([...headers, ...sample]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "EMS_Import_Template");
    XLSX.writeFile(wb, "EMS_ThailandPost_Import_Template.xlsx");
  }

  function exportAssetsToExcel() {
    if (filteredAssets.length === 0) return alert('ไม่มีรายการสำหรับส่งออก');
    const rows = filteredAssets.map(i => ({
      "เลขที่สินทรัพย์": i.assetNo,
      "หมวดหมู่": i.assetClass || '',
      "คำอธิบาย": i.description1 || '',
      "ศูนย์ต้นทุน": i.costCenter || '',
      "มูลค่า": i.assetValue || '',
      "สถานะ": i.current_status || '',
      "ผู้ถือครอง": i.current_holder || '',
      "กำหนดส่งคืน": i.dueDate || '',
      "อีเมลผู้ยืม": i.borrowerEmail || '',
      "ลิงก์รูปภาพ": i.attachmentUrl || ''
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assets");
    XLSX.writeFile(wb, `EMS_Assets_${new Date().toISOString().slice(0,10)}.xlsx`);
  }

  function handleBulkImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(evt) {
      const workbook = XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
      const validRows = rows.filter(r => r.assetNo).map(r => ({
        assetNo: String(r.assetNo).trim(),
        assetClass: r.assetClass || '',
        description1: r.description1 || '',
        costCenter: r.costCenter || '',
        assetValue: r.assetValue || '',
        current_status: r.current_status || 'ใช้งานปกติ',
        current_holder: r.current_holder || '-',
        dueDate: r.dueDate ? String(r.dueDate).trim() : '',
        borrowerEmail: r.borrowerEmail ? String(r.borrowerEmail).trim() : '',
        remarks: r.remarks || '',
        attachmentUrl: r.attachmentUrl || ''
      }));

      if (validRows.length === 0) return alert('ไม่พบคอลัมน์ assetNo ในไฟล์ Excel');

      const chunkSize = 50;
      showSpinner(true, 'กำลังนำเข้าข้อมูลครุภัณฑ์...', { current: 0, total: validRows.length });

      for (let i = 0; i < validRows.length; i += chunkSize) {
        const chunk = validRows.slice(i, i + chunkSize);
        await new Promise(resolve => {
          callGasBackend("batchImportAssetsChunk", {
            itemsChunk: chunk,
            userEmail: currentUser ? currentUser.email : 'Staff'
          }, resolve, resolve);
        });
        showSpinner(true, 'กำลังนำเข้าข้อมูลครุภัณฑ์...', { current: Math.min(i + chunkSize, validRows.length), total: validRows.length });
      }

      showSpinner(false);
      alert(`นำเข้าและอัปเดตสถานะครุภัณฑ์สำเร็จ ${validRows.length} รายการ`);
      e.target.value = '';
      loadAssetData();
    };
    reader.readAsArrayBuffer(file);
  }

  // ==========================================
  // 8. MOBILE QR CAMERA (พร้อมแก้ NotAllowedError บนมือถือ)
  // ==========================================
  function formatCameraError(err) {
    const name = (err && err.name) ? String(err.name) : '';
    const msg = (err && err.message) ? String(err.message) : String(err || '');

    if (!window.isSecureContext) {
      return 'เบราว์เซอร์บล็อกกล้องเนื่องจากไม่ได้เปิดผ่าน HTTPS ที่ปลอดภัย กรุณาเปิดผ่านลิงก์ GitHub Pages (https://...) หรือ Safari/Chrome';
    }
    if (name === 'NotAllowedError' || msg.includes('NotAllowedError')) {
      return 'ถูกปฏิเสธสิทธิ์เข้าถึงกล้อง (NotAllowedError)\n1) หากเปิดอยู่ในแอป LINE ให้กดเมนู (...) แล้วเลือก "เปิดในเบราว์เซอร์ (Safari / Chrome)"\n2) ตรวจสอบการอนุญาต Camera ในการตั้งค่าเบราว์เซอร์และการตั้งค่าเครื่องมือถือ';
    }
    if (name === 'NotFoundError' || msg.includes('NotFoundError')) {
      return 'ไม่พบกล้องบนอุปกรณ์นี้ หรือกล้องกำลังถูกแอปอื่นใช้งานอยู่';
    }
    return 'เปิดกล้องไม่สำเร็จ: ' + msg;
  }

  async function toggleCameraScanner() {
    if (!isMobileDevice()) return alert('ฟีเจอร์กล้องรองรับเฉพาะบนสมาร์ทโฟนและแท็บเล็ตเท่านั้น');
    const btn = document.getElementById('btnToggleCamera');
    const placeholder = document.getElementById('qrReaderPlaceholder');

    if (!isScannerActive) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert(formatCameraError(new Error('mediaDevices unavailable')));
        return;
      }

      try {
        // ขอสิทธิ์กล้องตรงผ่าน getUserMedia ก่อน เพื่อให้เบราว์เซอร์ขึ้น Prompt ขอสิทธิ์ชัดเจน
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false
        });
        const tracks = stream.getVideoTracks();
        if (tracks.length > 0 && tracks[0].getSettings) {
          activeCameraDeviceId = tracks[0].getSettings().deviceId || null;
        }
        stream.getTracks().forEach(t => t.stop());

        if (placeholder) placeholder.classList.add('hidden');
        if (!html5QrScanner) html5QrScanner = new Html5Qrcode("qrReader");

        const cameraConfig = activeCameraDeviceId ? { deviceId: { exact: activeCameraDeviceId } } : { facingMode: "environment" };

        await html5QrScanner.start(
          cameraConfig,
          { fps: 10, qrbox: { width: 200, height: 200 } },
          (decodedText) => {
            addToCart(decodedText);
            if (navigator.vibrate) navigator.vibrate(100);
          }
        );

        isScannerActive = true;
        btn.innerText = 'ปิดกล้อง';
        btn.className = "px-3 py-1 bg-slate-800 text-white rounded-lg text-xs font-bold";
      } catch (err) {
        if (placeholder) placeholder.classList.remove('hidden');
        alert(formatCameraError(err));
      }
    } else {
      try {
        if (html5QrScanner) await html5QrScanner.stop();
      } catch (e) {}
      isScannerActive = false;
      btn.innerText = 'เปิดกล้อง';
      btn.className = "px-3 py-1 bg-red-600 text-white rounded-lg text-xs font-bold";
      if (placeholder) placeholder.classList.remove('hidden');
    }
  }

  function addQuickInputToCart() {
    const inp = document.getElementById('quickAssetInput');
    if (inp.value.trim()) {
      addToCart(inp.value.trim());
      inp.value = '';
    }
  }

  function addToCart(assetNo) {
    if (!cart.includes(assetNo)) {
      cart.push(assetNo);
      renderCart();
    }
  }

  function renderCart() {
    document.getElementById('cartCountBadge').innerText = cart.length;
    document.getElementById('p10Cart').innerHTML = cart.map((item, idx) => {
      const obj = assetDataCache.find(a => a.assetNo === item);
      return `
        <li class="flex justify-between items-center p-2.5 bg-white rounded-xl border border-slate-200 text-xs">
          <div>
            <span class="font-bold text-slate-800">${idx + 1}. ${item}</span>
            <p class="text-[11px] text-slate-500">${obj ? obj.description1 : ''}</p>
          </div>
          <button type="button" onclick="cart.splice(${idx},1);renderCart();" class="text-red-500 hover:text-red-700 p-1"><i class="ri-delete-bin-line"></i></button>
        </li>
      `;
    }).join('');
  }

  function submitP10Document() {
    if (cart.length === 0) return alert('กรุณาเพิ่มครุภัณฑ์เข้าตะกร้าก่อนออกใบ พ.10');
    const type = document.getElementById('p10Type').value;
    const toAgency = document.getElementById('p10ToAgency').value.trim();
    if (!toAgency) return alert('กรุณาระบุชื่อผู้รับหรือหน่วยงานปลายทาง');

    const dueDate = type === 'BORROW' ? document.getElementById('p10DueDate').value : '';
    if (type === 'BORROW' && !dueDate) return alert('กรุณาระบุกำหนดวันส่งคืนสำหรับการยืมครุภัณฑ์');

    const receiverSig = (inlineSigPad && !inlineSigPad.isEmpty()) ? inlineSigPad.toDataURL() : null;

    showSpinner(true, 'กำลังบันทึกใบส่งของ พ.10 และลายเซ็นดิจิทัล...');
    const payload = {
      items: cart,
      type: type,
      toAgency: toAgency,
      postCode: document.getElementById('p10PostCode').value,
      dueDate: dueDate,
      borrowerEmail: type === 'BORROW' ? document.getElementById('p10BorrowerEmail').value.trim() : '',
      receiverSignature: receiverSig,
      receiverSignerName: toAgency,
      userEmail: currentUser ? currentUser.email : 'Staff'
    };

    callGasBackend("createP10Document", payload, res => {
      showSpinner(false);
      alert('ออกเอกสาร พ.10 เลขที่ ' + res.docNo + ' สำเร็จ!');
      cart = [];
      renderCart();
      if (inlineSigPad) inlineSigPad.clear();
      loadAssetData();
      loadP10DocumentsList(res.docNo);
    }, err => {
      showSpinner(false);
      alert(err.message || String(err));
    });
  }

  function loadP10DocumentsList(autoPreviewDocNo = null) {
    callGasBackend("getAllP10Documents", {}, docs => {
      p10DocsCache = docs || [];
      renderP10Table();

      const sel = document.getElementById('previewP10Select');
      if (sel) {
        sel.innerHTML = '<option value="">-- เลือกใบ พ.10 เพื่อดึงข้อมูล & ลายเซ็น --</option>' +
          p10DocsCache.map(d => `<option value="${d.docNo}">${d.docNo} - ${d.toAgency || '-'}</option>`).join('');
      }

      if (autoPreviewDocNo) {
        openDesignerWithDoc(autoPreviewDocNo);
      }
    });
  }

  function renderP10Table() {
    const statusFilter = document.getElementById('filterP10Status').value;
    const filtered = p10DocsCache.filter(d => {
      if (statusFilter === 'OVERDUE') return d.docStatus === 'ยืมใช้งานอยู่' && isDateOverdue(d.dueDate);
      return !statusFilter || d.docStatus === statusFilter;
    });

    const tbody = document.getElementById('p10DocsTableBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-slate-400">ไม่พบเอกสาร พ.10</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(d => {
      const overdue = d.docStatus === 'ยืมใช้งานอยู่' && isDateOverdue(d.dueDate);
      const hasSig = Boolean(d.receiverSignature);
      const typeLabel = d.type === 'BORROW' ? 'ยืมใช้งาน' : (d.type === 'TRANSFER' ? 'โอนย้าย' : 'ส่งคืน');

      return `
        <tr class="hover:bg-slate-50">
          <td class="p-3 font-bold text-slate-800">${d.docNo}</td>
          <td class="p-3">${typeLabel} (${(d.items || []).length})</td>
          <td class="p-3 font-semibold text-slate-700">${d.toAgency || '-'}</td>
          <td class="p-3 ${overdue ? 'text-red-600 font-bold' : 'text-slate-500'}">${d.dueDate || '-'}${overdue ? ' (เกินกำหนด!)' : ''}</td>
          <td class="p-3">
            ${hasSig
              ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700"><i class="ri-check-line"></i> เซ็นรับแล้ว</span>`
              : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">รอเซ็นรับ</span>`}
          </td>
          <td class="p-3">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${overdue ? 'bg-red-100 text-red-700' : (d.docStatus === 'ส่งคืนสำเร็จ' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-50 text-blue-700')}">
              ${d.docStatus}
            </span>
          </td>
          <td class="p-3 text-right space-x-1 whitespace-nowrap">
            <button onclick="openSignatureModal('${d.docNo}')" class="px-2.5 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg font-bold">
              <i class="ri-quill-pen-line"></i> เซ็นชื่อ
            </button>
            ${d.docStatus === 'ยืมใช้งานอยู่' ? `
              <button onclick="markP10Returned('${d.docNo}')" class="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg font-bold">
                รับคืนครบ
              </button>` : ''}
            <button onclick="openDesignerWithDoc('${d.docNo}')" class="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-bold">
              <i class="ri-file-pdf-line"></i> พิมพ์ PDF
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function openSignatureModal(docNo) {
    activeSignDocNo = docNo;
    const doc = p10DocsCache.find(d => d.docNo === docNo);
    document.getElementById('sigModalSubTitle').innerText = `ใบส่งของ พ.10 เลขที่ ${docNo} (${doc ? doc.toAgency : ''})`;
    document.getElementById('sig_signerName').value = doc ? (doc.toAgency || '') : '';
    document.getElementById('signatureModal').classList.remove('hidden');
    if (modalSigPad) setTimeout(() => modalSigPad.clear(), 120);
  }

  function closeSignatureModal() {
    document.getElementById('signatureModal').classList.add('hidden');
  }

  function submitModalSignature() {
    if (!activeSignDocNo) return;
    if (!modalSigPad || modalSigPad.isEmpty()) return alert('กรุณาใช้นิ้วหรือเมาส์เซ็นชื่อในกรอบก่อนบันทึก');

    const sigBase64 = modalSigPad.toDataURL();
    const role = document.getElementById('sig_role').value;
    const signerName = document.getElementById('sig_signerName').value.trim();

    showSpinner(true, 'กำลังบันทึกลายเซ็นดิจิทัลลงเอกสาร พ.10...');
    callGasBackend("saveP10DigitalSignature", {
      docNo: activeSignDocNo,
      signerRole: role,
      signatureBase64: sigBase64,
      signerName: signerName
    }, () => {
      showSpinner(false);
      closeSignatureModal();
      alert('บันทึกลายเซ็นเรียบร้อยแล้ว ระบบจะวางลายเซ็นลงในฟอร์ม พ.10 อัตโนมัติ');
      loadP10DocumentsList(activeSignDocNo);
    }, err => {
      showSpinner(false);
      alert(err.message || String(err));
    });
  }

  function markP10Returned(docNo) {
    if (!confirm(`ยืนยันการรับคืนครุภัณฑ์ครบถ้วนตามใบ พ.10 เลขที่ ${docNo} ใช่หรือไม่?`)) return;
    showSpinner(true, 'กำลังบันทึกการส่งคืนครุภัณฑ์...');
    callGasBackend("updateP10DocStatus", {
      docNo: docNo,
      docStatus: 'ส่งคืนสำเร็จ',
      statusRemarks: 'รับคืนครบถ้วน',
      userEmail: currentUser ? currentUser.email : 'Staff'
    }, () => {
      showSpinner(false);
      loadAssetData();
      loadP10DocumentsList();
    });
  }

  function openDesignerWithDoc(docNo) {
    switchPage('designerView');
    setTimeout(() => {
      const sel = document.getElementById('previewP10Select');
      if (sel) sel.value = docNo;
      if (typeof previewP10OnCanvas === 'function') previewP10OnCanvas(docNo);
    }, 250);
  }

  // ==========================================
  // 9. STATUS, PHOTO & AUDIT LOG
  // ==========================================
  function applyStatusFilters() {
    const q = document.getElementById('statusSearchInput').value.toLowerCase();
    const filtered = assetDataCache.filter(i => !q || String(i.assetNo).toLowerCase().includes(q) || (i.description1 && i.description1.toLowerCase().includes(q)));
    document.getElementById('statusTableBody').innerHTML = filtered.slice(0, 30).map(item => `
      <tr class="hover:bg-slate-50">
        <td class="p-3 font-bold text-slate-800">${item.assetNo}</td>
        <td class="p-3 text-slate-600">${item.description1 || '-'}</td>
        <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100">${item.current_status}</span></td>
        <td class="p-3 text-slate-500">${item.current_holder || '-'}</td>
        <td class="p-3">${item.attachmentUrl ? `<a href="${item.attachmentUrl}" target="_blank" class="text-blue-600 underline font-bold"><i class="ri-folder-image-line"></i> เปิดอัลบั้มรูป</a>` : '-'}</td>
        <td class="p-3 text-right space-x-1 whitespace-nowrap">
          <button onclick="openStatusModal('${item.assetNo}')" class="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-bold">อัปเดต & ถ่ายรูป</button>
          <button onclick="openHistoryModal('${item.assetNo}')" class="px-2.5 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg font-bold">ประวัติ</button>
        </td>
      </tr>
    `).join('');
  }

  function openStatusModal(assetNo) {
    const item = assetDataCache.find(x => x.assetNo === assetNo);
    if (!item) return;
    document.getElementById('s_assetNo').value = item.assetNo;
    document.getElementById('s_newStatus').value = item.current_status;
    document.getElementById('s_holder').value = item.current_holder !== '-' ? item.current_holder : '';
    document.getElementById('s_remarks').value = item.transfer_remarks || '';
    document.getElementById('s_file').value = '';
    document.getElementById('statusUpdateModal').classList.remove('hidden');
  }
  function closeStatusModal() { document.getElementById('statusUpdateModal').classList.add('hidden'); }

  function submitStatusUpdate() {
    const assetNo = document.getElementById('s_assetNo').value;
    const fileInput = document.getElementById('s_file');
    showSpinner(true, 'กำลังบันทึกสถานะและอัปโหลดรูปภาพ...');

    const sendPayload = (base64 = null) => {
      callGasBackend("updateAssetOperationalStatus", {
        assetNoList: [assetNo],
        status: document.getElementById('s_newStatus').value,
        holder: document.getElementById('s_holder').value,
        remarks: document.getElementById('s_remarks').value,
        imageBase64: base64,
        fileName: 'loc_' + assetNo,
        userEmail: currentUser ? currentUser.email : 'Staff'
      }, () => {
        showSpinner(false);
        closeStatusModal();
        loadAssetData();
      }, err => {
        showSpinner(false);
        alert(err.message || String(err));
      });
    };

    if (fileInput.files.length > 0) {
      const reader = new FileReader();
      reader.onload = e => sendPayload(e.target.result);
      reader.readAsDataURL(fileInput.files[0]);
    } else {
      sendPayload(null);
    }
  }

  function openHistoryModal(assetNo) {
    document.getElementById('historyModalTitle').innerText = 'ประวัติการเคลื่อนไหวครุภัณฑ์: ' + assetNo;
    const body = document.getElementById('historyModalBody');
    body.innerHTML = '<p class="text-slate-400 text-center py-4">กำลังโหลดประวัติ...</p>';
    document.getElementById('historyModal').classList.remove('hidden');

    callGasBackend("getAssetStatusHistory", { assetNo: assetNo }, logs => {
      if (!logs || logs.length === 0) {
        body.innerHTML = '<p class="text-slate-400 text-center py-4">ยังไม่มีประวัติการเปลี่ยนสถานะ</p>';
        return;
      }
      body.innerHTML = logs.map(l => `
        <div class="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
          <div class="flex justify-between text-[11px] text-slate-400">
            <span>ผู้ทำรายการ: ${l.updatedBy || '-'}</span>
            <span>${new Date(l.timestamp).toLocaleString('th-TH')}</span>
          </div>
          <p class="font-bold text-slate-800">${l.fromStatus} <i class="ri-arrow-right-line text-red-600"></i> ${l.toStatus}</p>
          <p class="text-slate-600">ผู้ถือครอง: ${l.holder || '-'}</p>
          ${l.remarks ? `<p class="text-slate-500 italic">หมายเหตุ: ${l.remarks}</p>` : ''}
        </div>
      `).join('');
    });
  }

  // ==========================================
  // 10. MASTER DATA & OVERDUE ALERT SETTINGS UI
  // ==========================================
  function loadMasterData() {
    callGasBackend("getMasterData", {}, data => {
      const classes = (data && data.assetClasses) || [];
      const ccs = (data && data.costCenters) || [];

      document.getElementById('f_assetClass').innerHTML = classes.map(i => `<option value="${i}">${i}</option>`).join('');
      document.getElementById('f_costCenter').innerHTML = ccs.map(i => `<option value="${i}">${i}</option>`).join('');

      document.getElementById('masterClassList').innerHTML = classes.map(c => `
        <li class="flex justify-between items-center p-2 bg-slate-50 rounded-lg border border-slate-200">
          <span>${c}</span>
          <button onclick="deleteMasterItemUI('assetClasses', '${c}')" class="text-red-500 hover:text-red-700"><i class="ri-close-circle-line"></i></button>
        </li>
      `).join('');

      document.getElementById('masterCCList').innerHTML = ccs.map(c => `
        <li class="flex justify-between items-center p-2 bg-slate-50 rounded-lg border border-slate-200">
          <span>${c}</span>
          <button onclick="deleteMasterItemUI('costCenters', '${c}')" class="text-red-500 hover:text-red-700"><i class="ri-close-circle-line"></i></button>
        </li>
      `).join('');
    });
  }

  function addMasterItem(category, inputId) {
    const val = document.getElementById(inputId).value.trim();
    if (!val) return;
    showSpinner(true, 'กำลังบันทึกข้อมูลพื้นฐาน...');
    callGasBackend("saveMasterDataCategory", { category: category, newItem: val }, () => {
      showSpinner(false);
      document.getElementById(inputId).value = '';
      loadMasterData();
    });
  }

  function deleteMasterItemUI(category, itemVal) {
    if (!confirm(`ต้องการลบ "${itemVal}" ออกจากตัวเลือกใช่หรือไม่?`)) return;
    showSpinner(true, 'กำลังลบรายการ...');
    callGasBackend("removeMasterDataItem", { category: category, targetItem: itemVal }, () => {
      showSpinner(false);
      loadMasterData();
    });
  }

  function saveGasApiUrlUI() {
    const inp = document.getElementById("cfg_gasApiUrl");
    if (!inp) return;
    const val = inp.value.trim();
    try {
      if (val) localStorage.setItem("ems_thpost_gas_api_url", val);
      else localStorage.removeItem("ems_thpost_gas_api_url");
    } catch (e) {}
    alert("บันทึก Google Apps Script Web App API URL เรียบร้อยแล้ว");
    refreshAllData();
  }

  function loadAlertConfigUI() {
    const apiInp = document.getElementById("cfg_gasApiUrl");
    if (apiInp) apiInp.value = getGasApiUrl() || "";
    callGasBackend("getAlertSettings", {}, cfg => {
      if (!cfg) return;
      document.getElementById('cfg_adminEmail').value = cfg.adminEmail || '';
      document.getElementById('cfg_alertHour').value = cfg.alertHour !== undefined ? cfg.alertHour : 8;
      document.getElementById('cfg_lineNotifyToken').value = cfg.lineNotifyToken || '';
      document.getElementById('cfg_lineOaToken').value = cfg.lineOaToken || '';
      document.getElementById('cfg_lineTargetId').value = cfg.lineTargetId || '';

      const badge = document.getElementById('triggerStatusBadge');
      if (cfg.triggerActive) {
        badge.className = "px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700";
        badge.innerHTML = `<i class="ri-checkbox-circle-fill"></i> Trigger ทำงานอัตโนมัติทุกวัน (${String(cfg.alertHour).padStart(2, '0')}:00 น.)`;
      } else {
        badge.className = "px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700";
        badge.innerHTML = `<i class="ri-pause-circle-fill"></i> ยังไม่ได้เปิด Trigger อัตโนมัติ`;
      }
    });
  }

  function saveAlertConfigUI() {
    showSpinner(true, 'กำลังบันทึกการตั้งค่าแจ้งเตือน...');
    const cfg = {
      adminEmail: document.getElementById('cfg_adminEmail').value.trim(),
      alertHour: parseInt(document.getElementById('cfg_alertHour').value, 10),
      lineNotifyToken: document.getElementById('cfg_lineNotifyToken').value.trim(),
      lineOaToken: document.getElementById('cfg_lineOaToken').value.trim(),
      lineTargetId: document.getElementById('cfg_lineTargetId').value.trim()
    };
    callGasBackend("saveAlertSettings", cfg, () => {
      showSpinner(false);
      alert('บันทึกการตั้งค่าระบบแจ้งเตือนเรียบร้อยแล้ว');
      loadAlertConfigUI();
    }, err => {
      showSpinner(false);
      alert(err.message || String(err));
    });
  }

  function enableDailyTriggerUI() {
    const hour = document.getElementById('cfg_alertHour').value;
    showSpinner(true, 'กำลังตั้งค่า Time-driven Trigger รายวัน...');
    callGasBackend("setupDailyOverdueTrigger", { hour: hour }, () => {
      showSpinner(false);
      alert('เปิดใช้งาน Trigger ตรวจสอบและแจ้งเตือนครุภัณฑ์เกินกำหนดอัตโนมัติทุกวันเรียบร้อยแล้ว');
      loadAlertConfigUI();
    }, err => {
      showSpinner(false);
      alert(err.message || String(err));
    });
  }

  function disableDailyTriggerUI() {
    showSpinner(true, 'กำลังยกเลิก Trigger...');
    callGasBackend("removeOverdueTrigger", {}, () => {
      showSpinner(false);
      alert('ปิด Trigger อัตโนมัติเรียบร้อยแล้ว');
      loadAlertConfigUI();
    });
  }

  function triggerManualOverdueAlert() {
    showSpinner(true, 'กำลังตรวจสอบรายการเกินกำหนดและส่ง LINE / Email...');
    callGasBackend("checkOverdueBorrowedAssets", { isManualTest: true }, res => {
      showSpinner(false);
      alert(`ตรวจสอบเสร็จสิ้น!\n- พบรายการเกินกำหนด: ${res.overdueCount} รายการ\n- ส่งอีเมลแจ้งเตือน: ${res.emailSentCount} ฉบับ\n- สถานะส่ง LINE: ${res.lineSent ? 'สำเร็จ' : 'ไม่ได้ตั้งค่า Token หรือไม่สำเร็จ'}`);
    }, err => {
      showSpinner(false);
      alert(err.message || String(err));
    });
  }

  // ==========================================
  // 11. QR TAG STICKER WITH OFFICIAL THAILAND POST LOGO
  // ==========================================
  function openBatchQrModal() {
    const list = selectedAssetNos.size > 0 ? Array.from(selectedAssetNos) : filteredAssets.slice(0, 6).map(i => i.assetNo);
    if (list.length === 0) return alert('กรุณาเลือกรายการครุภัณฑ์ก่อนพิมพ์ป้าย QR');

    const grid = document.getElementById('qrStatusTagGrid');
    grid.innerHTML = '';
    list.forEach(assetNo => {
      const item = assetDataCache.find(x => x.assetNo === assetNo) || { assetNo };
      const tagId = 'qr_' + String(assetNo).replace(/[^a-zA-Z0-9]/g, '');
      grid.innerHTML += `
        <div class="border-2 border-slate-900 p-3 rounded-xl flex items-center gap-3 bg-white">
          <div id="${tagId}" class="flex-shrink-0 p-1 border border-slate-200 rounded-lg"></div>
          <div class="overflow-hidden text-left flex-1 space-y-0.5">
            <div class="flex items-center justify-between">
              <img src="${OFFICIAL_THPOST_SVG_URL}" alt="ไปรษณีย์ไทย" class="h-6 w-auto object-contain">
              <span class="px-1.5 py-0.5 bg-slate-900 text-white text-[8px] font-bold rounded">${item.current_status || 'ปกติ'}</span>
            </div>
            <p class="font-extrabold text-sm text-slate-900 leading-tight pt-0.5">${item.assetNo}</p>
            <p class="text-[11px] text-slate-700 truncate">${item.description1 || '-'}</p>
            <p class="text-[9px] text-slate-500">ศูนย์ต้นทุน: ${item.costCenter || 'บธ. ปณท'}</p>
          </div>
        </div>
      `;
      setTimeout(() => {
        const el = document.getElementById(tagId);
        if (el) new QRCode(el, { text: String(assetNo), width: 68, height: 68 });
      }, 100);
    });
    document.getElementById('batchQrModal').classList.remove('hidden');
  }
  function closeBatchQrModal() { document.getElementById('batchQrModal').classList.add('hidden'); }
</script>


<script>
  // ==========================================
  // CANVA-STYLE P.10 DESIGNER (FABRIC.JS + OFFICIAL THPOST LOGO + E-SIGNATURE)
  // ==========================================
  window.p10CanvasInstance = null;
  let savedTemplateJson = null;

  function initP10Canvas() {
    if (typeof fabric === 'undefined') {
      console.error("Fabric.js is not loaded in index.html <head>");
      return null;
    }
    if (window.p10CanvasInstance) {
      window.p10CanvasInstance.calcOffset();
      return window.p10CanvasInstance;
    }

    const cvs = new fabric.Canvas('p10Canvas', {
      backgroundColor: '#ffffff',
      preserveObjectStacking: true
    });
    window.p10CanvasInstance = cvs;

    callGasBackend("getCanvasTemplate", {}, tpl => {
      if (tpl && tpl.objects && tpl.objects.length > 0) {
        savedTemplateJson = tpl;
        cvs.loadFromJSON(tpl, () => {
          cvs.renderAll();
          cvs.calcOffset();
        });
      } else {
        loadDefaultP10Template();
      }
    }, () => {
      loadDefaultP10Template();
    });

    return cvs;
  }

  function loadOfficialLogoImageOntoCanvas(cvs, left, top, targetHeight, callback) {
    const logoSrc = window.THPOST_LOGO_SAFE_URI || OFFICIAL_THPOST_PNG_URL;
    fabric.Image.fromURL(logoSrc, function(img) {
      if (img && img.width) {
        img.scaleToHeight(targetHeight || 62);
        img.set({ left: left, top: top });
        cvs.add(img);
      }
      if (callback) callback(img);
    }, { crossOrigin: 'anonymous' });
  }

  function addCanvasLogo() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    loadOfficialLogoImageOntoCanvas(cvs, 45, 24, 62, (img) => {
      if (img) cvs.setActiveObject(img);
      cvs.renderAll();
    });
  }

  function loadDefaultP10Template() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    cvs.clear();
    cvs.setBackgroundColor('#ffffff', cvs.renderAll.bind(cvs));

    loadOfficialLogoImageOntoCanvas(cvs, 45, 22, 64, () => {
      const title = new fabric.IText('ใบส่งของ / ใบยืม-คืนครุภัณฑ์ (พ.10)', {
        left: 165, top: 34, fontFamily: 'Sarabun', fontSize: 18, fontWeight: 'bold', fill: '#0f172a'
      });
      const subTitle = new fabric.IText('ฝ่ายบริการธุรกิจไปรษณีย์และโลจิสติกส์ บริษัท ไปรษณีย์ไทย จำกัด', {
        left: 165, top: 58, fontFamily: 'Sarabun', fontSize: 12, fill: '#475569'
      });

      const docMeta = new fabric.IText(
        'เลขที่เอกสาร: {{docNo}}                    วันที่ออกเอกสาร: {{date}}\nประเภทรายการ: {{type}}                    กำหนดส่งคืน: {{dueDate}}\nผู้รับ / หน่วยงานปลายทาง: {{toAgency}}',
        { left: 45, top: 102, fontFamily: 'Sarabun', fontSize: 13, fill: '#1e293b', lineHeight: 1.55 }
      );

      const dividerTop = new fabric.Line([45, 178, 550, 178], { stroke: '#ed1c24', strokeWidth: 2 });

      const tableBox = new fabric.Rect({
        left: 45, top: 192, width: 505, height: 420,
        fill: 'transparent', stroke: '#cbd5e1', strokeWidth: 1
      });

      const tableContent = new fabric.IText('รายการครุภัณฑ์ที่ส่งมอบ / ยืมใช้งาน:\n\n{{itemsTable}}', {
        left: 58, top: 205, fontFamily: 'Sarabun', fontSize: 13, fill: '#0f172a', lineHeight: 1.65
      });

      const senderSigPlaceholder = new fabric.IText('{{senderSignature}}', {
        left: 95, top: 655, fontFamily: 'Sarabun', fontSize: 12, fill: '#94a3b8'
      });

      const receiverSigPlaceholder = new fabric.IText('{{receiverSignature}}', {
        left: 365, top: 655, fontFamily: 'Sarabun', fontSize: 12, fill: '#ed1c24', fontWeight: 'bold'
      });

      const signLines = new fabric.IText(
        'ลงชื่อ................................................ผู้ส่ง                    ลงชื่อ................................................ผู้รับสิ่งของ\n        ({{senderName}})                                                    ({{toAgency}})',
        { left: 55, top: 710, fontFamily: 'Sarabun', fontSize: 12, fill: '#1e293b', lineHeight: 1.6 }
      );

      cvs.add(title, subTitle, docMeta, dividerTop, tableBox, tableContent, senderSigPlaceholder, receiverSigPlaceholder, signLines);
      cvs.renderAll();
      savedTemplateJson = cvs.toJSON();
    });
  }

  function resetDefaultCanvasTemplate() {
    if (!confirm('ต้องการรีเซ็ตหน้ากระดาษกลับเป็นฟอร์มมาตรฐานไปรษณีย์ไทยใช่หรือไม่?')) return;
    loadDefaultP10Template();
  }

  function addCanvasText() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    const text = new fabric.IText('คลิกสองครั้งเพื่อพิมพ์ข้อความ', {
      left: 100, top: 250, fontFamily: 'Sarabun', fontSize: 14, fill: '#0f172a'
    });
    cvs.add(text);
    cvs.setActiveObject(text);
  }

  function addCanvasLine() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    const line = new fabric.Line([45, 300, 550, 300], { stroke: '#0f172a', strokeWidth: 1.2 });
    cvs.add(line);
    cvs.setActiveObject(line);
  }

  function addCanvasBox() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    const rect = new fabric.Rect({
      left: 45, top: 320, width: 505, height: 120,
      fill: 'transparent', stroke: '#0f172a', strokeWidth: 1
    });
    cvs.add(rect);
    cvs.setActiveObject(rect);
  }

  function insertPlaceholderTag(tag) {
    const cvs = window.p10CanvasInstance;
    if (!tag || !cvs) return;
    const text = new fabric.IText(tag, {
      left: 140, top: 240, fontFamily: 'Sarabun', fontSize: 13, fontWeight: 'bold', fill: '#ed1c24'
    });
    cvs.add(text);
    cvs.setActiveObject(text);
    document.getElementById('placeholderSelector').value = '';
  }

  function deleteSelectedCanvasObject() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    const active = cvs.getActiveObject();
    if (active) cvs.remove(active);
    else alert('กรุณาคลิกเลือกวัตถุบนหน้ากระดาษก่อนกดลบ');
  }

  function saveP10CanvasTemplate() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    cvs.setZoom(1);
    showSpinner(true, 'กำลังบันทึกเทมเพลตหลักลงฐานข้อมูล...');
    const json = cvs.toJSON();
    savedTemplateJson = json;
    callGasBackend("saveCanvasTemplate", { templateJson: json }, () => {
      showSpinner(false);
      alert('บันทึกเทมเพลตใบ พ.10 เรียบร้อยแล้ว');
    }, err => {
      showSpinner(false);
      alert(err.message || String(err));
    });
  }

  function previewP10OnCanvas(docNo) {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;

    if (!docNo) {
      if (savedTemplateJson) cvs.loadFromJSON(savedTemplateJson, cvs.renderAll.bind(cvs));
      return;
    }

    const doc = p10DocsCache.find(d => d.docNo === docNo);
    if (!doc) return;

    const baseTpl = savedTemplateJson || cvs.toJSON();
    cvs.loadFromJSON(baseTpl, () => {
      const typeThai = doc.type === 'BORROW' ? 'ยืมใช้งาน' : (doc.type === 'TRANSFER' ? 'โอนย้ายครุภัณฑ์' : 'ส่งคืนครุภัณฑ์');
      const dateStr = new Date(doc.createdAt).toLocaleDateString('th-TH');
      const dueStr = doc.dueDate ? new Date(doc.dueDate).toLocaleDateString('th-TH') : '-';

      const itemsText = (doc.items || []).map((itemId, idx) => {
        const no = typeof itemId === 'object' ? itemId.assetNo : itemId;
        const asset = assetDataCache.find(a => a.assetNo === no) || {};
        return `${idx + 1}. รหัส: ${no}  |  ${asset.description1 || 'ครุภัณฑ์ไปรษณีย์ไทย'}  (1 ${asset.unit || 'EA'})`;
      }).join('\n');

      let receiverSigCoords = null;
      let senderSigCoords = null;
      const objectsToRemove = [];

      cvs.getObjects().forEach(obj => {
        if (obj.type === 'i-text' || obj.type === 'text') {
          let txt = obj.text || '';

          if (txt.includes('{{receiverSignature}}')) {
            receiverSigCoords = { left: obj.left, top: obj.top };
            if (doc.receiverSignature) {
              objectsToRemove.push(obj);
              return;
            } else {
              txt = txt.replace(/\{\{receiverSignature\}\}/g, '');
            }
          }

          if (txt.includes('{{senderSignature}}')) {
            senderSigCoords = { left: obj.left, top: obj.top };
            if (doc.senderSignature) {
              objectsToRemove.push(obj);
              return;
            } else {
              txt = txt.replace(/\{\{senderSignature\}\}/g, '');
            }
          }

          txt = txt.replace(/\{\{docNo\}\}/g, doc.docNo || '')
                   .replace(/\{\{date\}\}/g, dateStr)
                   .replace(/\{\{dueDate\}\}/g, dueStr)
                   .replace(/\{\{type\}\}/g, typeThai)
                   .replace(/\{\{toAgency\}\}/g, doc.receiverSignerName || doc.toAgency || '-')
                   .replace(/\{\{itemsTable\}\}/g, itemsText)
                   .replace(/\{\{senderName\}\}/g, doc.senderName || doc.userEmail || 'เจ้าหน้าที่คลัง');
          obj.set('text', txt);
        }
      });

      objectsToRemove.forEach(o => cvs.remove(o));

      if (doc.receiverSignature) {
        const targetLeft = receiverSigCoords ? receiverSigCoords.left - 20 : 345;
        const targetTop = receiverSigCoords ? receiverSigCoords.top - 25 : 640;
        fabric.Image.fromURL(doc.receiverSignature, function(sigImg) {
          sigImg.scaleToWidth(135);
          if (sigImg.getScaledHeight() > 65) sigImg.scaleToHeight(65);
          sigImg.set({ left: targetLeft, top: targetTop });
          cvs.add(sigImg);
          cvs.renderAll();
        });
      }

      if (doc.senderSignature) {
        const sLeft = senderSigCoords ? senderSigCoords.left - 20 : 75;
        const sTop = senderSigCoords ? senderSigCoords.top - 25 : 640;
        fabric.Image.fromURL(doc.senderSignature, function(sigImg) {
          sigImg.scaleToWidth(135);
          if (sigImg.getScaledHeight() > 65) sigImg.scaleToHeight(65);
          sigImg.set({ left: sLeft, top: sTop });
          cvs.add(sigImg);
          cvs.renderAll();
        });
      }

      cvs.renderAll();
    });
  }

  function exportCanvasToPdf() {
    const cvs = window.p10CanvasInstance;
    if (!cvs) return;
    cvs.discardActiveObject();
    cvs.renderAll();

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'pt', 'a4');
    const imgData = cvs.toDataURL({ format: 'png', multiplier: 2 });
    pdf.addImage(imgData, 'PNG', 0, 0, 595, 842);

    const selDoc = document.getElementById('previewP10Select').value;
    const safeName = selDoc ? selDoc.replace(/[^a-zA-Z0-9ก-๙]/g, '_') : 'Template';
    pdf.save(`P10_${safeName}_ThailandPost.pdf`);
  }
</script>
