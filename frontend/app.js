const state = {
  dashboard: null,
  finance: null,
  projects: [],
  currentProject: null,
  currentUser: null,
  currentView: 'project',
  filters: {
    status: 'all',
    manager: 'all',
    dateFrom: '',
    dateTo: '',
    keyword: ''
  }
};

const els = {
  statsGrid: document.querySelector('#statsGrid'),
  projectList: document.querySelector('#projectList'),
  detailView: document.querySelector('#detailView'),
  emptyState: document.querySelector('#emptyState'),
  detailCode: document.querySelector('#detailCode'),
  detailTitle: document.querySelector('#detailTitle'),
  detailMeta: document.querySelector('#detailMeta'),
  detailStatus: document.querySelector('#detailStatus'),
  detailMetrics: document.querySelector('#detailMetrics'),
  stageList: document.querySelector('#stageList'),
  inspectionRecords: document.querySelector('#inspectionRecords'),
  paymentRecords: document.querySelector('#paymentRecords'),
  activityList: document.querySelector('#activityList'),
  toast: document.querySelector('#toast'),
  keywordInput: document.querySelector('#keywordInput'),
  statusFilter: document.querySelector('#statusFilter'),
  projectForm: document.querySelector('#projectForm'),
  stageForm: document.querySelector('#stageForm'),
  inspectionForm: document.querySelector('#inspectionForm'),
  paymentForm: document.querySelector('#paymentForm'),

  loginModal: document.querySelector('#loginModal'),
  loginForm: document.querySelector('#loginForm'),
  loginBtn: document.querySelector('#loginBtn'),
  logoutBtn: document.querySelector('#logoutBtn'),
  userInfo: document.querySelector('#userInfo'),
  userName: document.querySelector('#userName'),
  userRole: document.querySelector('#userRole'),

  managerFilter: document.querySelector('#managerFilter'),
  dashboardStatusFilter: document.querySelector('#dashboardStatusFilter'),
  dateFromFilter: document.querySelector('#dateFromFilter'),
  dateToFilter: document.querySelector('#dateToFilter'),
  resetFilters: document.querySelector('#resetFilters'),

  viewProject: document.querySelector('#viewProject'),
  viewFinance: document.querySelector('#viewFinance'),
  projectViewSection: document.querySelector('#projectView'),
  financeView: document.querySelector('#financeView'),

  finTotalContract: document.querySelector('#finTotalContract'),
  finTotalPaid: document.querySelector('#finTotalPaid'),
  finToReceive: document.querySelector('#finToReceive'),
  finOverdue: document.querySelector('#finOverdue'),
  finAcceptedRate: document.querySelector('#finAcceptedRate'),
  finPaidRate: document.querySelector('#finPaidRate'),
  financeTableBody: document.querySelector('#financeTableBody'),
  finSumContract: document.querySelector('#finSumContract'),
  finSumAccepted: document.querySelector('#finSumAccepted'),
  finSumPaid: document.querySelector('#finSumPaid'),
  finSumToReceive: document.querySelector('#finSumToReceive'),
  finSumOverdue: document.querySelector('#finSumOverdue')
};

const stageStatus = {
  planned: '待开工',
  doing: '施工中',
  inspection: '待验收',
  accepted: '已验收',
  paid: '已付款'
};

const inspectionResult = {
  passed: '通过',
  rework: '退回整改'
};

function yuan(value) {
  return Number(value || 0).toLocaleString('zh-CN');
}

function dateText(value) {
  if (!value) return '-';
  return String(value).slice(0, 10);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.add('hidden'), 2600);
}

function filterParams() {
  const p = {};
  for (const [k, v] of Object.entries(state.filters)) {
    if (v && v !== 'all') p[k] = v;
  }
  return new URLSearchParams(p);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || '请求失败');
  }
  return data;
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function loadManagers() {
  try {
    const managers = await api('/api/managers');
    const options = ['<option value="all">全部项目经理</option>'];
    managers.forEach(m => {
      options.push(`<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`);
    });
    els.managerFilter.innerHTML = options.join('');
    applyUserDefaultFilters();
  } catch (e) {}
}

function applyUserDefaultFilters() {
  if (!state.currentUser) return;
  if (state.currentUser.role === 'manager' && state.currentUser.manager) {
    els.managerFilter.value = state.currentUser.manager;
    state.filters.manager = state.currentUser.manager;
  }
}

async function loadAll(keepSelection = true) {
  const params = filterParams();
  const promises = [
    api(`/api/dashboard?${params}`),
    api(`/api/projects?${params}`),
    api('/api/activities')
  ];
  if (state.currentView === 'finance') {
    promises.push(api(`/api/finance?${params}`));
  }
  const [dashboard, projects, activities, finance] = await Promise.all(promises);
  state.dashboard = dashboard;
  state.projects = projects;
  if (finance) state.finance = finance;

  if (keepSelection && state.currentProject) {
    const exists = projects.find(project => project.id === state.currentProject.id);
    state.currentProject = exists ? await api(`/api/projects/${state.currentProject.id}`) : projects[0] || null;
  } else {
    state.currentProject = projects[0] || null;
  }

  renderDashboard();
  renderProjects();
  renderDetail();
  renderActivities(activities);
  if (state.currentView === 'finance') {
    renderFinance();
  }
}

async function loadFinance() {
  const params = filterParams();
  state.finance = await api(`/api/finance?${params}`);
  renderFinance();
}

function renderDashboard() {
  const d = state.dashboard || {};
  const stats = [
    ['项目总数', d.totalProjects ?? 0],
    ['施工中', d.runningProjects ?? 0],
    ['待验收节点', d.pendingInspection ?? 0],
    ['整改次数', d.reworkCount ?? 0],
    ['已收款', `${yuan(d.totalPaid ?? 0)} 元`],
    ['未收款', `${yuan(d.outstandingAmount ?? 0)} 元`]
  ];
  els.statsGrid.innerHTML = stats.map(([label, value]) => `
    <article class="stat">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join('');
}

function renderFinance() {
  const f = state.finance;
  if (!f) return;
  const s = f.summary || {};
  els.finTotalContract.textContent = `${yuan(s.totalContract)} 元`;
  els.finTotalPaid.textContent = `${yuan(s.totalPaid)} 元`;
  els.finToReceive.textContent = `${yuan(s.toReceive)} 元`;
  els.finOverdue.textContent = `${yuan(s.overdue)} 元`;
  els.finAcceptedRate.textContent = `验收率 ${s.acceptedRate ?? 0}%`;
  els.finPaidRate.textContent = `回款率 ${s.paidRate ?? 0}%`;

  const rows = (f.byProject || []).map(p => `
    <tr>
      <td>${escapeHtml(p.code)}</td>
      <td>${escapeHtml(p.name)}</td>
      <td>${escapeHtml(p.manager)}</td>
      <td><span class="chip">${escapeHtml(p.statusText)}</span></td>
      <td class="num">${yuan(p.contractAmount)}</td>
      <td class="num">${yuan(p.acceptedAmount)}</td>
      <td class="num">${yuan(p.paidAmount)}</td>
      <td class="num ${p.toReceive > 0 ? 'warn' : ''}">${yuan(p.toReceive)}</td>
      <td class="num ${p.overdue > 0 ? 'danger' : ''}">${yuan(p.overdue)}</td>
    </tr>
  `).join('');
  els.financeTableBody.innerHTML = rows || '<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:24px;">暂无数据</td></tr>';

  let sumC = 0, sumA = 0, sumP = 0, sumT = 0, sumO = 0;
  (f.byProject || []).forEach(p => {
    sumC += Number(p.contractAmount) || 0;
    sumA += Number(p.acceptedAmount) || 0;
    sumP += Number(p.paidAmount) || 0;
    sumT += Number(p.toReceive) || 0;
    sumO += Number(p.overdue) || 0;
  });
  els.finSumContract.textContent = yuan(sumC) + ' 元';
  els.finSumAccepted.textContent = yuan(sumA) + ' 元';
  els.finSumPaid.textContent = yuan(sumP) + ' 元';
  els.finSumToReceive.textContent = yuan(sumT) + ' 元';
  els.finSumOverdue.textContent = yuan(sumO) + ' 元';
}

function renderProjects() {
  if (!state.projects.length) {
    els.projectList.innerHTML = '<div class="empty"><p>暂无项目</p></div>';
    return;
  }
  els.projectList.innerHTML = state.projects.map(project => `
    <button class="project-item ${state.currentProject?.id === project.id ? 'active' : ''}" data-project-id="${project.id}">
      <div class="project-title-row">
        <h3>${escapeHtml(project.name)}</h3>
        <span class="chip">${escapeHtml(project.statusText)}</span>
      </div>
      <p>${escapeHtml(project.owner)} · ${escapeHtml(project.address)} · ${escapeHtml(project.manager)}</p>
      <div class="progress" title="进度 ${project.progress}%">
        <i style="--value:${project.progress}%"></i>
      </div>
      <div class="project-foot">
        <span>合同 ${yuan(project.contractAmount)} 元</span>
        <span>已收 ${yuan(project.paidAmount)} 元</span>
      </div>
    </button>
  `).join('');
}

function renderDetail() {
  const project = state.currentProject;
  if (!project) {
    els.detailView.classList.add('hidden');
    els.emptyState.classList.remove('hidden');
    return;
  }

  els.emptyState.classList.add('hidden');
  els.detailView.classList.remove('hidden');
  els.detailCode.textContent = project.code;
  els.detailTitle.textContent = project.name;
  els.detailMeta.textContent = `${project.owner} · ${project.phone} · ${project.address} · 项目经理：${project.manager}`;
  els.detailStatus.textContent = project.statusText;

  els.detailMetrics.innerHTML = [
    ['合同金额', `${yuan(project.contractAmount)} 元`],
    ['已收款', `${yuan(project.paidAmount)} 元`],
    ['已验收产值', `${yuan(project.acceptedAmount)} 元`],
    ['整体进度', `${project.progress}%`]
  ].map(([label, value]) => `
    <div class="metric">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `).join('');

  renderStages(project);
  renderSelectOptions(project);
  renderRecords(project);
}

function renderStages(project) {
  if (!project.stages.length) {
    els.stageList.innerHTML = '<div class="empty"><p>还没有施工节点</p></div>';
    return;
  }
  els.stageList.innerHTML = project.stages.map(stage => {
    const paidAmount = project.payments
      .filter(payment => payment.stageId === stage.id)
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
    return `
      <article class="stage-card">
        <div class="stage-title-row">
          <div>
            <h3>${stage.sequence}. ${escapeHtml(stage.title)}</h3>
            <p>${escapeHtml(stage.note || '暂无备注')}</p>
          </div>
          <span class="chip">${stageStatus[stage.status] || stage.status}</span>
        </div>
        <div class="progress" title="进度 ${stage.progress}%">
          <i style="--value:${stage.progress}%"></i>
        </div>
        <div class="stage-grid">
          <div><span>责任方</span><strong>${escapeHtml(stage.owner)}</strong></div>
          <div><span>计划周期</span><strong>${dateText(stage.planStart)} 至 ${dateText(stage.planEnd)}</strong></div>
          <div><span>节点金额</span><strong>${yuan(stage.amount)} 元</strong></div>
          <div><span>已付款</span><strong>${yuan(paidAmount)} 元</strong></div>
        </div>
        <div class="stage-actions">
          <input class="small-input" type="number" min="0" max="100" value="${stage.progress}" data-progress="${stage.id}" title="进度百分比" />
          <button class="secondary-btn" data-stage-action="${stage.id}" data-status="doing">施工中</button>
          <button class="secondary-btn" data-stage-action="${stage.id}" data-status="inspection">提验收</button>
          <button class="secondary-btn" data-stage-action="${stage.id}" data-status="accepted">直接验收</button>
        </div>
      </article>
    `;
  }).join('');
}

function renderSelectOptions(project) {
  const allStages = project.stages;
  const payableStages = allStages.filter(stage => ['accepted', 'paid'].includes(stage.status));
  const stageOptions = allStages.map(stage => `<option value="${stage.id}">${stage.sequence}. ${escapeHtml(stage.title)}（${stageStatus[stage.status]}）</option>`).join('');
  const payableOptions = payableStages.map(stage => `<option value="${stage.id}">${stage.sequence}. ${escapeHtml(stage.title)}（可付 ${yuan(stage.amount)} 元）</option>`).join('');
  els.inspectionForm.stageId.innerHTML = stageOptions || '<option value="">暂无节点</option>';
  els.paymentForm.stageId.innerHTML = payableOptions || '<option value="">暂无可付款节点</option>';
}

function renderRecords(project) {
  els.inspectionRecords.innerHTML = project.inspections.length
    ? project.inspections.map(item => {
      const stage = project.stages.find(s => s.id === item.stageId);
      return `
        <article class="record">
          <strong>${escapeHtml(stage?.title || '未知节点')} · ${inspectionResult[item.result] || item.result}</strong>
          <p>${escapeHtml(item.issues || '无问题说明')}</p>
          <div class="record-meta">
            <span>${escapeHtml(item.inspector)} · ${dateText(item.inspectedAt)}</span>
            ${item.fixDeadline ? `<span class="danger">整改截止 ${dateText(item.fixDeadline)}</span>` : ''}
          </div>
        </article>
      `;
    }).join('')
    : '<div class="record"><p>暂无验收记录</p></div>';

  els.paymentRecords.innerHTML = project.payments.length
    ? project.payments.map(item => {
      const stage = project.stages.find(s => s.id === item.stageId);
      return `
        <article class="record">
          <strong>${escapeHtml(item.type)} · ${yuan(item.amount)} 元</strong>
          <p>${escapeHtml(stage?.title || '未知节点')} · ${escapeHtml(item.note || '无备注')}</p>
          <div class="record-meta">
            <span>${escapeHtml(item.payer)} · ${escapeHtml(item.method)}</span>
            <span>${dateText(item.paidAt)}</span>
          </div>
        </article>
      `;
    }).join('')
    : '<div class="record"><p>暂无付款记录</p></div>';
}

function renderActivities(activities) {
  els.activityList.innerHTML = activities.length
    ? activities.map(item => `
      <article class="activity">
        <div><strong>${escapeHtml(item.projectName)}</strong> ${escapeHtml(item.text)}</div>
        <time>${dateText(item.createdAt)}</time>
      </article>
    `).join('')
    : '<div class="activity">暂无动态</div>';
}

async function selectProject(projectId) {
  state.currentProject = await api(`/api/projects/${projectId}`);
  renderProjects();
  renderDetail();
}

async function patchStage(stageId, payload) {
  state.currentProject = await api(`/api/stages/${stageId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
  await loadAll(true);
}

function setDefaultDates() {
  for (const input of document.querySelectorAll('input[type="date"]')) {
    if (!input.value) input.value = today();
  }
}

function switchView(view) {
  state.currentView = view;
  els.viewProject.classList.toggle('active', view === 'project');
  els.viewFinance.classList.toggle('active', view === 'finance');
  els.projectViewSection.classList.toggle('hidden', view !== 'project');
  els.financeView.classList.toggle('hidden', view !== 'finance');
  loadAll(true).catch(error => showToast(error.message));
}

function showLogin() {
  els.loginModal.classList.remove('hidden');
}

function hideLogin() {
  els.loginModal.classList.add('hidden');
  els.loginForm.reset();
}

async function doLogin(username, password) {
  try {
    const user = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    state.currentUser = user;
    sessionStorage.setItem('currentUser', JSON.stringify(user));
    els.userName.textContent = user.name;
    els.userRole.textContent = user.roleName;
    els.userInfo.classList.remove('hidden');
    els.loginBtn.classList.add('hidden');
    hideLogin();
    if (user.role === 'manager' && user.manager) {
      state.filters.manager = user.manager;
      els.managerFilter.value = user.manager;
      els.statusFilter.value = 'all';
      state.filters.status = 'all';
      els.dashboardStatusFilter.value = 'all';
    }
    showToast(`欢迎，${user.name}（${user.roleName}）`);
    if (user.defaultView) {
      switchView(user.defaultView);
    } else {
      loadAll(true);
    }
  } catch (e) {
    showToast(e.message);
  }
}

function doLogout() {
  state.currentUser = null;
  sessionStorage.removeItem('currentUser');
  els.userInfo.classList.add('hidden');
  els.loginBtn.classList.remove('hidden');
  state.filters.manager = 'all';
  els.managerFilter.value = 'all';
  switchView('project');
  showToast('已退出登录');
}

function restoreLogin() {
  try {
    const saved = sessionStorage.getItem('currentUser');
    if (!saved) return;
    const user = JSON.parse(saved);
    state.currentUser = user;
    els.userName.textContent = user.name;
    els.userRole.textContent = user.roleName;
    els.userInfo.classList.remove('hidden');
    els.loginBtn.classList.add('hidden');
    if (user.role === 'manager' && user.manager) {
      state.filters.manager = user.manager;
    }
  } catch (e) {}
}

document.querySelector('#refreshBtn').addEventListener('click', () => {
  loadAll(true).then(() => showToast('数据已刷新')).catch(error => showToast(error.message));
});

document.querySelector('#newProjectToggle').addEventListener('click', () => {
  els.projectForm.classList.toggle('hidden');
  setDefaultDates();
});

document.querySelector('[data-close-project]').addEventListener('click', () => {
  els.projectForm.classList.add('hidden');
});

document.querySelector('#stageToggle').addEventListener('click', () => {
  els.stageForm.classList.toggle('hidden');
  setDefaultDates();
});

els.keywordInput.addEventListener('input', event => {
  state.filters.keyword = event.target.value.trim();
  window.clearTimeout(els.keywordInput.timer);
  els.keywordInput.timer = window.setTimeout(() => loadAll(false), 250);
});

els.statusFilter.addEventListener('change', event => {
  state.filters.status = event.target.value;
  loadAll(false).catch(error => showToast(error.message));
});

els.managerFilter.addEventListener('change', event => {
  state.filters.manager = event.target.value;
  loadAll(false).catch(error => showToast(error.message));
});

els.dashboardStatusFilter.addEventListener('change', event => {
  state.filters.status = event.target.value;
  els.statusFilter.value = event.target.value;
  loadAll(false).catch(error => showToast(error.message));
});

els.dateFromFilter.addEventListener('change', event => {
  state.filters.dateFrom = event.target.value;
  loadAll(false).catch(error => showToast(error.message));
});

els.dateToFilter.addEventListener('change', event => {
  state.filters.dateTo = event.target.value;
  loadAll(false).catch(error => showToast(error.message));
});

els.resetFilters.addEventListener('click', () => {
  state.filters = { status: 'all', manager: 'all', dateFrom: '', dateTo: '', keyword: '' };
  els.managerFilter.value = 'all';
  els.dashboardStatusFilter.value = 'all';
  els.statusFilter.value = 'all';
  els.dateFromFilter.value = '';
  els.dateToFilter.value = '';
  els.keywordInput.value = '';
  applyUserDefaultFilters();
  loadAll(false).catch(error => showToast(error.message));
});

els.projectList.addEventListener('click', event => {
  const item = event.target.closest('[data-project-id]');
  if (!item) return;
  selectProject(item.dataset.projectId).catch(error => showToast(error.message));
});

els.stageList.addEventListener('click', event => {
  const button = event.target.closest('[data-stage-action]');
  if (!button) return;
  const input = els.stageList.querySelector(`[data-progress="${button.dataset.stageAction}"]`);
  patchStage(button.dataset.stageAction, {
    status: button.dataset.status,
    progress: input?.value || 0
  }).then(() => showToast('节点已更新')).catch(error => showToast(error.message));
});

els.stageList.addEventListener('change', event => {
  const input = event.target.closest('[data-progress]');
  if (!input) return;
  patchStage(input.dataset.progress, { progress: input.value })
    .then(() => showToast('进度已更新'))
    .catch(error => showToast(error.message));
});

document.querySelector('.tabs').addEventListener('click', event => {
  const tab = event.target.closest('[data-tab]');
  if (!tab) return;
  document.querySelectorAll('.tab').forEach(item => item.classList.toggle('active', item === tab));
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.dataset.panel !== tab.dataset.tab);
  });
});

els.viewProject.addEventListener('click', () => switchView('project'));
els.viewFinance.addEventListener('click', () => switchView('finance'));

els.loginBtn.addEventListener('click', showLogin);
els.logoutBtn.addEventListener('click', doLogout);
els.loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const data = formData(els.loginForm);
  doLogin(data.username, data.password);
});

els.projectForm.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    state.currentProject = await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify(formData(els.projectForm))
    });
    els.projectForm.reset();
    els.projectForm.classList.add('hidden');
    await loadAll(true);
    showToast('项目已创建');
  } catch (error) {
    showToast(error.message);
  }
});

els.stageForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!state.currentProject) return;
  try {
    state.currentProject = await api('/api/stages', {
      method: 'POST',
      body: JSON.stringify({
        ...formData(els.stageForm),
        projectId: state.currentProject.id
      })
    });
    els.stageForm.reset();
    els.stageForm.classList.add('hidden');
    await loadAll(true);
    showToast('节点已新增');
  } catch (error) {
    showToast(error.message);
  }
});

els.inspectionForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!state.currentProject) return;
  try {
    state.currentProject = await api('/api/inspections', {
      method: 'POST',
      body: JSON.stringify({
        ...formData(els.inspectionForm),
        projectId: state.currentProject.id
      })
    });
    els.inspectionForm.reset();
    setDefaultDates();
    await loadAll(true);
    showToast('验收记录已提交');
  } catch (error) {
    showToast(error.message);
  }
});

els.paymentForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!state.currentProject) return;
  try {
    state.currentProject = await api('/api/payments', {
      method: 'POST',
      body: JSON.stringify({
        ...formData(els.paymentForm),
        projectId: state.currentProject.id
      })
    });
    els.paymentForm.reset();
    setDefaultDates();
    await loadAll(true);
    showToast('付款已登记');
  } catch (error) {
    showToast(error.message);
  }
});

setDefaultDates();
restoreLogin();
loadManagers().then(() => {
  loadAll(false).catch(error => showToast(error.message));
});
