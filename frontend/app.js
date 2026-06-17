const state = {
  dashboard: null,
  projects: [],
  currentProject: null,
  filters: {
    status: 'all',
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
  paymentForm: document.querySelector('#paymentForm')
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

async function loadAll(keepSelection = true) {
  const params = new URLSearchParams({
    status: state.filters.status,
    keyword: state.filters.keyword
  });
  const [dashboard, projects, activities] = await Promise.all([
    api('/api/dashboard'),
    api(`/api/projects?${params}`),
    api('/api/activities')
  ]);

  state.dashboard = dashboard;
  state.projects = projects;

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
}

function renderDashboard() {
  const d = state.dashboard;
  const stats = [
    ['项目总数', d.totalProjects],
    ['施工中', d.runningProjects],
    ['待验收节点', d.pendingInspection],
    ['整改次数', d.reworkCount],
    ['已收款', `${yuan(d.totalPaid)} 元`],
    ['未收款', `${yuan(d.outstandingAmount)} 元`]
  ];
  els.statsGrid.innerHTML = stats.map(([label, value]) => `
    <article class="stat">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join('');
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
      <p>${escapeHtml(project.owner)} · ${escapeHtml(project.address)}</p>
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
loadAll(false).catch(error => showToast(error.message));
