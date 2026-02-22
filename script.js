/* =====================================================
   INTERNSHIP & PLACEMENT TRACKER — JAVASCRIPT
   Author: AI Assistant
   Description: Full client-side logic for application
                management, LocalStorage persistence,
                Chart.js charts, search/filter/sort,
                dark mode, and modals.
===================================================== */

/* =====================================================
   SECTION 1: STATE & CONSTANTS
===================================================== */

/** LocalStorage key for applications */
const STORAGE_KEY = 'iptApplications';

/** LocalStorage key for dark mode preference */
const DARK_MODE_KEY = 'iptDarkMode';

/** LocalStorage key for current view (card/table) */
const VIEW_KEY = 'iptView';

/** Application status configuration */
const STATUS_CONFIG = {
  Applied:   { color: '#f59e0b', icon: 'fa-paper-plane' },
  Interview: { color: '#3b82f6', icon: 'fa-comments' },
  Rejected:  { color: '#ef4444', icon: 'fa-times-circle' },
  Selected:  { color: '#10b981', icon: 'fa-check-circle' }
};

/** Current view mode ('card' | 'table') */
let currentView = localStorage.getItem(VIEW_KEY) || 'card';

/** ID of the application pending deletion */
let pendingDeleteId = null;

/** Chart.js instances */
let pieChartInstance = null;
let barChartInstance = null;

/* =====================================================
   SECTION 2: LOCALSTORAGE HELPERS
===================================================== */

/**
 * Retrieve all applications from LocalStorage.
 * @returns {Array} Array of application objects
 */
function getApplications() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

/**
 * Save applications array to LocalStorage.
 * @param {Array} apps - Array of application objects
 */
function saveApplications(apps) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
}

/**
 * Generate a unique ID using timestamp + random string.
 * @returns {string} Unique ID
 */
function generateId() {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/* =====================================================
   SECTION 3: SECTION NAVIGATION
===================================================== */

/**
 * Show a specific main section and hide others.
 * @param {'dashboard'|'applications'} sectionId
 */
function showSection(sectionId) {
  // Hide hero only if navigating away from default view
  document.getElementById('heroSection').style.display = 'none';

  // Toggle sections
  document.querySelectorAll('.section').forEach(sec => {
    sec.classList.toggle('hidden', sec.id !== sectionId);
  });

  // Highlight active nav button
  document.querySelectorAll('.btn-nav:not(.btn-add-nav)').forEach(btn => {
    btn.classList.remove('active');
  });
  const activeBtn = document.getElementById(sectionId + 'Btn');
  if (activeBtn) activeBtn.classList.add('active');

  // Scroll to top of page
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Refresh charts when dashboard is shown
  if (sectionId === 'dashboard') {
    updateDashboard();
  }
}

/* =====================================================
   SECTION 4: MODAL MANAGEMENT
===================================================== */

/**
 * Open the add/edit modal and reset the form.
 * @param {string|null} editId - ID of application to edit, or null to add new
 */
function openModal(editId = null) {
  const overlay = document.getElementById('modalOverlay');
  const form = document.getElementById('applicationForm');
  const title = document.getElementById('modalTitle');
  const submitBtn = document.getElementById('submitBtn');

  // Reset form state
  form.reset();
  clearFormErrors();
  document.getElementById('editId').value = '';

  if (editId) {
    // EDIT mode: prefill form fields
    const apps = getApplications();
    const app = apps.find(a => a.id === editId);
    if (!app) return;

    title.innerHTML = '<i class="fas fa-pen-to-square"></i> Edit Application';
    submitBtn.innerHTML = '<i class="fas fa-floppy-disk"></i> Update Application';
    document.getElementById('editId').value = editId;
    document.getElementById('companyName').value = app.company || '';
    document.getElementById('role').value = app.role || '';
    document.getElementById('location').value = app.location || '';
    document.getElementById('package').value = app.package || '';
    document.getElementById('appliedDate').value = app.appliedDate || '';
    document.getElementById('notes').value = app.notes || '';

    // Set status radio
    const radioBtn = form.querySelector(`input[name="status"][value="${app.status}"]`);
    if (radioBtn) radioBtn.checked = true;
  } else {
    // ADD mode
    title.innerHTML = '<i class="fas fa-plus-circle"></i> Add Application';
    submitBtn.innerHTML = '<i class="fas fa-floppy-disk"></i> Save Application';
    // Default date to today
    document.getElementById('appliedDate').value = new Date().toISOString().split('T')[0];
  }

  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Focus the first input
  setTimeout(() => document.getElementById('companyName').focus(), 100);
}

/**
 * Close the add/edit modal.
 */
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.body.style.overflow = '';
  clearFormErrors();
}

/**
 * Handle clicks on modal overlay background (close on outside click).
 * @param {MouseEvent} event
 */
function handleOverlayClick(event) {
  if (event.target === document.getElementById('modalOverlay')) {
    closeModal();
  }
}

/**
 * Open the delete confirmation modal.
 * @param {string} appId - ID of application to delete
 */
function openDeleteModal(appId) {
  pendingDeleteId = appId;
  document.getElementById('deleteModal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

/**
 * Close the delete confirmation modal.
 */
function closeDeleteModal() {
  pendingDeleteId = null;
  document.getElementById('deleteModal').classList.remove('active');
  document.body.style.overflow = '';
}

/* =====================================================
   SECTION 5: FORM VALIDATION
===================================================== */

/**
 * Clear all form error states.
 */
function clearFormErrors() {
  document.querySelectorAll('.form-input.error, .form-textarea.error').forEach(el => {
    el.classList.remove('error');
  });
  document.querySelectorAll('.error-msg.visible').forEach(el => {
    el.classList.remove('visible');
  });
}

/**
 * Validate the application form.
 * @returns {boolean} True if valid
 */
function validateForm() {
  clearFormErrors();
  let isValid = true;

  const company = document.getElementById('companyName');
  if (!company.value.trim()) {
    company.classList.add('error');
    document.getElementById('companyError').classList.add('visible');
    isValid = false;
  }

  const role = document.getElementById('role');
  if (!role.value.trim()) {
    role.classList.add('error');
    document.getElementById('roleError').classList.add('visible');
    isValid = false;
  }

  return isValid;
}

/* =====================================================
   SECTION 6: CRUD OPERATIONS
===================================================== */

/**
 * Handle form submission for add/edit.
 * @param {Event} event
 */
function handleFormSubmit(event) {
  event.preventDefault();
  if (!validateForm()) return;

  const editId = document.getElementById('editId').value;
  const status = document.querySelector('input[name="status"]:checked')?.value || 'Applied';

  const appData = {
    company: document.getElementById('companyName').value.trim(),
    role: document.getElementById('role').value.trim(),
    location: document.getElementById('location').value.trim(),
    package: document.getElementById('package').value.trim(),
    appliedDate: document.getElementById('appliedDate').value,
    status,
    notes: document.getElementById('notes').value.trim(),
    createdAt: editId ? undefined : Date.now() // preserve original date on edit
  };

  const apps = getApplications();

  if (editId) {
    // UPDATE existing application
    const index = apps.findIndex(a => a.id === editId);
    if (index !== -1) {
      appData.createdAt = apps[index].createdAt; // Preserve original date
      apps[index] = { ...apps[index], ...appData };
    }
    saveApplications(apps);
    showToast('Application updated successfully!', 'success');
  } else {
    // CREATE new application
    const newApp = {
      id: generateId(),
      createdAt: Date.now(),
      ...appData
    };
    apps.unshift(newApp); // Add to beginning
    saveApplications(apps);
    showToast('Application added successfully!', 'success');
  }

  closeModal();
  renderApplications();
  updateDashboard();
}

/**
 * Delete an application by ID.
 */
function confirmDelete() {
  if (!pendingDeleteId) return;

  const apps = getApplications().filter(a => a.id !== pendingDeleteId);
  saveApplications(apps);
  closeDeleteModal();
  renderApplications();
  updateDashboard();
  showToast('Application deleted.', 'info');
}

/* =====================================================
   SECTION 7: RENDER APPLICATIONS
===================================================== */

/**
 * Get the currently active filter values.
 * @returns {{search: string, status: string, sort: string}}
 */
function getActiveFilters() {
  return {
    search: (document.getElementById('searchInput')?.value || '').toLowerCase().trim(),
    status: document.getElementById('statusFilter')?.value || 'all',
    sort: document.getElementById('sortBy')?.value || 'newest'
  };
}

/**
 * Filter and sort applications based on current controls.
 * @param {Array} apps - Full applications array
 * @returns {Array} Filtered & sorted array
 */
function applyFiltersAndSort(apps) {
  const { search, status, sort } = getActiveFilters();

  let result = apps.filter(app => {
    const matchesSearch = !search || app.company.toLowerCase().includes(search);
    const matchesStatus = status === 'all' || app.status === status;
    return matchesSearch && matchesStatus;
  });

  result.sort((a, b) => {
    switch (sort) {
      case 'newest':  return b.createdAt - a.createdAt;
      case 'oldest':  return a.createdAt - b.createdAt;
      case 'company': return a.company.localeCompare(b.company);
      case 'status':  return a.status.localeCompare(b.status);
      default:        return 0;
    }
  });

  return result;
}

/**
 * Main render function — renders card or table view.
 */
function renderApplications() {
  const apps = getApplications();
  const filtered = applyFiltersAndSort(apps);

  // Results info
  const resultsInfo = document.getElementById('resultsInfo');
  if (resultsInfo) {
    const { search, status } = getActiveFilters();
    const isFiltered = search || status !== 'all';
    resultsInfo.textContent = isFiltered
      ? `Showing ${filtered.length} of ${apps.length} application${apps.length !== 1 ? 's' : ''}`
      : `${apps.length} application${apps.length !== 1 ? 's' : ''} total`;
  }

  // Show/hide clear search button
  const clearBtn = document.getElementById('clearSearch');
  if (clearBtn) {
    clearBtn.style.display = document.getElementById('searchInput')?.value ? 'flex' : 'none';
  }

  // Empty state
  const emptyState = document.getElementById('emptyState');

  if (currentView === 'card') {
    renderCardView(filtered, apps.length, emptyState);
  } else {
    renderTableView(filtered, apps.length, emptyState);
  }
}

/**
 * Render applications as cards.
 * @param {Array} filtered - Filtered apps
 * @param {number} total - Total app count
 * @param {HTMLElement} emptyState - Empty state element
 */
function renderCardView(filtered, total, emptyState) {
  const grid = document.getElementById('applicationsGrid');
  const tableWrapper = document.getElementById('tableWrapper');
  if (!grid) return;

  grid.classList.remove('hidden');
  if (tableWrapper) tableWrapper.classList.add('hidden');

  if (filtered.length === 0) {
    grid.innerHTML = '';
    if (emptyState) {
      emptyState.style.display = 'block';
      emptyState.querySelector('h3').textContent = total === 0 ? 'No Applications Yet' : 'No Matching Applications';
      emptyState.querySelector('p').textContent = total === 0
        ? 'Start tracking your job applications by clicking the button below.'
        : 'Try adjusting your search or filter criteria.';
    }
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  grid.innerHTML = filtered.map(app => createAppCard(app)).join('');
}

/**
 * Render applications as a table.
 * @param {Array} filtered - Filtered apps
 * @param {number} total - Total app count
 * @param {HTMLElement} emptyState - Empty state element
 */
function renderTableView(filtered, total, emptyState) {
  const tableWrapper = document.getElementById('tableWrapper');
  const grid = document.getElementById('applicationsGrid');
  const tbody = document.getElementById('applicationsTableBody');
  if (!tableWrapper || !tbody) return;

  tableWrapper.classList.remove('hidden');
  if (grid) grid.classList.add('hidden');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    tableWrapper.classList.add('hidden');
    if (emptyState) {
      emptyState.style.display = 'block';
      emptyState.querySelector('h3').textContent = total === 0 ? 'No Applications Yet' : 'No Matching Applications';
      emptyState.querySelector('p').textContent = total === 0
        ? 'Start tracking your job applications by clicking the button below.'
        : 'Try adjusting your search or filter criteria.';
    }
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  tbody.innerHTML = filtered.map(app => createTableRow(app)).join('');
}

/**
 * Build HTML for a single application card.
 * @param {Object} app - Application object
 * @returns {string} HTML string
 */
function createAppCard(app) {
  const initials = app.company.charAt(0).toUpperCase();
  const formattedDate = app.appliedDate ? formatDate(app.appliedDate) : '—';
  const statusIcon = STATUS_CONFIG[app.status]?.icon || 'fa-circle';

  return `
    <article class="app-card status-${app.status}" data-id="${app.id}">
      <div class="app-card-top"></div>
      <div class="app-card-body">
        <div class="app-card-header">
          <div class="company-logo" aria-hidden="true">${initials}</div>
          <div class="company-details">
            <div class="company-name" title="${escapeHtml(app.company)}">${escapeHtml(app.company)}</div>
            <div class="role-name" title="${escapeHtml(app.role)}">${escapeHtml(app.role)}</div>
          </div>
          <span class="status-badge ${app.status}" role="status" aria-label="Status: ${app.status}">
            <i class="fas ${statusIcon}"></i> ${app.status}
          </span>
        </div>

        <div class="app-card-meta">
          ${app.location ? `
            <div class="meta-item">
              <i class="fas fa-location-dot" aria-hidden="true"></i>
              <span>${escapeHtml(app.location)}</span>
            </div>` : ''}
          ${app.package ? `
            <div class="meta-item">
              <i class="fas fa-sack-dollar" aria-hidden="true"></i>
              <span>${escapeHtml(app.package)}</span>
            </div>` : ''}
          <div class="meta-item">
            <i class="fas fa-calendar-days" aria-hidden="true"></i>
            <span>${formattedDate}</span>
          </div>
        </div>

        ${app.notes ? `<div class="app-notes" title="${escapeHtml(app.notes)}">${escapeHtml(app.notes)}</div>` : ''}
      </div>

      <div class="app-card-actions">
        <button class="btn-edit" onclick="openModal('${app.id}')" aria-label="Edit ${escapeHtml(app.company)} application">
          <i class="fas fa-pen-to-square" aria-hidden="true"></i> Edit
        </button>
        <button class="btn-delete" onclick="openDeleteModal('${app.id}')" aria-label="Delete ${escapeHtml(app.company)} application">
          <i class="fas fa-trash" aria-hidden="true"></i> Delete
        </button>
      </div>
    </article>
  `;
}

/**
 * Build HTML for a table row.
 * @param {Object} app - Application object
 * @returns {string} HTML string
 */
function createTableRow(app) {
  const formattedDate = app.appliedDate ? formatDate(app.appliedDate) : '—';
  return `
    <tr>
      <td class="table-company">${escapeHtml(app.company)}</td>
      <td class="table-role">${escapeHtml(app.role)}</td>
      <td>${escapeHtml(app.location || '—')}</td>
      <td>${escapeHtml(app.package || '—')}</td>
      <td>${formattedDate}</td>
      <td>
        <span class="status-badge ${app.status}" role="status">${app.status}</span>
      </td>
      <td>
        <div class="table-actions">
          <button class="table-btn edit" onclick="openModal('${app.id}')" title="Edit" aria-label="Edit ${escapeHtml(app.company)}">
            <i class="fas fa-pen-to-square"></i>
          </button>
          <button class="table-btn delete" onclick="openDeleteModal('${app.id}')" title="Delete" aria-label="Delete ${escapeHtml(app.company)}">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `;
}

/* =====================================================
   SECTION 8: SEARCH & FILTER CONTROLS
===================================================== */

/**
 * Trigger re-render when filters change.
 * Called on input/change events.
 */
function filterApplications() {
  renderApplications();
}

/**
 * Clear the search input and re-render.
 */
function clearSearch() {
  const input = document.getElementById('searchInput');
  if (input) {
    input.value = '';
    input.focus();
  }
  filterApplications();
}

/**
 * Toggle between card and table view.
 * @param {'card'|'table'} view
 */
function setView(view) {
  currentView = view;
  localStorage.setItem(VIEW_KEY, view);

  document.getElementById('cardViewBtn').classList.toggle('active', view === 'card');
  document.getElementById('tableViewBtn').classList.toggle('active', view === 'table');

  renderApplications();
}

/* =====================================================
   SECTION 9: DASHBOARD & CHARTS
===================================================== */

/**
 * Update all dashboard statistics and charts.
 */
function updateDashboard() {
  const apps = getApplications();

  // Count by status
  const counts = { Applied: 0, Interview: 0, Rejected: 0, Selected: 0 };
  apps.forEach(app => {
    if (counts[app.status] !== undefined) counts[app.status]++;
  });

  const total = apps.length;
  const successRate = total > 0 ? Math.round((counts.Selected / total) * 100) : 0;

  // Update summary cards
  setText('totalCount', total);
  setText('interviewCount', counts.Interview);
  setText('rejectedCount', counts.Rejected);
  setText('selectedCount', counts.Selected);
  setText('successRate', `${successRate}%`);

  // Animate counters
  animateCounter('totalCount', total);
  animateCounter('interviewCount', counts.Interview);
  animateCounter('rejectedCount', counts.Rejected);
  animateCounter('selectedCount', counts.Selected);

  // Render charts
  renderPieChart(counts);
  renderBarChart(apps);
  renderRecentApplications(apps);
}

/**
 * Animate a numeric counter element.
 * @param {string} id - Element ID
 * @param {number} target - Target number
 */
function animateCounter(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const start = 0;
  const duration = 600;
  const startTime = performance.now();

  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);

    if (id === 'successRate') {
      el.textContent = `${current}%`;
    } else {
      el.textContent = current;
    }

    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

/**
 * Render the Pie Chart (Status Distribution).
 * @param {{Applied: number, Interview: number, Rejected: number, Selected: number}} counts
 */
function renderPieChart(counts) {
  const canvas = document.getElementById('pieChart');
  const emptyMsg = document.getElementById('pieEmpty');
  if (!canvas) return;

  const total = Object.values(counts).reduce((s, v) => s + v, 0);

  if (total === 0) {
    canvas.style.display = 'none';
    if (emptyMsg) emptyMsg.style.display = 'block';
    if (pieChartInstance) { pieChartInstance.destroy(); pieChartInstance = null; }
    return;
  }

  canvas.style.display = 'block';
  if (emptyMsg) emptyMsg.style.display = 'none';

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  const data = {
    labels: ['Applied', 'Interview', 'Rejected', 'Selected'],
    datasets: [{
      data: [counts.Applied, counts.Interview, counts.Rejected, counts.Selected],
      backgroundColor: [
        'rgba(245, 158, 11, 0.85)',
        'rgba(59, 130, 246, 0.85)',
        'rgba(239, 68, 68, 0.85)',
        'rgba(16, 185, 129, 0.85)'
      ],
      borderColor: [
        '#f59e0b',
        '#3b82f6',
        '#ef4444',
        '#10b981'
      ],
      borderWidth: 2,
      hoverOffset: 10
    }]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: isDark ? '#a0a0c0' : '#374151',
          padding: 16,
          font: { family: 'Inter', size: 12, weight: '500' },
          usePointStyle: true,
          pointStyleWidth: 8
        }
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.parsed;
            const percent = total > 0 ? Math.round((value / total) * 100) : 0;
            return ` ${context.label}: ${value} (${percent}%)`;
          }
        },
        backgroundColor: isDark ? '#1e1d30' : '#ffffff',
        titleColor: isDark ? '#f0f0ff' : '#1e1b4b',
        bodyColor: isDark ? '#a0a0c0' : '#6b7280',
        borderColor: isDark ? '#2e2d4a' : '#e5e7eb',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 10
      }
    },
    animation: { animateRotate: true, duration: 700 }
  };

  if (pieChartInstance) {
    pieChartInstance.data = data;
    pieChartInstance.options = options;
    pieChartInstance.update();
  } else {
    pieChartInstance = new Chart(canvas, { type: 'doughnut', data, options });
  }
}

/**
 * Render the Bar Chart (Monthly Applications).
 * @param {Array} apps - All applications
 */
function renderBarChart(apps) {
  const canvas = document.getElementById('barChart');
  const emptyMsg = document.getElementById('barEmpty');
  if (!canvas) return;

  if (apps.length === 0) {
    canvas.style.display = 'none';
    if (emptyMsg) emptyMsg.style.display = 'block';
    if (barChartInstance) { barChartInstance.destroy(); barChartInstance = null; }
    return;
  }

  canvas.style.display = 'block';
  if (emptyMsg) emptyMsg.style.display = 'none';

  // Build monthly counts for the last 6 months
  const monthlyData = getMonthlyData(apps);
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  const data = {
    labels: monthlyData.labels,
    datasets: [{
      label: 'Applications',
      data: monthlyData.values,
      backgroundColor: 'rgba(99, 102, 241, 0.75)',
      borderColor: '#6366f1',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
      hoverBackgroundColor: 'rgba(99, 102, 241, 0.95)'
    }]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#1e1d30' : '#ffffff',
        titleColor: isDark ? '#f0f0ff' : '#1e1b4b',
        bodyColor: isDark ? '#a0a0c0' : '#6b7280',
        borderColor: isDark ? '#2e2d4a' : '#e5e7eb',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 10,
        callbacks: {
          label: (ctx) => ` ${ctx.parsed.y} application${ctx.parsed.y !== 1 ? 's' : ''}`
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: isDark ? '#a0a0c0' : '#6b7280',
          font: { family: 'Inter', size: 11 }
        },
        border: { color: isDark ? '#2e2d4a' : '#e5e7eb' }
      },
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
          color: isDark ? '#a0a0c0' : '#6b7280',
          font: { family: 'Inter', size: 11 }
        },
        grid: { color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' },
        border: { color: isDark ? '#2e2d4a' : '#e5e7eb', dash: [4, 4] }
      }
    },
    animation: { duration: 700 }
  };

  if (barChartInstance) {
    barChartInstance.data = data;
    barChartInstance.options = options;
    barChartInstance.update();
  } else {
    barChartInstance = new Chart(canvas, { type: 'bar', data, options });
  }
}

/**
 * Compute monthly application counts for the last 6 months.
 * @param {Array} apps - All applications
 * @returns {{labels: string[], values: number[]}}
 */
function getMonthlyData(apps) {
  const months = [];
  const now = new Date();

  // Build 6-month window labels
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
      count: 0
    });
  }

  // Count applications per month
  apps.forEach(app => {
    const date = app.appliedDate
      ? new Date(app.appliedDate)
      : new Date(app.createdAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const month = months.find(m => m.key === key);
    if (month) month.count++;
  });

  return {
    labels: months.map(m => m.label),
    values: months.map(m => m.count)
  };
}

/**
 * Render the 5 most recent applications in the dashboard.
 * @param {Array} apps - All applications (unsorted)
 */
function renderRecentApplications(apps) {
  const container = document.getElementById('recentApplications');
  if (!container) return;

  // Sort by creation time, take 5 most recent
  const recent = [...apps]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  if (recent.length === 0) {
    container.innerHTML = `
      <div class="empty-state small">
        <i class="fas fa-inbox"></i>
        <p>No recent applications</p>
      </div>`;
    return;
  }

  container.innerHTML = recent.map(app => `
    <div class="recent-item">
      <div class="recent-item-left">
        <div class="recent-company-initial" aria-hidden="true">${app.company.charAt(0).toUpperCase()}</div>
        <div class="recent-info">
          <div class="recent-company">${escapeHtml(app.company)}</div>
          <div class="recent-role">${escapeHtml(app.role)}</div>
        </div>
      </div>
      <span class="status-badge ${app.status}">${app.status}</span>
    </div>
  `).join('');
}

/* =====================================================
   SECTION 10: DARK MODE
===================================================== */

/**
 * Toggle dark/light mode and persist the preference.
 */
function toggleDarkMode() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  const newTheme = isDark ? 'light' : 'dark';

  html.setAttribute('data-theme', newTheme);
  localStorage.setItem(DARK_MODE_KEY, newTheme);

  // Update icon
  const icon = document.getElementById('darkIcon');
  if (icon) {
    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }

  // Re-render charts with updated colors
  updateDashboard();

  showToast(newTheme === 'dark' ? 'Dark mode enabled' : 'Light mode enabled', 'info');
}

/**
 * Apply saved dark mode preference on page load.
 */
function applySavedTheme() {
  const saved = localStorage.getItem(DARK_MODE_KEY);
  if (saved === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    const icon = document.getElementById('darkIcon');
    if (icon) icon.className = 'fas fa-sun';
  }
}

/* =====================================================
   SECTION 11: TOAST NOTIFICATIONS
===================================================== */

/** Toast auto-hide timer */
let toastTimer = null;

/**
 * Show a toast notification.
 * @param {string} message - Message to display
 * @param {'success'|'error'|'info'|'warning'} type - Toast type
 */
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  // Clear existing timer
  if (toastTimer) clearTimeout(toastTimer);

  // Set icon and content
  const icons = {
    success: 'fa-circle-check',
    error: 'fa-circle-xmark',
    info: 'fa-circle-info',
    warning: 'fa-triangle-exclamation'
  };

  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
  toast.className = `toast ${type} show`;

  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

/* =====================================================
   SECTION 12: SCROLL TO TOP
===================================================== */

/**
 * Smooth scroll to top of page.
 */
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Show/hide scroll-to-top button based on scroll position.
 */
function handleScroll() {
  const btn = document.getElementById('scrollTop');
  if (btn) {
    btn.classList.toggle('visible', window.scrollY > 300);
  }
}

/* =====================================================
   SECTION 13: UTILITY FUNCTIONS
===================================================== */

/**
 * Safely set text content of an element.
 * @param {string} id - Element ID
 * @param {string|number} value - Value to set
 */
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} str - Raw string
 * @returns {string} Escaped string
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Format a date string (YYYY-MM-DD) to a readable format.
 * @param {string} dateStr - ISO date string
 * @returns {string} Formatted date
 */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

/* =====================================================
   SECTION 14: KEYBOARD SHORTCUTS
===================================================== */

/**
 * Handle global keyboard events.
 * @param {KeyboardEvent} e
 */
function handleKeydown(e) {
  // Escape key closes any open modal
  if (e.key === 'Escape') {
    if (document.getElementById('modalOverlay').classList.contains('active')) closeModal();
    if (document.getElementById('deleteModal').classList.contains('active')) closeDeleteModal();
  }

  // Ctrl/Cmd + K focuses search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    const search = document.getElementById('searchInput');
    if (search && !document.getElementById('applications').classList.contains('hidden')) {
      search.focus();
    }
  }
}

/* =====================================================
   SECTION 15: SEED DATA (DEMO)
===================================================== */

/**
 * Load demo data if LocalStorage is empty.
 * Helps new users see the app in action immediately.
 */
function loadDemoDataIfEmpty() {
  const apps = getApplications();
  if (apps.length > 0) return;

  const now = Date.now();
  const DAY = 86400000;

  const demoApps = [
    {
      id: generateId(),
      company: 'Google',
      role: 'SDE Intern',
      location: 'Bangalore',
      package: '₹80,000/month',
      appliedDate: formatDateForStorage(now - 2 * DAY),
      status: 'Interview',
      notes: 'Cleared OA round. Technical interview scheduled for next week.',
      createdAt: now - 2 * DAY
    },
    {
      id: generateId(),
      company: 'Microsoft',
      role: 'Software Engineer',
      location: 'Hyderabad',
      package: '25 LPA',
      appliedDate: formatDateForStorage(now - 5 * DAY),
      status: 'Applied',
      notes: 'Applied through campus drive. Waiting for shortlist.',
      createdAt: now - 5 * DAY
    },
    {
      id: generateId(),
      company: 'Amazon',
      role: 'SDE-1',
      location: 'Bengaluru',
      package: '28 LPA',
      appliedDate: formatDateForStorage(now - 10 * DAY),
      status: 'Selected',
      notes: 'Offer letter received! Start date: Feb 1st.',
      createdAt: now - 10 * DAY
    },
    {
      id: generateId(),
      company: 'Infosys',
      role: 'Systems Engineer',
      location: 'Pune',
      package: '4.5 LPA',
      appliedDate: formatDateForStorage(now - 15 * DAY),
      status: 'Rejected',
      notes: 'Rejected after final round interview. Got feedback for improvement.',
      createdAt: now - 15 * DAY
    },
    {
      id: generateId(),
      company: 'Flipkart',
      role: 'Backend Engineer Intern',
      location: 'Remote',
      package: '₹50,000/month',
      appliedDate: formatDateForStorage(now - 20 * DAY),
      status: 'Applied',
      notes: '',
      createdAt: now - 20 * DAY
    },
    {
      id: generateId(),
      company: 'Zomato',
      role: 'Data Analyst',
      location: 'Delhi',
      package: '12 LPA',
      appliedDate: formatDateForStorage(now - 25 * DAY),
      status: 'Interview',
      notes: 'HR round done. Technical round pending.',
      createdAt: now - 25 * DAY
    }
  ];

  saveApplications(demoApps);
}

/**
 * Format a timestamp to YYYY-MM-DD string.
 * @param {number} timestamp
 * @returns {string}
 */
function formatDateForStorage(timestamp) {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* =====================================================
   SECTION 16: INITIALIZATION
===================================================== */

/**
 * Main initialization — runs on DOMContentLoaded.
 */
function init() {
  // Apply saved theme
  applySavedTheme();

  // Apply saved view
  setView(currentView);

  // Load demo data for first-time users
  loadDemoDataIfEmpty();

  // Render initial applications list
  renderApplications();

  // Update dashboard stats
  updateDashboard();

  // Attach event listeners
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('scroll', handleScroll);

  // Handle back/forward with the hero section
  // Default: show dashboard
  showSection('dashboard');
}

// Kick off the app
document.addEventListener('DOMContentLoaded', init);
