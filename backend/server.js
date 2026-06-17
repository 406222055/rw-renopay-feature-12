const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT || 8765);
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

const ROLES = {
  admin: { name: '系统管理员', defaultView: 'project' },
  manager: { name: '项目经理', defaultView: 'project' },
  finance: { name: '财务', defaultView: 'finance' }
};

const USERS = [
  { username: 'admin', password: '123456', role: 'admin', name: '系统管理员' },
  { username: 'zhougong', password: '123456', role: 'manager', name: '周工', manager: '周工' },
  { username: 'hegong', password: '123456', role: 'manager', name: '何工', manager: '何工' },
  { username: 'caiwu', password: '123456', role: 'finance', name: '李会计' }
];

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
    },
    {
      id: 'p-1003',
      code: 'ZX-2026-003',
      name: '金域蓝湾 5-603 精装改造',
      owner: '吴先生',
      phone: '13600030003',
      address: '金域蓝湾 5 栋 603',
      manager: '周工',
      designer: '许设计',
      contractAmount: 238000,
      paidAmount: 0,
      startDate: '2026-06-10',
      expectedEndDate: '2026-09-30',
      status: 'planned',
      risk: '',
      createdAt: '2026-06-10T09:00:00.000Z'
    },
    {
      id: 'p-1004',
      code: 'ZX-2026-004',
      name: '保利天汇 8-2301 新房装修',
      owner: '郑女士',
      phone: '13700040004',
      address: '保利天汇 8 栋 2301',
      manager: '何工',
      designer: '梁设计',
      contractAmount: 312000,
      paidAmount: 218400,
      startDate: '2026-04-15',
      expectedEndDate: '2026-06-30',
      status: 'running',
      risk: '石材供应延迟，可能影响完工时间',
      createdAt: '2026-04-15T09:00:00.000Z'
    },
    {
      id: 'p-1005',
      code: 'ZX-2026-005',
      name: '万科城 11-1502 软装配套',
      owner: '黄先生',
      phone: '13500050005',
      address: '万科城 11 栋 1502',
      manager: '周工',
      designer: '许设计',
      contractAmount: 98000,
      paidAmount: 98000,
      startDate: '2026-03-01',
      expectedEndDate: '2026-05-31',
      status: 'paid',
      risk: '',
      createdAt: '2026-03-01T09:00:00.000Z'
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
    },
    {
      id: 's-1003-1',
      projectId: 'p-1003',
      title: '设计交底与现场复测',
      sequence: 1,
      owner: '设计部',
      planStart: '2026-06-10',
      planEnd: '2026-06-14',
      amount: 23800,
      status: 'accepted',
      progress: 100,
      note: '设计方案确认完成，现场复测完毕',
      evidence: ['设计图纸'],
      updatedAt: '2026-06-14T17:00:00.000Z'
    },
    {
      id: 's-1003-2',
      projectId: 'p-1003',
      title: '拆改与基础工程',
      sequence: 2,
      owner: '拆改班组',
      planStart: '2026-06-15',
      planEnd: '2026-06-28',
      amount: 47600,
      status: 'doing',
      progress: 40,
      note: '墙体拆除进行中',
      evidence: [],
      updatedAt: '2026-06-16T10:00:00.000Z'
    },
    {
      id: 's-1003-3',
      projectId: 'p-1003',
      title: '水电隐蔽工程',
      sequence: 3,
      owner: '水电班组',
      planStart: '2026-06-29',
      planEnd: '2026-07-18',
      amount: 71400,
      status: 'planned',
      progress: 0,
      note: '',
      evidence: [],
      updatedAt: '2026-06-10T09:00:00.000Z'
    },
    {
      id: 's-1003-4',
      projectId: 'p-1003',
      title: '泥木基础与饰面',
      sequence: 4,
      owner: '泥木班组',
      planStart: '2026-07-19',
      planEnd: '2026-08-30',
      amount: 59500,
      status: 'planned',
      progress: 0,
      note: '',
      evidence: [],
      updatedAt: '2026-06-10T09:00:00.000Z'
    },
    {
      id: 's-1003-5',
      projectId: 'p-1003',
      title: '收尾与竣工验收',
      sequence: 5,
      owner: '油工班组',
      planStart: '2026-08-31',
      planEnd: '2026-09-30',
      amount: 35700,
      status: 'planned',
      progress: 0,
      note: '',
      evidence: [],
      updatedAt: '2026-06-10T09:00:00.000Z'
    },
    {
      id: 's-1004-1',
      projectId: 'p-1004',
      title: '设计交底与拆改',
      sequence: 1,
      owner: '拆改班组',
      planStart: '2026-04-15',
      planEnd: '2026-04-30',
      amount: 62400,
      status: 'paid',
      progress: 100,
      note: '拆改完成，验收通过',
      evidence: ['拆改验收记录'],
      updatedAt: '2026-05-02T16:00:00.000Z'
    },
    {
      id: 's-1004-2',
      projectId: 'p-1004',
      title: '水电隐蔽工程',
      sequence: 2,
      owner: '水电班组',
      planStart: '2026-05-01',
      planEnd: '2026-05-20',
      amount: 93600,
      status: 'paid',
      progress: 100,
      note: '水电验收通过',
      evidence: ['水电走向图'],
      updatedAt: '2026-05-22T10:00:00.000Z'
    },
    {
      id: 's-1004-3',
      projectId: 'p-1004',
      title: '泥木基础施工',
      sequence: 3,
      owner: '泥木班组',
      planStart: '2026-05-21',
      planEnd: '2026-06-15',
      amount: 93600,
      status: 'doing',
      progress: 85,
      note: '石材供应延迟，瓷砖铺贴待材料',
      evidence: [],
      updatedAt: '2026-06-14T10:00:00.000Z'
    },
    {
      id: 's-1004-4',
      projectId: 'p-1004',
      title: '油漆与饰面工程',
      sequence: 4,
      owner: '油工班组',
      planStart: '2026-06-16',
      planEnd: '2026-06-25',
      amount: 31200,
      status: 'planned',
      progress: 0,
      note: '',
      evidence: [],
      updatedAt: '2026-04-15T09:00:00.000Z'
    },
    {
      id: 's-1004-5',
      projectId: 'p-1004',
      title: '安装与竣工验收',
      sequence: 5,
      owner: '安装班组',
      planStart: '2026-06-26',
      planEnd: '2026-06-30',
      amount: 31200,
      status: 'planned',
      progress: 0,
      note: '',
      evidence: [],
      updatedAt: '2026-04-15T09:00:00.000Z'
    },
    {
      id: 's-1005-1',
      projectId: 'p-1005',
      title: '软装方案设计',
      sequence: 1,
      owner: '设计部',
      planStart: '2026-03-01',
      planEnd: '2026-03-10',
      amount: 29400,
      status: 'paid',
      progress: 100,
      note: '方案确认',
      evidence: ['方案确认单'],
      updatedAt: '2026-03-12T10:00:00.000Z'
    },
    {
      id: 's-1005-2',
      projectId: 'p-1005',
      title: '家具定制与采购',
      sequence: 2,
      owner: '采购部',
      planStart: '2026-03-11',
      planEnd: '2026-05-10',
      amount: 49000,
      status: 'paid',
      progress: 100,
      note: '家具到厂验收',
      evidence: ['采购单'],
      updatedAt: '2026-05-12T14:00:00.000Z'
    },
    {
      id: 's-1005-3',
      projectId: 'p-1005',
      title: '现场安装与收尾',
      sequence: 3,
      owner: '安装班组',
      planStart: '2026-05-11',
      planEnd: '2026-05-31',
      amount: 19600,
      status: 'paid',
      progress: 100,
      note: '安装完成，客户确认',
      evidence: ['安装验收单'],
      updatedAt: '2026-05-31T16:00:00.000Z'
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
    },
    {
      id: 'i-1003',
      projectId: 'p-1003',
      stageId: 's-1003-1',
      result: 'passed',
      inspector: '王监理',
      inspectedAt: '2026-06-14',
      issues: '设计方案确认完成',
      fixDeadline: '',
      createdAt: '2026-06-14T17:00:00.000Z'
    },
    {
      id: 'i-1004',
      projectId: 'p-1004',
      stageId: 's-1004-1',
      result: 'passed',
      inspector: '王监理',
      inspectedAt: '2026-04-30',
      issues: '拆改完成，验收合格',
      fixDeadline: '',
      createdAt: '2026-04-30T17:00:00.000Z'
    },
    {
      id: 'i-1005',
      projectId: 'p-1004',
      stageId: 's-1004-2',
      result: 'passed',
      inspector: '王监理',
      inspectedAt: '2026-05-20',
      issues: '水电验收通过，压力测试正常',
      fixDeadline: '',
      createdAt: '2026-05-20T16:30:00.000Z'
    },
    {
      id: 'i-1006',
      projectId: 'p-1005',
      stageId: 's-1005-1',
      result: 'passed',
      inspector: '郑女士',
      inspectedAt: '2026-03-10',
      issues: '方案确认无误',
      fixDeadline: '',
      createdAt: '2026-03-10T15:00:00.000Z'
    },
    {
      id: 'i-1007',
      projectId: 'p-1005',
      stageId: 's-1005-2',
      result: 'passed',
      inspector: '黄先生',
      inspectedAt: '2026-05-10',
      issues: '家具质量符合要求',
      fixDeadline: '',
      createdAt: '2026-05-10T14:00:00.000Z'
    },
    {
      id: 'i-1008',
      projectId: 'p-1005',
      stageId: 's-1005-3',
      result: 'passed',
      inspector: '黄先生',
      inspectedAt: '2026-05-31',
      issues: '安装效果满意，项目完成',
      fixDeadline: '',
      createdAt: '2026-05-31T16:00:00.000Z'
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
    },
    {
      id: 'pay-1003',
      projectId: 'p-1004',
      stageId: 's-1004-1',
      type: '首期款',
      amount: 93600,
      payer: '郑女士',
      paidAt: '2026-04-15',
      method: '银行转账',
      note: '合同签订支付 30%',
      createdAt: '2026-04-15T10:00:00.000Z'
    },
    {
      id: 'pay-1004',
      projectId: 'p-1004',
      stageId: 's-1004-2',
      type: '阶段款',
      amount: 124800,
      payer: '郑女士',
      paidAt: '2026-05-22',
      method: '银行转账',
      note: '水电验收后支付 40%',
      createdAt: '2026-05-22T11:00:00.000Z'
    },
    {
      id: 'pay-1005',
      projectId: 'p-1005',
      stageId: 's-1005-1',
      type: '首期款',
      amount: 29400,
      payer: '黄先生',
      paidAt: '2026-03-01',
      method: '银行转账',
      note: '方案设计费全额',
      createdAt: '2026-03-01T10:00:00.000Z'
    },
    {
      id: 'pay-1006',
      projectId: 'p-1005',
      stageId: 's-1005-2',
      type: '采购款',
      amount: 49000,
      payer: '黄先生',
      paidAt: '2026-03-15',
      method: '银行转账',
      note: '家具采购全款',
      createdAt: '2026-03-15T14:00:00.000Z'
    },
    {
      id: 'pay-1007',
      projectId: 'p-1005',
      stageId: 's-1005-3',
      type: '尾款',
      amount: 19600,
      payer: '黄先生',
      paidAt: '2026-05-31',
      method: '银行转账',
      note: '安装完成，项目结清',
      createdAt: '2026-05-31T16:30:00.000Z'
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
    },
    {
      id: 'a-1003',
      projectId: 'p-1004',
      text: '泥木基础施工进度更新到 85%',
      createdAt: '2026-06-14T10:00:00.000Z'
    },
    {
      id: 'a-1005',
      projectId: 'p-1005',
      text: '项目已结清，合同完成',
      createdAt: '2026-05-31T16:00:00.000Z'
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

function filterProjects(store, options = {}) {
  let projects = store.projects.map(project => projectDto(store, project));
  const { status, manager, dateFrom, dateTo, keyword } = options;

  if (status && status !== 'all') {
    projects = projects.filter(project => project.status === status);
  }
  if (manager && manager !== 'all') {
    projects = projects.filter(project => project.manager === manager);
  }
  if (dateFrom) {
    projects = projects.filter(project => project.startDate && project.startDate >= dateFrom);
  }
  if (dateTo) {
    projects = projects.filter(project => project.expectedEndDate && project.expectedEndDate <= dateTo);
  }
  if (keyword) {
    const kw = keyword.toLowerCase();
    projects = projects.filter(project =>
      [project.name, project.owner, project.address, project.manager, project.code]
        .some(value => String(value || '').toLowerCase().includes(kw))
    );
  }
  return projects;
}

function buildStagePaidMap(store, projectIds) {
  const map = new Map();
  store.payments
    .filter(p => projectIds.includes(p.projectId))
    .forEach(pay => {
      const prev = map.get(pay.stageId) || 0;
      map.set(pay.stageId, prev + money(pay.amount));
    });
  return map;
}

function dashboard(store, options = {}) {
  const projects = filterProjects(store, options);
  const projectIds = projects.map(p => p.id);
  const relatedStages = store.stages.filter(s => projectIds.includes(s.projectId));
  const relatedInspections = store.inspections.filter(i => projectIds.includes(i.projectId));
  const totalContract = projects.reduce((sum, item) => sum + money(item.contractAmount), 0);
  const totalPaid = projects.reduce((sum, item) => sum + money(item.paidAmount), 0);
  const today = new Date('2026-06-17T00:00:00.000Z');
  const stagePaidMap = buildStagePaidMap(store, projectIds);
  const overdueStages = relatedStages.filter(stage => {
    const overdue = stage.planEnd && new Date(stage.planEnd) < today;
    if (!(overdue && stage.status === 'accepted')) return false;
    const unpaid = money(stage.amount) - (stagePaidMap.get(stage.id) || 0);
    return unpaid > 0;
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
    pendingInspection: relatedStages.filter(stage => stage.status === 'inspection').length,
    reworkCount: relatedInspections.filter(item => item.result === 'rework').length,
    paidStageRate: relatedStages.length
      ? Math.round((relatedStages.filter(stage => stage.status === 'paid').length / relatedStages.length) * 100)
      : 0,
    overdueStages: overdueStages.length
  };
}

function financeDashboard(store, options = {}) {
  const projects = filterProjects(store, options);
  const projectIds = projects.map(p => p.id);
  const relatedPayments = store.payments.filter(p => projectIds.includes(p.projectId));
  const relatedStages = store.stages.filter(s => projectIds.includes(s.projectId));

  const totalContract = projects.reduce((sum, item) => sum + money(item.contractAmount), 0);
  const totalPaid = projects.reduce((sum, item) => sum + money(item.paidAmount), 0);
  const totalAccepted = relatedStages
    .filter(s => ['accepted', 'paid'].includes(s.status))
    .reduce((sum, s) => sum + money(s.amount), 0);

  const today = new Date('2026-06-17T00:00:00.000Z');
  const stagePaidMap = buildStagePaidMap(store, projectIds);
  const calcStageOverdue = (stage) => {
    if (stage.status !== 'accepted') return 0;
    if (!stage.planEnd || new Date(stage.planEnd) >= today) return 0;
    const unpaid = money(stage.amount) - (stagePaidMap.get(stage.id) || 0);
    return Math.max(0, unpaid);
  };
  const overdueAmount = relatedStages.reduce((sum, s) => sum + calcStageOverdue(s), 0);

  const toReceive = Math.max(0, totalAccepted - totalPaid);
  const overdue = overdueAmount;

  const byProject = projects.map(p => {
    const pStages = relatedStages.filter(s => s.projectId === p.id);
    const pAccepted = pStages
      .filter(s => ['accepted', 'paid'].includes(s.status))
      .reduce((sum, s) => sum + money(s.amount), 0);
    const pOverdue = pStages.reduce((sum, s) => sum + calcStageOverdue(s), 0);
    return {
      id: p.id,
      code: p.code,
      name: p.name,
      manager: p.manager,
      contractAmount: money(p.contractAmount),
      acceptedAmount: pAccepted,
      paidAmount: money(p.paidAmount),
      toReceive: Math.max(0, pAccepted - money(p.paidAmount)),
      overdue: pOverdue,
      status: p.status,
      statusText: p.statusText
    };
  });

  const paymentTrend = {};
  relatedPayments.forEach(pay => {
    const month = pay.paidAt ? pay.paidAt.slice(0, 7) : '';
    if (month) {
      paymentTrend[month] = (paymentTrend[month] || 0) + money(pay.amount);
    }
  });

  return {
    summary: {
      totalContract,
      totalPaid,
      totalAccepted,
      toReceive,
      overdue,
      paidRate: totalContract > 0 ? Math.round((totalPaid / totalContract) * 100) : 0,
      acceptedRate: totalContract > 0 ? Math.round((totalAccepted / totalContract) * 100) : 0
    },
    byProject,
    paymentTrend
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

  if (method === 'POST' && url.pathname === '/api/auth/login') {
    const payload = await readBody(req);
    const username = normalizeText(payload.username);
    const password = normalizeText(payload.password);
    const user = USERS.find(u => u.username === username && u.password === password);
    if (!user) {
      return send(res, 401, { error: '用户名或密码错误' });
    }
    const roleInfo = ROLES[user.role];
    send(res, 200, {
      username: user.username,
      name: user.name,
      role: user.role,
      roleName: roleInfo.name,
      defaultView: roleInfo.defaultView,
      manager: user.manager || null
    });
    return;
  }

  if (method === 'GET' && url.pathname === '/api/managers') {
    const managers = [...new Set(store.projects.map(p => p.manager).filter(Boolean))];
    send(res, 200, managers);
    return;
  }

  if (method === 'GET' && url.pathname === '/api/dashboard') {
    const options = {
      status: url.searchParams.get('status'),
      manager: url.searchParams.get('manager'),
      dateFrom: url.searchParams.get('dateFrom'),
      dateTo: url.searchParams.get('dateTo'),
      keyword: url.searchParams.get('keyword')
    };
    send(res, 200, dashboard(store, options));
    return;
  }

  if (method === 'GET' && url.pathname === '/api/finance') {
    const options = {
      status: url.searchParams.get('status'),
      manager: url.searchParams.get('manager'),
      dateFrom: url.searchParams.get('dateFrom'),
      dateTo: url.searchParams.get('dateTo'),
      keyword: url.searchParams.get('keyword')
    };
    send(res, 200, financeDashboard(store, options));
    return;
  }

  if (method === 'GET' && url.pathname === '/api/projects') {
    const options = {
      status: url.searchParams.get('status'),
      manager: url.searchParams.get('manager'),
      dateFrom: url.searchParams.get('dateFrom'),
      dateTo: url.searchParams.get('dateTo'),
      keyword: url.searchParams.get('keyword')
    };
    const projects = filterProjects(store, options);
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
