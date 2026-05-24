/* ========================================
   CalorieFlow — Application Logic
   ======================================== */

(function () {
  'use strict';

  // ─── Constants ───
  const STORAGE_KEYS = {
    FOOD_LOG: 'cf_food_log',
    SETTINGS: 'cf_settings',
    WEEKLY: 'cf_weekly_data',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const PRESETS = [
    { name: 'Banana', emoji: '🍌', calories: 105, protein: 1.3, carbs: 27, fat: 0.4, meal: 'snack' },
    { name: 'Chicken Breast', emoji: '🍗', calories: 165, protein: 31, carbs: 0, fat: 3.6, meal: 'lunch' },
    { name: 'Rice (1 cup)', emoji: '🍚', calories: 206, protein: 4.3, carbs: 45, fat: 0.4, meal: 'lunch' },
    { name: 'Egg (Boiled)', emoji: '🥚', calories: 78, protein: 6, carbs: 0.6, fat: 5.3, meal: 'breakfast' },
    { name: 'Greek Yogurt', emoji: '🥛', calories: 100, protein: 17, carbs: 6, fat: 0.7, meal: 'snack' },
    { name: 'Salmon Fillet', emoji: '🐟', calories: 208, protein: 20, carbs: 0, fat: 13, meal: 'dinner' },
    { name: 'Avocado (Half)', emoji: '🥑', calories: 120, protein: 1.5, carbs: 6, fat: 11, meal: 'lunch' },
    { name: 'Oatmeal (1 cup)', emoji: '🥣', calories: 154, protein: 5, carbs: 27, fat: 2.6, meal: 'breakfast' },
    { name: 'Apple', emoji: '🍎', calories: 95, protein: 0.5, carbs: 25, fat: 0.3, meal: 'snack' },
    { name: 'Protein Shake', emoji: '🥤', calories: 130, protein: 25, carbs: 5, fat: 2, meal: 'snack' },
    { name: 'Pasta (1 cup)', emoji: '🍝', calories: 220, protein: 8, carbs: 43, fat: 1.3, meal: 'dinner' },
    { name: 'Mixed Salad', emoji: '🥗', calories: 150, protein: 5, carbs: 12, fat: 9, meal: 'lunch' },
  ];

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // ─── State ───
  let settings = { ...DEFAULT_SETTINGS };
  let foodLog = [];
  let activeFilter = 'all';

  // ─── DOM References ───
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    headerDate: $('#header-date'),
    progressRingFill: $('#progress-ring-fill'),
    progressConsumed: $('#progress-consumed'),
    progressGoal: $('#progress-goal'),
    progressStatus: $('#progress-status'),
    macroProtein: $('#macro-protein'),
    macroCarbs: $('#macro-carbs'),
    macroFat: $('#macro-fat'),
    macroRemaining: $('#macro-remaining'),
    barProtein: $('#bar-protein'),
    barCarbs: $('#bar-carbs'),
    barFat: $('#bar-fat'),
    barRemaining: $('#bar-remaining'),
    foodForm: $('#food-form'),
    foodName: $('#food-name'),
    foodCalories: $('#food-calories'),
    foodProtein: $('#food-protein'),
    foodCarbs: $('#food-carbs'),
    foodFat: $('#food-fat'),
    foodMeal: $('#food-meal'),
    foodLogList: $('#food-log-list'),
    emptyState: $('#empty-state'),
    mealFilterTabs: $('#meal-filter-tabs'),
    weeklyChart: $('#weekly-chart'),
    presetsGrid: $('#presets-grid'),
    btnSettings: $('#btn-settings'),
    modalOverlay: $('#modal-overlay'),
    btnCloseModal: $('#btn-close-modal'),
    settingCalorieGoal: $('#setting-calorie-goal'),
    settingProteinGoal: $('#setting-protein-goal'),
    settingCarbsGoal: $('#setting-carbs-goal'),
    settingFatGoal: $('#setting-fat-goal'),
    btnSaveSettings: $('#btn-save-settings'),
    btnClearData: $('#btn-clear-data'),
    toastContainer: $('#toast-container'),
  };

  // ─── Utilities ───
  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // ─── LocalStorage ───
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (raw) {
        settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      settings = { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  function loadFoodLog() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FOOD_LOG);
      if (raw) {
        const all = JSON.parse(raw);
        const todayKey = getTodayKey();
        foodLog = all[todayKey] || [];
      }
    } catch {
      foodLog = [];
    }
  }

  function saveFoodLog() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FOOD_LOG);
      const all = raw ? JSON.parse(raw) : {};
      all[getTodayKey()] = foodLog;
      localStorage.setItem(STORAGE_KEYS.FOOD_LOG, JSON.stringify(all));
    } catch {
      // storage full fallback
      const obj = {};
      obj[getTodayKey()] = foodLog;
      localStorage.setItem(STORAGE_KEYS.FOOD_LOG, JSON.stringify(obj));
    }
  }

  function getWeeklyData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FOOD_LOG);
      const all = raw ? JSON.parse(raw) : {};
      const result = [];
      const today = new Date();

      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const dayLog = all[key] || [];
        const totalCal = dayLog.reduce((sum, item) => sum + (item.calories || 0), 0);
        result.push({
          date: d,
          dayName: DAY_NAMES[d.getDay()],
          calories: totalCal,
          isToday: i === 0,
        });
      }
      return result;
    } catch {
      return [];
    }
  }

  // ─── Toast ───
  function showToast(message, icon = '✅') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2800);
  }

  // ─── Render Functions ───
  function renderHeader() {
    dom.headerDate.textContent = formatDate(new Date());
  }

  function calculateTotals() {
    return foodLog.reduce(
      (acc, item) => ({
        calories: acc.calories + (item.calories || 0),
        protein: acc.protein + (item.protein || 0),
        carbs: acc.carbs + (item.carbs || 0),
        fat: acc.fat + (item.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  function renderProgress() {
    const totals = calculateTotals();
    const pct = clamp(totals.calories / settings.calorieGoal, 0, 1);
    const circumference = 2 * Math.PI * 78; // r=78
    const offset = circumference * (1 - pct);

    dom.progressRingFill.style.strokeDasharray = circumference;
    dom.progressRingFill.style.strokeDashoffset = offset;

    // Animate the number
    animateNumber(dom.progressConsumed, totals.calories);
    dom.progressGoal.textContent = settings.calorieGoal;

    // Status message
    const remaining = settings.calorieGoal - totals.calories;
    if (totals.calories === 0) {
      dom.progressStatus.textContent = 'Start logging your meals!';
    } else if (remaining > 0) {
      dom.progressStatus.textContent = `${remaining} kcal remaining — keep going! 💪`;
    } else if (remaining === 0) {
      dom.progressStatus.textContent = 'Goal reached! Perfect! 🎯';
    } else {
      dom.progressStatus.textContent = `${Math.abs(remaining)} kcal over goal ⚠️`;
    }
  }

  function renderMacros() {
    const totals = calculateTotals();

    dom.macroProtein.textContent = `${Math.round(totals.protein)}g`;
    dom.macroCarbs.textContent = `${Math.round(totals.carbs)}g`;
    dom.macroFat.textContent = `${Math.round(totals.fat)}g`;

    const remaining = Math.max(0, settings.calorieGoal - totals.calories);
    dom.macroRemaining.textContent = `${remaining}`;

    // Bars
    const proteinPct = clamp(totals.protein / settings.proteinGoal, 0, 1) * 100;
    const carbsPct = clamp(totals.carbs / settings.carbsGoal, 0, 1) * 100;
    const fatPct = clamp(totals.fat / settings.fatGoal, 0, 1) * 100;
    const remainingPct = clamp(remaining / settings.calorieGoal, 0, 1) * 100;

    dom.barProtein.style.width = proteinPct + '%';
    dom.barCarbs.style.width = carbsPct + '%';
    dom.barFat.style.width = fatPct + '%';
    dom.barRemaining.style.width = remainingPct + '%';
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const duration = 500;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value;

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = target;
        el.classList.add('number-pop');
        setTimeout(() => el.classList.remove('number-pop'), 300);
      }
    }

    requestAnimationFrame(update);
  }

  function renderFoodLog() {
    const filtered =
      activeFilter === 'all' ? foodLog : foodLog.filter((item) => item.meal === activeFilter);

    if (filtered.length === 0) {
      dom.foodLogList.innerHTML = '';
      const emptyEl = document.createElement('div');
      emptyEl.className = 'empty-state';
      emptyEl.id = 'empty-state';

      if (activeFilter !== 'all' && foodLog.length > 0) {
        emptyEl.innerHTML = `
          <div class="empty-icon">🔍</div>
          <p>No ${activeFilter} entries yet.</p>
          <span>Log a ${activeFilter} to see it here!</span>
        `;
      } else {
        emptyEl.innerHTML = `
          <div class="empty-icon">🍽️</div>
          <p>No meals logged yet today.</p>
          <span>Add your first meal to get started!</span>
        `;
      }
      dom.foodLogList.appendChild(emptyEl);
      return;
    }

    dom.foodLogList.innerHTML = '';
    // Show newest first
    const sorted = [...filtered].reverse();

    sorted.forEach((item, index) => {
      const el = document.createElement('div');
      el.className = 'food-item';
      el.style.animationDelay = `${index * 0.04}s`;

      const metaParts = [];
      if (item.protein) metaParts.push(`P: ${item.protein}g`);
      if (item.carbs) metaParts.push(`C: ${item.carbs}g`);
      if (item.fat) metaParts.push(`F: ${item.fat}g`);

      const timeStr = item.time || '';

      el.innerHTML = `
        <div class="food-item-dot ${item.meal}"></div>
        <div class="food-item-info">
          <div class="food-item-name">${escapeHtml(item.name)}</div>
          <div class="food-item-meta">
            <span>${timeStr}</span>
            ${metaParts.length ? '<span>' + metaParts.join(' · ') + '</span>' : ''}
          </div>
        </div>
        <div class="food-item-calories">${item.calories} <span>kcal</span></div>
        <button class="food-item-delete" data-id="${item.id}" title="Remove" aria-label="Remove ${escapeHtml(item.name)}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      `;

      dom.foodLogList.appendChild(el);
    });
  }

  function renderWeeklyChart() {
    const weekData = getWeeklyData();
    if (!weekData.length) return;

    const maxCal = Math.max(settings.calorieGoal, ...weekData.map((d) => d.calories));
    dom.weeklyChart.innerHTML = '';

    weekData.forEach((day) => {
      const col = document.createElement('div');
      col.className = 'chart-day';

      const barHeight = maxCal > 0 ? (day.calories / maxCal) * 100 : 0;
      const isOver = day.calories > settings.calorieGoal;

      col.innerHTML = `
        <div class="chart-bar-wrapper">
          <div class="chart-bar ${isOver ? 'over-goal' : ''}" style="height: ${Math.max(barHeight, 3)}%">
            <div class="chart-bar-tooltip">${day.calories} kcal</div>
          </div>
        </div>
        <span class="chart-label ${day.isToday ? 'today' : ''}">${day.dayName}</span>
      `;

      dom.weeklyChart.appendChild(col);
    });
  }

  function renderPresets() {
    dom.presetsGrid.innerHTML = '';
    PRESETS.forEach((preset) => {
      const card = document.createElement('div');
      card.className = 'preset-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <span class="preset-emoji">${preset.emoji}</span>
        <div class="preset-info">
          <span class="preset-name">${preset.name}</span>
          <span class="preset-kcal">${preset.calories} kcal</span>
        </div>
      `;

      card.addEventListener('click', () => addPreset(preset));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          addPreset(preset);
        }
      });

      dom.presetsGrid.appendChild(card);
    });
  }

  function renderSettingsModal() {
    dom.settingCalorieGoal.value = settings.calorieGoal;
    dom.settingProteinGoal.value = settings.proteinGoal;
    dom.settingCarbsGoal.value = settings.carbsGoal;
    dom.settingFatGoal.value = settings.fatGoal;
  }

  function renderAll() {
    renderHeader();
    renderProgress();
    renderMacros();
    renderFoodLog();
    renderWeeklyChart();
  }

  // ─── Helpers ───
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  function getCurrentTimeStr() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  // ─── Actions ───
  function addFood(data) {
    const entry = {
      id: generateId(),
      name: data.name.trim(),
      calories: Math.round(Number(data.calories) || 0),
      protein: Math.round((Number(data.protein) || 0) * 10) / 10,
      carbs: Math.round((Number(data.carbs) || 0) * 10) / 10,
      fat: Math.round((Number(data.fat) || 0) * 10) / 10,
      meal: data.meal || 'snack',
      time: getCurrentTimeStr(),
      timestamp: Date.now(),
    };

    foodLog.push(entry);
    saveFoodLog();
    renderAll();
    showToast(`Added ${entry.name} (${entry.calories} kcal)`, '🍽️');
  }

  function removeFood(id) {
    const item = foodLog.find((f) => f.id === id);
    if (!item) return;
    foodLog = foodLog.filter((f) => f.id !== id);
    saveFoodLog();
    renderAll();
    showToast(`Removed ${item.name}`, '🗑️');
  }

  function addPreset(preset) {
    addFood({
      name: preset.name,
      calories: preset.calories,
      protein: preset.protein,
      carbs: preset.carbs,
      fat: preset.fat,
      meal: preset.meal,
    });
  }

  // ─── Event Listeners ───
  function setupEventListeners() {
    // Food form submit
    dom.foodForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = dom.foodName.value.trim();
      const calories = dom.foodCalories.value;

      if (!name || !calories) return;

      addFood({
        name,
        calories,
        protein: dom.foodProtein.value,
        carbs: dom.foodCarbs.value,
        fat: dom.foodFat.value,
        meal: dom.foodMeal.value,
      });

      dom.foodForm.reset();
      dom.foodName.focus();
    });

    // Delete food item (delegation)
    dom.foodLogList.addEventListener('click', (e) => {
      const btn = e.target.closest('.food-item-delete');
      if (btn) {
        const id = btn.dataset.id;
        removeFood(id);
      }
    });

    // Meal filter tabs
    dom.mealFilterTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if (!tab) return;

      $$('.tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeFilter = tab.dataset.filter;
      renderFoodLog();
    });

    // Settings modal
    dom.btnSettings.addEventListener('click', () => {
      renderSettingsModal();
      dom.modalOverlay.classList.add('active');
    });

    dom.btnCloseModal.addEventListener('click', () => {
      dom.modalOverlay.classList.remove('active');
    });

    dom.modalOverlay.addEventListener('click', (e) => {
      if (e.target === dom.modalOverlay) {
        dom.modalOverlay.classList.remove('active');
      }
    });

    // Save settings
    dom.btnSaveSettings.addEventListener('click', () => {
      settings.calorieGoal = Math.max(500, parseInt(dom.settingCalorieGoal.value) || 2000);
      settings.proteinGoal = Math.max(1, parseInt(dom.settingProteinGoal.value) || 150);
      settings.carbsGoal = Math.max(1, parseInt(dom.settingCarbsGoal.value) || 250);
      settings.fatGoal = Math.max(1, parseInt(dom.settingFatGoal.value) || 65);

      saveSettings();
      renderAll();
      dom.modalOverlay.classList.remove('active');
      showToast('Settings saved!', '⚙️');
    });

    // Clear data
    dom.btnClearData.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        localStorage.removeItem(STORAGE_KEYS.FOOD_LOG);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        foodLog = [];
        settings = { ...DEFAULT_SETTINGS };
        renderAll();
        renderSettingsModal();
        dom.modalOverlay.classList.remove('active');
        showToast('All data cleared!', '🗑️');
      }
    });

    // Keyboard: Escape to close modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.modalOverlay.classList.contains('active')) {
        dom.modalOverlay.classList.remove('active');
      }
    });
  }

  // ─── Initialization ───
  function init() {
    loadSettings();
    loadFoodLog();
    setupEventListeners();
    renderAll();
    renderPresets();
    renderSettingsModal();
  }

  // Start the app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
