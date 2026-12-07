(() => {
  'use strict';

  const formatKRW = (n) => `₩${n.toLocaleString('ko-KR')}`;

  // 1. Hero Angle Switcher
  const heroImg = document.getElementById('heroMainImage');
  const angleBtns = document.querySelectorAll('.angle-btn');

  angleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      angleBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const nextSrc = btn.dataset.img;
      if (heroImg && nextSrc) {
        heroImg.style.opacity = '0.25';
        setTimeout(() => {
          heroImg.src = nextSrc;
          heroImg.style.opacity = '1';
        }, 140);
      }
    });
  });

  // 2. Package Layer Explorer
  const layerMap = {
    bag: {
      img: './bag-only-front.png',
      caption: 'STEP 1 · 가방 본체 1개 (데일리 토트백 & 내부 스캐너 내장)'
    },
    display: {
      img: './bag-with-display.png',
      caption: 'STEP 2 · 가방 본체 + 클립형 디스플레이 1개 장착'
    },
    full: {
      img: './bag-full-front.png',
      caption: 'STEP 3 · 풀세트 구성 (가방 + 클립형 디스플레이 + 키링 세트)'
    }
  };

  const layerImage = document.getElementById('layerImage');
  const layerCaption = document.getElementById('layerCaption');
  const layerBtns = document.querySelectorAll('.layer-btn');

  layerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      layerBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const entry = layerMap[btn.dataset.layer];
      if (entry && layerImage && layerCaption) {
        layerImage.style.opacity = '0.25';
        setTimeout(() => {
          layerImage.src = entry.img;
          layerCaption.textContent = entry.caption;
          layerImage.style.opacity = '1';
        }, 140);
      }
    });
  });

  // 3. Interactive Barcode Scanner & Clip Display Simulator
  const MART_CATALOG = [
    { id: 'milk', name: '저지방 우유 900ml', category: '유제품', price: 3200, originalPrice: 3800, saleMart: 'M마트 -15%', inChecklist: true },
    { id: 'yogurt', name: '그릭 요거트 400g', category: '유제품', price: 5900, originalPrice: 7400, saleMart: 'M마트 -20%', inChecklist: true },
    { id: 'salad', name: '유기농 로메인 샐러드', category: '신선식품', price: 4800, originalPrice: 4800, saleMart: '', inChecklist: true },
    { id: 'avocado', name: '페루산 아보카도 3입', category: '신선식품', price: 6500, originalPrice: 8200, saleMart: 'H마트 -21%', inChecklist: false },
    { id: 'olive', name: '엑스트라버진 올리브오일', category: '식료품', price: 18900, originalPrice: 22000, saleMart: 'L마트 -14%', inChecklist: false },
    { id: 'detergent', name: '친환경 세탁세제 1.5L', category: '생활용품', price: 12500, originalPrice: 12500, saleMart: '', inChecklist: true }
  ];

  let budgetLimit = 35000;
  let cart = [
    { ...MART_CATALOG[0], uid: 1 },
    { ...MART_CATALOG[1], uid: 2 }
  ];
  let uidCounter = 3;
  let activeScreenTab = 'budget';
  let alerts = [];

  const martGrid = document.getElementById('martItemsGrid');
  const receiptList = document.getElementById('receiptList');
  const totalCountText = document.getElementById('totalCountText');
  const totalSavedText = document.getElementById('totalSavedText');
  const totalSpentText = document.getElementById('totalSpentText');
  const budgetRange = document.getElementById('budgetLimitRange');
  const budgetLimitText = document.getElementById('budgetLimitText');
  const scannerFlashBar = document.getElementById('scannerFlashBar');
  const scannerLogText = document.getElementById('scannerLogText');
  const scrStatusTag = document.getElementById('scrStatusTag');
  const scrBody = document.getElementById('scrBody');
  const alertCountBadge = document.getElementById('alertCountBadge');
  const liveAlertBox = document.getElementById('liveAlertBox');
  const alertTitle = document.getElementById('alertTitle');
  const alertMessage = document.getElementById('alertMessage');
  const clipHardwareWrap = document.getElementById('clipHardwareWrap');

  function recomputeAlerts(lastAddedItem) {
    alerts = [];
    const totalSpent = cart.reduce((sum, item) => sum + item.price, 0);

    // Check duplicate items in cart
    const counts = {};
    cart.forEach((item) => {
      counts[item.id] = (counts[item.id] || 0) + 1;
    });
    Object.entries(counts).forEach(([id, qty]) => {
      if (qty > 1) {
        const found = MART_CATALOG.find((m) => m.id === id);
        alerts.push({
          type: 'warn',
          title: '중복 구매 경고 알림',
          msg: `'${found.name}' 상품이 이미 ${qty}개 담겨 있어요. 꼭 필요한 수량인지 확인해 주세요.`
        });
      }
    });

    if (totalSpent > budgetLimit) {
      alerts.push({
        type: 'danger',
        title: '목표 예산 초과 경고!',
        msg: `목표 예산(${formatKRW(budgetLimit)})을 ${formatKRW(totalSpent - budgetLimit)} 초과했습니다.`
      });
    } else if (lastAddedItem && totalSpent >= budgetLimit * 0.85) {
      alerts.push({
        type: 'warn',
        title: '예산 85% 도달 안내',
        msg: `남은 예산은 ${formatKRW(budgetLimit - totalSpent)}입니다.`
      });
    }
  }

  function renderMartCatalog() {
    if (!martGrid) return;
    martGrid.innerHTML = '';
    MART_CATALOG.forEach((item) => {
      const qtyInBag = cart.filter((c) => c.id === item.id).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mart-item-btn ${qtyInBag > 0 ? 'in-bag' : ''}`;
      btn.innerHTML = `
        <div class="mi-top">
          <span class="mi-name">${item.name}</span>
          ${
            qtyInBag > 0
              ? `<span class="mi-badge dup">${qtyInBag}개 담김</span>`
              : item.saleMart
              ? `<span class="mi-badge sale">${item.saleMart}</span>`
              : ''
          }
        </div>
        <span class="mi-price">${formatKRW(item.price)}</span>
        <span class="mi-cat">${item.category}${item.inChecklist ? ' · 체크리스트' : ''}</span>
      `;
      btn.addEventListener('click', () => handleScanItem(item));
      martGrid.appendChild(btn);
    });
  }

  function handleScanItem(item) {
    cart.push({ ...item, uid: uidCounter++ });
    if (scannerFlashBar && scannerLogText) {
      scannerFlashBar.classList.add('scanning');
      scannerLogText.textContent = `내장 스캐너 인식 완료: ${item.name} (${formatKRW(item.price)})`;
      setTimeout(() => scannerFlashBar.classList.remove('scanning'), 480);
    }
    recomputeAlerts(item);
    renderAllSimulator();
  }

  function renderClipScreen() {
    if (!scrBody) return;
    const totalSpent = cart.reduce((sum, item) => sum + item.price, 0);
    const pct = Math.min(100, Math.round((totalSpent / budgetLimit) * 100));
    const isOver = totalSpent > budgetLimit;

    if (alertCountBadge) {
      alertCountBadge.textContent = String(alerts.length);
      alertCountBadge.style.display = alerts.length > 0 ? 'inline-block' : 'none';
    }

    if (activeScreenTab === 'budget') {
      if (scrStatusTag) scrStatusTag.textContent = isOver ? '예산 초과!' : '실시간 지출';
      scrBody.innerHTML = `
        <div class="scr-amount-label">현재 장바구니 합계 (목표 ${formatKRW(budgetLimit)})</div>
        <div class="scr-amount" style="color:${isOver ? '#E46A61' : '#1F2430'}">${formatKRW(totalSpent)}</div>
        <div class="scr-progress-track">
          <div class="scr-progress-fill ${isOver ? 'over' : ''}" style="width:${pct}%"></div>
        </div>
        <div class="scr-meta-row">
          <span>${isOver ? '예산 초과' : '남은 예산 ' + formatKRW(Math.max(0, budgetLimit - totalSpent))}</span>
          <span>${Math.round((totalSpent / budgetLimit) * 100)}%</span>
        </div>
      `;
    } else if (activeScreenTab === 'checklist') {
      if (scrStatusTag) scrStatusTag.textContent = '구매 체크리스트';
      const checklistItems = MART_CATALOG.filter((m) => m.inChecklist);
      scrBody.innerHTML = `
        <ul class="scr-checklist">
          ${checklistItems
            .map((item) => {
              const done = cart.some((c) => c.id === item.id);
              return `<li class="${done ? 'checked' : ''}">
                <span>${done ? '☑' : '☐'} ${item.name}</span>
                <strong>${formatKRW(item.price)}</strong>
              </li>`;
            })
            .join('')}
        </ul>
      `;
    } else {
      if (scrStatusTag) scrStatusTag.textContent = '경고 및 알림';
      if (alerts.length === 0) {
        scrBody.innerHTML = `
          <div style="text-align:center; font-size:0.8rem; color:#586174;">
            <strong style="display:block; color:#2D7A47; margin-bottom:4px;">합리적 소비 유지 중</strong>
            예산 초과 또는 중복 구매 알림이 없습니다.
          </div>
        `;
      } else {
        scrBody.innerHTML = `
          <ul class="scr-checklist">
            ${alerts
              .map(
                (a) => `<li style="background:${a.type === 'danger' ? '#FDF0EE' : '#FEF7EA'}; color:#1F2430;">
                  <span><strong>${a.title}</strong><br/>${a.msg}</span>
                </li>`
              )
              .join('')}
          </ul>
        `;
      }
    }

    // Update live alert banner under display
    if (liveAlertBox && alertTitle && alertMessage) {
      if (alerts.length > 0) {
        const topAlert = alerts[alerts.length - 1];
        liveAlertBox.hidden = false;
        liveAlertBox.className = `live-alert-box ${topAlert.type === 'warn' ? 'warn' : ''}`;
        alertTitle.textContent = topAlert.title;
        alertMessage.textContent = topAlert.msg;
      } else {
        liveAlertBox.hidden = true;
      }
    }
  }

  function renderReceipt() {
    if (!receiptList) return;
    if (cart.length === 0) {
      receiptList.innerHTML = '<div class="receipt-empty">아직 스캔된 상품이 없습니다.<br/>왼쪽 상품을 눌러 가방에 담아보세요.</div>';
    } else {
      receiptList.innerHTML = '';
      cart.forEach((item) => {
        const row = document.createElement('div');
        row.className = 'receipt-row';
        row.innerHTML = `
          <div>
            <span class="rr-name">${item.name}</span>
            <span class="rr-meta">${item.category}${item.saleMart ? ` · ${item.saleMart}` : ''}</span>
          </div>
          <div class="rr-right">
            <strong>${formatKRW(item.price)}</strong>
            <button type="button" class="rr-remove" aria-label="${item.name} 빼기">×</button>
          </div>
        `;
        row.querySelector('.rr-remove').addEventListener('click', () => {
          cart = cart.filter((c) => c.uid !== item.uid);
          recomputeAlerts();
          renderAllSimulator();
        });
        receiptList.appendChild(row);
      });
    }

    const totalSpent = cart.reduce((s, i) => s + i.price, 0);
    const totalSaved = cart.reduce((s, i) => s + Math.max(0, i.originalPrice - i.price), 0);
    if (totalCountText) totalCountText.textContent = `${cart.length}개`;
    if (totalSavedText) totalSavedText.textContent = `-${formatKRW(totalSaved)}`;
    if (totalSpentText) totalSpentText.textContent = formatKRW(totalSpent);
  }

  function renderAllSimulator() {
    renderMartCatalog();
    renderClipScreen();
    renderReceipt();
    if (activeAppTab === 'history') {
      renderPhoneContent('history');
    }
  }

  // Screen Tab Switchers
  document.querySelectorAll('.scr-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.scr-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeScreenTab = tab.dataset.scrtab;
      renderClipScreen();
    });
  });

  // Physical Angle Toggles for Clip Display
  document.querySelectorAll('.mini-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.mini-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      if (!clipHardwareWrap) return;
      clipHardwareWrap.classList.remove('mode-tilt', 'mode-rotate');
      if (pill.dataset.tilt === 'tilt') clipHardwareWrap.classList.add('mode-tilt');
      if (pill.dataset.tilt === 'rotate') clipHardwareWrap.classList.add('mode-rotate');
    });
  });

  // Budget Slider
  if (budgetRange && budgetLimitText) {
    budgetRange.addEventListener('input', (e) => {
      budgetLimit = Number(e.target.value);
      budgetLimitText.textContent = formatKRW(budgetLimit);
      recomputeAlerts();
      renderClipScreen();
    });
  }

  // Reset Button
  const simResetBtn = document.getElementById('simResetBtn');
  if (simResetBtn) {
    simResetBtn.addEventListener('click', () => {
      cart = [];
      alerts = [];
      if (scannerLogText) scannerLogText.textContent = '장바구니가 비워졌습니다. 새 상품을 스캔해 보세요.';
      renderAllSimulator();
    });
  }

  // 4. Smartphone App Tabs
  let activeAppTab = 'history';
  const phoneContent = document.getElementById('phoneContent');

  function renderPhoneContent(tabKey) {
    if (!phoneContent) return;
    activeAppTab = tabKey;

    if (tabKey === 'history') {
      const byCat = { 유제품: 0, 신선식품: 0, 식료품: 0, 생활용품: 0 };
      cart.forEach((item) => {
        byCat[item.category] = (byCat[item.category] || 0) + item.price;
      });
      const total = Math.max(1, Object.values(byCat).reduce((a, b) => a + b, 0));
      const colors = {
        유제품: '#88A8EA',
        신선식품: '#7EC394',
        식료품: '#B8A8EB',
        생활용품: '#D9A773'
      };

      phoneContent.innerHTML = `
        <div class="app-card">
          <h4>카테고리별 장보기 금액 분류</h4>
          <div class="cat-bar-row">
            ${Object.entries(byCat)
              .map(([cat, amt]) => {
                const w = cart.length === 0 ? 0 : Math.round((amt / total) * 100);
                return `<div>
                  <div class="cat-item-head">
                    <span>${cat}</span>
                    <span>${formatKRW(amt)} (${w}%)</span>
                  </div>
                  <div class="cat-track">
                    <div class="cat-fill" style="width:${w}%; background:${colors[cat]}"></div>
                  </div>
                </div>`;
              })
              .join('')}
          </div>
        </div>
        <div class="app-card">
          <h4>최근 저장된 장보기 내역</h4>
          <div class="sale-item-row">
            <span>오늘의 실시간 장바구니</span>
            <strong>${formatKRW(cart.reduce((s, i) => s + i.price, 0))}</strong>
          </div>
          <div class="sale-item-row">
            <span>12월 03일 · M마트</span>
            <strong>₩42,300</strong>
          </div>
        </div>
      `;
    } else if (tabKey === 'sale') {
      phoneContent.innerHTML = `
        <div class="app-card">
          <h4>주변 마트 연계 실시간 세일 상품</h4>
          <div class="sale-item-row">
            <div>
              <strong>그릭 요거트 400g</strong><br/>
              <span class="mart-pill">M마트 · 20% 세일</span>
            </div>
            <strong>₩5,900</strong>
          </div>
          <div class="sale-item-row">
            <div>
              <strong>페루산 아보카도 3입</strong><br/>
              <span class="mart-pill">H마트 · 21% 세일</span>
            </div>
            <strong>₩6,500</strong>
          </div>
          <div class="sale-item-row">
            <div>
              <strong>엑스트라버진 올리브오일</strong><br/>
              <span class="mart-pill">L마트 · 14% 세일</span>
            </div>
            <strong>₩18,900</strong>
          </div>
        </div>
        <div class="app-card" style="background:#EBF1FD; border-color:transparent;">
          <p style="margin:0; font-size:0.78rem; color:#3E5894;">
            연동된 마트의 행사 상품을 스캔하면 디스플레이에서 즉시 할인 절약 금액이 반영됩니다.
          </p>
        </div>
      `;
    } else {
      phoneContent.innerHTML = `
        <div class="app-card">
          <h4>자주 사는 제품 · 구매 주기 알림</h4>
          <div class="rec-item-row">
            <div>
              <strong>저지방 우유 900ml</strong><br/>
              <span class="cycle-pill">평균 7일 주기 · 오늘 구매 추천</span>
            </div>
            <span style="color:#6284CF; font-weight:700;">알림 ON</span>
          </div>
          <div class="rec-item-row">
            <div>
              <strong>유기농 로메인 샐러드</strong><br/>
              <span class="cycle-pill">평균 5일 주기 · D-1</span>
            </div>
            <span style="color:#6284CF; font-weight:700;">알림 ON</span>
          </div>
          <div class="rec-item-row">
            <div>
              <strong>친환경 세탁세제 1.5L</strong><br/>
              <span class="cycle-pill">평균 30일 주기 · D-2</span>
            </div>
            <span style="color:#6284CF; font-weight:700;">알림 ON</span>
          </div>
        </div>
        <div class="app-card" style="background:#F2EEFC; border-color:transparent;">
          <p style="margin:0; font-size:0.78rem; color:#52418F;">
            주기가 도래한 상품은 클립 디스플레이의 구매 목록 체크리스트로 자동 전송됩니다.
          </p>
        </div>
      `;
    }

    document.querySelectorAll('.app-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.apptab === tabKey);
    });
    document.querySelectorAll('.pn-item').forEach((nav) => {
      nav.classList.toggle('active', nav.dataset.apptabNav === tabKey);
    });
  }

  document.querySelectorAll('.app-tab').forEach((btn) => {
    btn.addEventListener('click', () => renderPhoneContent(btn.dataset.apptab));
  });
  document.querySelectorAll('.pn-item').forEach((nav) => {
    nav.addEventListener('click', () => renderPhoneContent(nav.dataset.apptabNav));
  });

  // 5. Launch Notification Modal
  const notifyModal = document.getElementById('notifyModal');
  const openModalBtn = document.getElementById('openNotifyModalBtn');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const notifyForm = document.getElementById('notifyForm');
  const modalSuccess = document.getElementById('modalSuccess');

  if (openModalBtn && notifyModal) {
    openModalBtn.addEventListener('click', () => {
      notifyModal.hidden = false;
    });
  }
  if (closeModalBtn && notifyModal) {
    closeModalBtn.addEventListener('click', () => {
      notifyModal.hidden = true;
    });
  }
  if (notifyModal) {
    notifyModal.addEventListener('click', (e) => {
      if (e.target === notifyModal) notifyModal.hidden = true;
    });
  }
  if (notifyForm && modalSuccess) {
    notifyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      modalSuccess.hidden = false;
      notifyForm.reset();
    });
  }

  // Initial Render
  recomputeAlerts();
  renderAllSimulator();
  renderPhoneContent('history');
})();
