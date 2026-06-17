const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT || 4232);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

const STAGE_FLOW = ['planned', 'doing', 'inspection', 'accepted', 'paid'];
const PROJECT_STATUS = {
  planned: '待开工',
  running: '施工中',
  inspection: '待验收',
  accepted: '已验收',
  paid: '已结清',
  suspended: '已暂停'
};

const seed = {
  projects: [
    {
      id: 'p-1001',
      code: 'ZX-2026-001',
      name: '观澜花园 12-1802 全屋翻新',
      owner: '林女士',
      phone: '13800010001',
      address: '观澜花园 12 栋 1802',
      manager: '周工',
      designer: '许设计',
      contractAmount: 168000,
      paidAmount: 42000,
      startDate: '2026-06-03',
      expectedEndDate: '2026-08-28',
      status: 'running',
      risk: '厨房水电改位较多，隐蔽工程需重点留痕',
      createdAt: '2026-06-03T09:00:00.000Z'
    },
    {
      id: 'p-1002',
      code: 'ZX-2026-002',
      name: '悦江府 3-902 局部改造',
      owner: '陈先生',
      phone: '13900020002',
      address: '悦江府 3 栋 902',
      manager: '何工',
      designer: '梁设计',
      contractAmount: 76000,
      paidAmount: 53200,
      startDate: '2026-05-19',
      expectedEndDate: '2026-07-06',
      status: 'inspection',
      risk: '木作柜体等待复尺，可能影响尾款验收',
      createdAt: '2026-05-19T10:30:00.000Z'
    }
  ],
  stages: [
    {
      id: 's-1001-1',
      projectId: 'p-1001',
      title: '拆改与垃圾清运',
      sequence: 1,
      owner: '拆改班组',
      planStart: '2026-06-03',
      planEnd: '2026-06-08',
      amount: 16800,
      status: 'accepted',
      progress: 100,
      note: '墙体拆除完成，现场已清运',
      evidence: ['现场照片 8 张', '物业施工许可'],
      updatedAt: '2026-06-08T17:20:00.000Z'
    },
    {
      id: 's-1001-2',
      projectId: 'p-1001',
      title: '水电隐蔽工程',
      sequence: 2,
      owner: '水电班组',
      planStart: '2026-06-09',
      planEnd: '2026-06-21',
      amount: 42000,
      status: 'doing',
      progress: 65,
      note: '厨房和主卫布线完成，待压力测试',
      evidence: ['水管走向图'],
      updatedAt: '2026-06-15T15:00:00.000Z'
    },
    {
      id: 's-1001-3',
      projectId: 'p-1001',
      title: '泥木基础施工',
      sequence: 3,
      owner: '泥木班组',
      planStart: '2026-06-22',
      planEnd: '2026-07-18',
      amount: 53000,
      status: 'planned',
      progress: 0,
      note: '等待水电验收后进场',
      evidence: [],
      updatedAt: '2026-06-03T09:00:00.000Z'
    },
    {
      id: 's-1002-1',
      projectId: 'p-1002',
      title: '墙面修补与乳胶漆',
      sequence: 1,
      owner: '油工班组',
      planStart: '2026-05-20',
      planEnd: '2026-06-05',
      amount: 22800,
      status: 'accepted',
      progress: 100,
      note: '二遍面漆完成，局部色差已修补',
      evidence: ['墙面验收照片'],
      updatedAt: '2026-06-05T16:40:00.000Z'
    },
    {
      id: 's-1002-2',
      projectId: 'p-1002',
      title: '定制柜安装',
      sequence: 2,
      owner: '木作供应商',
      planStart: '2026-06-08',
      planEnd: '2026-06-18',
      amount: 30400,
      status: 'inspection',
      progress: 95,
      note: '玄关柜门缝需调整后复验',
      evidence: ['柜体安装照片', '复尺单'],
      updatedAt: '2026-06-15T18:20:00.000Z'
    }
  ],
  inspections: [
    {
      id: 'i-1001',
      projectId: 'p-1001',
      stageId: 's-1001-1',
      result: 'passed',
      inspector: '王监理',
      inspectedAt: '2026-06-08',
      issues: '无结构安全问题，垃圾清运完成',
      fixDeadline: '',
      createdAt: '2026-06-08T17:20:00.000Z'
    },
    {
      id: 'i-1002',
      projectId: 'p-1002',
      stageId: 's-1002-2',
      result: 'rework',
      inspector: '王监理',
      inspectedAt: '2026-06-15',
      issues: '玄关柜门缝不均，厨房吊柜一处收口不齐',
      fixDeadline: '2026-06-18',
      createdAt: '2026-06-15T18:20:00.000Z'
    }
  ],
  payments: [
    {
      id: 'pay-1001',
      projectId: 'p-1001',
      stageId: 's-1001-1',
      type: '首期款',
      amount: 42000,
      payer: '林女士',
      paidAt: '2026-06-03',
      method: '银行转账',
      note: '合同签订后支付 25%',
      createdAt: '2026-06-03T11:00:00.000Z'
    },
    {
      id: 'pay-1002',
      projectId: 'p-1002',
      stageId: 's-1002-1',
      type: '阶段款',
      amount: 53200,
      payer: '陈先生',
      paidAt: '2026-06-06',
      method: '微信支付',
      note: '墙面阶段验收后支付',
      createdAt: '2026-06-06T13:10:00.000Z'
    }
  ],
  activities: [
    {
      id: 'a-1001',
      projectId: 'p-1002',
      text: '定制柜安装验收退回，需 6 月 18 日前整改',
      createdAt: '2026-06-15T18:20:00.000Z'
    },
    {
      id: 'a-1002',
      projectId: 'p-1001',
      text: '水电隐蔽工程进度更新到 65%',
      createdAt: '2026-06-15T15:00:00.000Z'
    }
  ]
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(STORE_FILE, JSON.stringify(seed, null, 2), 'utf8');
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
}

function writeStore(store) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function send(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function notFound(res) {
  send(res, 404, { error: '资源不存在' });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error('请求体过大'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error('JSON 格式错误'));
      }
    });
    req.on('error', reject);
  });
}

function createId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function money(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function clampProgress(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(100, Math.round(number)));
}

function normalizeText(value) {
  return String(value || '').trim();
}

function stageSort(a, b) {
  return Number(a.sequence || 0) - Number(b.sequence || 0);
}

function deriveProjectStatus(project, stages) {
  const ownStages = stages.filter(stage => stage.projectId === project.id);
  if (!ownStages.length) return project.status || 'planned';
  if (ownStages.every(stage => stage.status === 'paid')) return 'paid';
  if (ownStages.some(stage => stage.status === 'inspection')) return 'inspection';
  if (ownStages.every(stage => ['accepted', 'paid'].includes(stage.status))) return 'accepted';
  if (ownStages.some(stage => ['doing', 'accepted', 'paid'].includes(stage.status))) return 'running';
  return 'planned';
}

function projectDto(store, project) {
  const stages = store.stages.filter(stage => stage.projectId === project.id).sort(stageSort);
  const inspections = store.inspections.filter(item => item.projectId === project.id);
  const payments = store.payments.filter(item => item.projectId === project.id);
  const paidAmount = payments.reduce((sum, item) => sum + money(item.amount), 0);
  const acceptedAmount = stages
    .filter(stage => ['accepted', 'paid'].includes(stage.status))
    .reduce((sum, stage) => sum + money(stage.amount), 0);
  const progress = stages.length
    ? Math.round(stages.reduce((sum, stage) => sum + clampProgress(stage.progress), 0) / stages.length)
    : 0;
  const status = deriveProjectStatus(project, store.stages);
  return {
    ...project,
    status,
    statusText: PROJECT_STATUS[status] || status,
    paidAmount,
    acceptedAmount,
    outstandingAmount: Math.max(0, money(project.contractAmount) - paidAmount),
    progress,
    stageCount: stages.length,
    pendingInspectionCount: stages.filter(stage => stage.status === 'inspection').length,
    reworkCount: inspections.filter(item => item.result === 'rework').length,
    stages,
    inspections,
    payments
  };
}

function dashboard(store) {
  const projects = store.projects.map(project => projectDto(store, project));
  const totalContract = projects.reduce((sum, item) => sum + money(item.contractAmount), 0);
  const totalPaid = projects.reduce((sum, item) => sum + money(item.paidAmount), 0);
  const stageTotal = store.stages.length;
  const overdueStages = store.stages.filter(stage => {
    const overdue = stage.planEnd && new Date(stage.planEnd) < new Date('2026-06-16T00:00:00.000Z');
    return overdue && !['accepted', 'paid'].includes(stage.status);
  });
  return {
    totalProjects: projects.length,
    runningProjects: projects.filter(item => ['running', 'inspection'].includes(item.status)).length,
    totalContract,
    totalPaid,
    outstandingAmount: Math.max(0, totalContract - totalPaid),
    averageProgress: projects.length
      ? Math.round(projects.reduce((sum, item) => sum + item.progress, 0) / projects.length)
      : 0,
    pendingInspection: store.stages.filter(stage => stage.status === 'inspection').length,
    reworkCount: store.inspections.filter(item => item.result === 'rework').length,
    paidStageRate: stageTotal
      ? Math.round((store.stages.filter(stage => stage.status === 'paid').length / stageTotal) * 100)
      : 0,
    overdueStages: overdueStages.length
  };
}

function addActivity(store, projectId, text) {
  store.activities.unshift({
    id: createId('act'),
    projectId,
    text,
    createdAt: new Date().toISOString()
  });
  store.activities = store.activities.slice(0, 30);
}

function validateProject(payload) {
  const required = ['name', 'owner', 'phone', 'address', 'manager', 'contractAmount', 'startDate', 'expectedEndDate'];
  const missing = required.filter(key => normalizeText(payload[key]) === '');
  if (missing.length) return `缺少必填字段：${missing.join(', ')}`;
  if (money(payload.contractAmount) <= 0) return '合同金额必须大于 0';
  return '';
}

function validateStage(payload) {
  const required = ['projectId', 'title', 'owner', 'planStart', 'planEnd', 'amount'];
  const missing = required.filter(key => normalizeText(payload[key]) === '');
  if (missing.length) return `缺少必填字段：${missing.join(', ')}`;
  if (money(payload.amount) <= 0) return '节点金额必须大于 0';
  return '';
}

function validateInspection(payload) {
  const required = ['projectId', 'stageId', 'result', 'inspector', 'inspectedAt'];
  const missing = required.filter(key => normalizeText(payload[key]) === '');
  if (missing.length) return `缺少必填字段：${missing.join(', ')}`;
  if (!['passed', 'rework'].includes(payload.result)) return '验收结果只能是 passed 或 rework';
  return '';
}

function validatePayment(payload) {
  const required = ['projectId', 'stageId', 'type', 'amount', 'payer', 'paidAt', 'method'];
  const missing = required.filter(key => normalizeText(payload[key]) === '');
  if (missing.length) return `缺少必填字段：${missing.join(', ')}`;
  if (money(payload.amount) <= 0) return '付款金额必须大于 0';
  return '';
}

async function handleApi(req, res, url) {
  const store = readStore();
  const parts = url.pathname.split('/').filter(Boolean);
  const method = req.method;

  if (method === 'GET' && url.pathname === '/api/dashboard') {
    send(res, 200, dashboard(store));
    return;
  }

  if (method === 'GET' && url.pathname === '/api/projects') {
    const status = url.searchParams.get('status');
    const keyword = normalizeText(url.searchParams.get('keyword')).toLowerCase();
    let projects = store.projects.map(project => projectDto(store, project));
    if (status && status !== 'all') {
      projects = projects.filter(project => project.status === status);
    }
    if (keyword) {
      projects = projects.filter(project =>
        [project.name, project.owner, project.address, project.manager, project.code]
          .some(value => String(value || '').toLowerCase().includes(keyword))
      );
    }
    send(res, 200, projects);
    return;
  }

  if (method === 'GET' && parts[0] === 'api' && parts[1] === 'projects' && parts[2]) {
    const project = store.projects.find(item => item.id === parts[2]);
    if (!project) return notFound(res);
    send(res, 200, projectDto(store, project));
    return;
  }

  if (method === 'POST' && url.pathname === '/api/projects') {
    const payload = await readBody(req);
    const error = validateProject(payload);
    if (error) return send(res, 400, { error });
    const project = {
      id: createId('p'),
      code: `ZX-${new Date().getFullYear()}-${String(store.projects.length + 1).padStart(3, '0')}`,
      name: normalizeText(payload.name),
      owner: normalizeText(payload.owner),
      phone: normalizeText(payload.phone),
      address: normalizeText(payload.address),
      manager: normalizeText(payload.manager),
      designer: normalizeText(payload.designer),
      contractAmount: money(payload.contractAmount),
      paidAmount: 0,
      startDate: normalizeText(payload.startDate),
      expectedEndDate: normalizeText(payload.expectedEndDate),
      status: 'planned',
      risk: normalizeText(payload.risk),
      createdAt: new Date().toISOString()
    };
    store.projects.unshift(project);
    addActivity(store, project.id, `新建项目：${project.name}`);
    writeStore(store);
    send(res, 201, projectDto(store, project));
    return;
  }

  if (method === 'POST' && url.pathname === '/api/stages') {
    const payload = await readBody(req);
    const error = validateStage(payload);
    if (error) return send(res, 400, { error });
    const project = store.projects.find(item => item.id === payload.projectId);
    if (!project) return send(res, 404, { error: '项目不存在' });
    const ownStages = store.stages.filter(item => item.projectId === payload.projectId);
    const stage = {
      id: createId('s'),
      projectId: project.id,
      title: normalizeText(payload.title),
      sequence: ownStages.length + 1,
      owner: normalizeText(payload.owner),
      planStart: normalizeText(payload.planStart),
      planEnd: normalizeText(payload.planEnd),
      amount: money(payload.amount),
      status: 'planned',
      progress: 0,
      note: normalizeText(payload.note),
      evidence: [],
      updatedAt: new Date().toISOString()
    };
    store.stages.push(stage);
    addActivity(store, project.id, `新增施工节点：${stage.title}`);
    writeStore(store);
    send(res, 201, projectDto(store, project));
    return;
  }

  if (method === 'PATCH' && parts[0] === 'api' && parts[1] === 'stages' && parts[2]) {
    const payload = await readBody(req);
    const stage = store.stages.find(item => item.id === parts[2]);
    if (!stage) return notFound(res);
    if (payload.status && !STAGE_FLOW.includes(payload.status)) {
      return send(res, 400, { error: '节点状态不合法' });
    }
    if (payload.title !== undefined) stage.title = normalizeText(payload.title);
    if (payload.owner !== undefined) stage.owner = normalizeText(payload.owner);
    if (payload.planStart !== undefined) stage.planStart = normalizeText(payload.planStart);
    if (payload.planEnd !== undefined) stage.planEnd = normalizeText(payload.planEnd);
    if (payload.amount !== undefined) stage.amount = money(payload.amount);
    if (payload.note !== undefined) stage.note = normalizeText(payload.note);
    if (payload.progress !== undefined) stage.progress = clampProgress(payload.progress);
    if (payload.status !== undefined) {
      stage.status = payload.status;
      if (stage.status === 'accepted') stage.progress = 100;
      if (stage.status === 'paid') stage.progress = 100;
    }
    if (payload.evidence !== undefined) {
      stage.evidence = Array.isArray(payload.evidence)
        ? payload.evidence.map(normalizeText).filter(Boolean)
        : String(payload.evidence || '').split(',').map(normalizeText).filter(Boolean);
    }
    stage.updatedAt = new Date().toISOString();
    const project = store.projects.find(item => item.id === stage.projectId);
    addActivity(store, stage.projectId, `更新节点：${stage.title}`);
    writeStore(store);
    send(res, 200, projectDto(store, project));
    return;
  }

  if (method === 'POST' && url.pathname === '/api/inspections') {
    const payload = await readBody(req);
    const error = validateInspection(payload);
    if (error) return send(res, 400, { error });
    const project = store.projects.find(item => item.id === payload.projectId);
    const stage = store.stages.find(item => item.id === payload.stageId && item.projectId === payload.projectId);
    if (!project || !stage) return send(res, 404, { error: '项目或节点不存在' });
    const inspection = {
      id: createId('i'),
      projectId: project.id,
      stageId: stage.id,
      result: payload.result,
      inspector: normalizeText(payload.inspector),
      inspectedAt: normalizeText(payload.inspectedAt),
      issues: normalizeText(payload.issues),
      fixDeadline: normalizeText(payload.fixDeadline),
      createdAt: new Date().toISOString()
    };
    store.inspections.unshift(inspection);
    stage.status = payload.result === 'passed' ? 'accepted' : 'doing';
    stage.progress = payload.result === 'passed' ? 100 : Math.max(60, clampProgress(stage.progress));
    stage.note = payload.result === 'passed'
      ? `验收通过：${inspection.issues || '无遗留问题'}`
      : `验收退回：${inspection.issues || '需整改'}`;
    stage.updatedAt = new Date().toISOString();
    addActivity(store, project.id, `${stage.title}${payload.result === 'passed' ? '验收通过' : '验收退回整改'}`);
    writeStore(store);
    send(res, 201, projectDto(store, project));
    return;
  }

  if (method === 'POST' && url.pathname === '/api/payments') {
    const payload = await readBody(req);
    const error = validatePayment(payload);
    if (error) return send(res, 400, { error });
    const project = store.projects.find(item => item.id === payload.projectId);
    const stage = store.stages.find(item => item.id === payload.stageId && item.projectId === payload.projectId);
    if (!project || !stage) return send(res, 404, { error: '项目或节点不存在' });
    if (!['accepted', 'paid'].includes(stage.status)) {
      return send(res, 409, { error: '节点未验收通过，不能登记付款' });
    }
    const paidForStage = store.payments
      .filter(item => item.stageId === stage.id)
      .reduce((sum, item) => sum + money(item.amount), 0);
    if (paidForStage + money(payload.amount) > money(stage.amount)) {
      return send(res, 409, { error: '付款金额超过该节点可付金额' });
    }
    const payment = {
      id: createId('pay'),
      projectId: project.id,
      stageId: stage.id,
      type: normalizeText(payload.type),
      amount: money(payload.amount),
      payer: normalizeText(payload.payer),
      paidAt: normalizeText(payload.paidAt),
      method: normalizeText(payload.method),
      note: normalizeText(payload.note),
      createdAt: new Date().toISOString()
    };
    store.payments.unshift(payment);
    const totalPaidForStage = paidForStage + payment.amount;
    if (totalPaidForStage >= money(stage.amount)) {
      stage.status = 'paid';
      stage.progress = 100;
      stage.updatedAt = new Date().toISOString();
    }
    addActivity(store, project.id, `登记付款 ${payment.amount} 元：${stage.title}`);
    writeStore(store);
    send(res, 201, projectDto(store, project));
    return;
  }

  if (method === 'GET' && url.pathname === '/api/activities') {
    const activities = store.activities.map(item => ({
      ...item,
      projectName: (store.projects.find(project => project.id === item.projectId) || {}).name || ''
    }));
    send(res, 200, activities);
    return;
  }

  notFound(res);
}

function serveStatic(req, res, url) {
  const pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const safePath = path.normalize(path.join(FRONTEND_DIR, pathname));
  if (!safePath.startsWith(FRONTEND_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.readFile(safePath, (error, content) => {
    if (error) {
      fs.readFile(path.join(FRONTEND_DIR, 'index.html'), (indexError, indexContent) => {
        if (indexError) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(indexContent);
      });
      return;
    }
    const ext = path.extname(safePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      serveStatic(req, res, url);
    }
  } catch (error) {
    send(res, 500, { error: error.message || '服务异常' });
  }
});

ensureStore();
server.listen(PORT, () => {
  console.log(`rw-renopay server running at http://localhost:${PORT}`);
});
