CREATE TABLE renovation_projects (
  id VARCHAR(40) PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  owner VARCHAR(40) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address VARCHAR(200) NOT NULL,
  manager VARCHAR(40) NOT NULL,
  designer VARCHAR(40),
  contract_amount DECIMAL(12, 2) NOT NULL CHECK (contract_amount > 0),
  start_date DATE NOT NULL,
  expected_end_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'planned',
  risk TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE renovation_stages (
  id VARCHAR(40) PRIMARY KEY,
  project_id VARCHAR(40) NOT NULL,
  title VARCHAR(100) NOT NULL,
  sequence_no INTEGER NOT NULL,
  owner VARCHAR(80) NOT NULL,
  plan_start DATE NOT NULL,
  plan_end DATE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'planned',
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  note TEXT,
  evidence TEXT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_stage_project FOREIGN KEY (project_id) REFERENCES renovation_projects(id),
  CONSTRAINT uk_stage_sequence UNIQUE (project_id, sequence_no)
);

CREATE TABLE stage_inspections (
  id VARCHAR(40) PRIMARY KEY,
  project_id VARCHAR(40) NOT NULL,
  stage_id VARCHAR(40) NOT NULL,
  result VARCHAR(20) NOT NULL CHECK (result IN ('passed', 'rework')),
  inspector VARCHAR(40) NOT NULL,
  inspected_at DATE NOT NULL,
  issues TEXT,
  fix_deadline DATE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_inspection_project FOREIGN KEY (project_id) REFERENCES renovation_projects(id),
  CONSTRAINT fk_inspection_stage FOREIGN KEY (stage_id) REFERENCES renovation_stages(id)
);

CREATE TABLE stage_payments (
  id VARCHAR(40) PRIMARY KEY,
  project_id VARCHAR(40) NOT NULL,
  stage_id VARCHAR(40) NOT NULL,
  payment_type VARCHAR(40) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  payer VARCHAR(40) NOT NULL,
  paid_at DATE NOT NULL,
  method VARCHAR(40) NOT NULL,
  note TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payment_project FOREIGN KEY (project_id) REFERENCES renovation_projects(id),
  CONSTRAINT fk_payment_stage FOREIGN KEY (stage_id) REFERENCES renovation_stages(id)
);

CREATE TABLE project_activities (
  id VARCHAR(40) PRIMARY KEY,
  project_id VARCHAR(40) NOT NULL,
  activity_text VARCHAR(240) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_project FOREIGN KEY (project_id) REFERENCES renovation_projects(id)
);

CREATE INDEX idx_projects_status ON renovation_projects(status);
CREATE INDEX idx_projects_owner ON renovation_projects(owner);
CREATE INDEX idx_stages_project_status ON renovation_stages(project_id, status);
CREATE INDEX idx_stages_plan_end ON renovation_stages(plan_end);
CREATE INDEX idx_inspections_project ON stage_inspections(project_id, created_at);
CREATE INDEX idx_payments_project ON stage_payments(project_id, paid_at);
CREATE INDEX idx_activities_project_time ON project_activities(project_id, created_at);

INSERT INTO renovation_projects (
  id, code, name, owner, phone, address, manager, designer,
  contract_amount, start_date, expected_end_date, status, risk
) VALUES
('p-1001', 'ZX-2026-001', '观澜花园 12-1802 全屋翻新', '林女士', '13800010001', '观澜花园 12 栋 1802', '周工', '许设计', 168000.00, '2026-06-03', '2026-08-28', 'running', '厨房水电改位较多，隐蔽工程需重点留痕'),
('p-1002', 'ZX-2026-002', '悦江府 3-902 局部改造', '陈先生', '13900020002', '悦江府 3 栋 902', '何工', '梁设计', 76000.00, '2026-05-19', '2026-07-06', 'inspection', '木作柜体等待复尺，可能影响尾款验收');

INSERT INTO renovation_stages (
  id, project_id, title, sequence_no, owner, plan_start, plan_end,
  amount, status, progress, note, evidence
) VALUES
('s-1001-1', 'p-1001', '拆改与垃圾清运', 1, '拆改班组', '2026-06-03', '2026-06-08', 16800.00, 'accepted', 100, '墙体拆除完成，现场已清运', '现场照片 8 张,物业施工许可'),
('s-1001-2', 'p-1001', '水电隐蔽工程', 2, '水电班组', '2026-06-09', '2026-06-21', 42000.00, 'doing', 65, '厨房和主卫布线完成，待压力测试', '水管走向图'),
('s-1001-3', 'p-1001', '泥木基础施工', 3, '泥木班组', '2026-06-22', '2026-07-18', 53000.00, 'planned', 0, '等待水电验收后进场', ''),
('s-1002-1', 'p-1002', '墙面修补与乳胶漆', 1, '油工班组', '2026-05-20', '2026-06-05', 22800.00, 'accepted', 100, '二遍面漆完成，局部色差已修补', '墙面验收照片'),
('s-1002-2', 'p-1002', '定制柜安装', 2, '木作供应商', '2026-06-08', '2026-06-18', 30400.00, 'inspection', 95, '玄关柜门缝需调整后复验', '柜体安装照片,复尺单');

INSERT INTO stage_inspections (
  id, project_id, stage_id, result, inspector, inspected_at, issues, fix_deadline
) VALUES
('i-1001', 'p-1001', 's-1001-1', 'passed', '王监理', '2026-06-08', '无结构安全问题，垃圾清运完成', NULL),
('i-1002', 'p-1002', 's-1002-2', 'rework', '王监理', '2026-06-15', '玄关柜门缝不均，厨房吊柜一处收口不齐', '2026-06-18');

INSERT INTO stage_payments (
  id, project_id, stage_id, payment_type, amount, payer, paid_at, method, note
) VALUES
('pay-1001', 'p-1001', 's-1001-1', '首期款', 42000.00, '林女士', '2026-06-03', '银行转账', '合同签订后支付 25%'),
('pay-1002', 'p-1002', 's-1002-1', '阶段款', 53200.00, '陈先生', '2026-06-06', '微信支付', '墙面阶段验收后支付');

INSERT INTO project_activities (id, project_id, activity_text, created_at) VALUES
('a-1001', 'p-1002', '定制柜安装验收退回，需 6 月 18 日前整改', '2026-06-15 18:20:00'),
('a-1002', 'p-1001', '水电隐蔽工程进度更新到 65%', '2026-06-15 15:00:00');
