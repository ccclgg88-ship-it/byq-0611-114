# 健康管理 · 数据看板

生活百科企业站「健康管理」频道只读数据看板。展示步数、睡眠时长、饮水量、心率区间等指标的日 / 周 / 月趋势，支持图表联动刷选。

---

## 技术栈

- **前端**: React 18 + TypeScript (strict) + Vite + TailwindCSS + ECharts 5 (echarts-for-react) + Zustand + lucide-react
- **后端**: Express + tsx (ESM)
- **测试**: Vitest
- **部署**: Docker Compose

---

## 快速开始

```bash
# 安装依赖
npm install

# 同时启动前端 (5173) + API 服务 (3001)
npm run dev

# 单独运行
npm run client:dev   # 前端 Vite dev server
npm run server:dev   # 后端 nodemon + tsx

# 构建 & 类型检查
npm run build
npm run check

# 运行单元测试
npm run test

# Docker 部署
docker-compose up -d
```

---

## 功能特性

### 指标展示
- **≥4 种图表类型**:
  - 步数趋势（折线图，带渐变面积 + 目标线）
  - 睡眠时长（柱状图，带推荐阈值线）
  - 饮水达标率（环形进度 / 仪表盘）
  - 年度步数（日历热力图）
  - 心率分区（RESTING / ACTIVE 上下双图，不混轴）
- 顶部 Tab 切换 **日 / 周 / 月**，图表与 KPI 同步刷新
- 日视图最多 31 个点，周视图 12 周，月视图 12 月

### 数据与状态流转
- Mock 时序数据按 `granularity` 返回不同聚合粒度（日=原始，周=按周聚合，月=按月聚合）
- 折线图刷选某区间后，其余图表仅展示该区间内数据
- **双击**折线图重置刷选
- 刷选区间最短 1 个粒度单位，最长不超过当前周期 80%

### 跨模块集成
- KPI 卡片展示当前周期汇总与环比（百分比箭头升降，previous=0 显示「—」）
- 点击 KPI 卡片滚动定位到对应图表
- 一键导出当前视图为 PNG（html2canvas，2x 缩放）

### 异常与边界
- 数据缺失点：折线留空，tooltip 标注「无记录」
- 加载超时 **8 秒** 显示骨架屏 + 超时提示
- 移动端（≤768px）图表改为纵向堆叠

---

## 指标口径说明

| 指标 | 字段 | 单位 | 聚合方式 (日/周/月) | 环比口径 | 备注 |
|------|------|------|-------------------|----------|------|
| 步数 | `steps` | 步 | **求和** (sum) | 本周期总步数 vs 上一等长周期总步数 | 周/月视图为该周期内所有天数的步数总和；目标参考线 8000 步/天 |
| 睡眠时长 | `sleepHours` | 小时 | **平均** (avg) | 本周期日均睡眠 vs 上一等长周期日均睡眠 | 取非空值的算术平均，保留 1 位小数；推荐线 7 小时/天 |
| 饮水量 | `waterMl` | ml | **平均** (avg) | 本周期日均饮水 vs 上一等长周期日均饮水 | 取非空值的算术平均，四舍五入取整；环形图以 2000 ml/天为目标 |
| 静息心率 | `heartRateResting` | bpm | **平均** (avg) | 本周期平均静息心率 vs 上一等长周期均值 | RESTING 区间独立展示，不与 ACTIVE 混轴；正常范围约 55–80 bpm |
| 活动心率 | `heartRateActive` | bpm | **平均** (avg) | 本周期平均活动心率 vs 上一等长周期均值 | ACTIVE 区间独立展示，不与 RESTING 混轴；正常范围约 100–160 bpm |

### 环比计算公式
```
环比(%) = (current - previous) / previous × 100
```
- previous = 0 时，显示为「—」
- 正值为 ↑ 上升（绿色），负值为 ↓ 下降（红色）

---

## API 接口

### `GET /api/health/metrics`
获取指定粒度的健康指标时序数据与汇总。

**Query Parameters**:
| 参数 | 类型 | 必填 | 可选值 | 说明 |
|------|------|------|--------|------|
| `granularity` | string | 是 | `day` \| `week` \| `month` | 时间聚合粒度 |
| `from` | string | 否 | `YYYY-MM-DD` | 查询起始日期，默认按粒度自动推算 |
| `to` | string | 否 | `YYYY-MM-DD` | 查询结束日期，默认按粒度自动推算 |

**Response**:
```json
{
  "success": true,
  "data": {
    "series": [
      { "metric": "steps", "unit": "步", "data": [{ "name": "2024-01-01", "timestamp": "2024-01-01", "value": 8500 }] }
    ],
    "summary": {
      "steps": { "current": 250000, "previous": 230000, "unit": "步" }
    },
    "granularity": "day",
    "from": "2024-01-01",
    "to": "2024-01-31"
  }
}
```

### `GET /api/health/raw`
返回全部 90 天伪随机种子数据，用于刷选后本地重新聚合汇总。

---

## 前端交付物清单

| 路径 | 说明 |
|------|------|
| `src/pages/HealthDashboard.tsx` | 看板主页面，Tab 切换 / 刷选联动 / PNG 导出 / KPI 联动 |
| `src/components/KPICard.tsx` | KPI 卡片，含环比百分比箭头升降，点击滚动定位 |
| `src/components/Skeleton.tsx` | 骨架屏 + 超时错误视图 |
| `src/components/charts/ChartCard.tsx` | 图表通用卡片包装器 |
| `src/components/charts/StepsLineChart.tsx` | 步数折线图（主刷选源，双击重置） |
| `src/components/charts/SleepBarChart.tsx` | 睡眠柱状图 |
| `src/components/charts/WaterRingChart.tsx` | 饮水量环形进度图 |
| `src/components/charts/CalendarHeatmap.tsx` | 年度步数日历热力图 |
| `src/components/charts/HeartRateChart.tsx` | 心率分区图（RESTING / ACTIVE 双图） |
| `src/hooks/useBrushSync.ts` | 刷选联动 Hook |
| `src/hooks/useResponsive.ts` | 响应式断点 Hook |
| `src/hooks/useTheme.ts` | 明暗主题切换 Hook |
| `src/lib/healthUtils.ts` | 纯函数工具：环比 / 聚合 / 过滤 / 校验 |
| `src/services/healthApi.ts` | API 封装（含 8s 超时） |
| `src/types/health.ts` | 全部 TypeScript 类型定义 |

---

## 测试

```bash
npm run test
```

覆盖纯函数 ≥ 4 组：
1. `calcCompareRatio` / `formatCompareRatio` — 环比计算与格式化（含 previous=0 边界）
2. `sumNonNull` / `avgNonNull` — 空值安全聚合
3. `filterSeriesByBrushRange` — 按刷选区间过滤时序
4. `validateBrushRange` — 刷选区间校验（长度、边界、顺序）
5. `buildSummary` / `filterSummaryByBrushRange` — 汇总构建与刷选后重新聚合

---

## Docker 部署

```bash
# 构建并启动
docker-compose up -d --build

# 查看日志
docker-compose logs -f

# 停止
docker-compose down
```

服务启动后：
- API 服务: `http://localhost:3001`
- 前端静态页: `http://localhost:8080` (需通过 API 服务配合，或直接访问 Vite preview)

---

## 目录结构

```
.
├── api/                       # Express 后端
│   ├── data/healthSeed.ts     # 90 天伪随机健康数据种子
│   ├── routes/health.ts       # /api/health/* 路由
│   ├── app.ts                 # Express 应用
│   └── server.ts              # 本地开发入口
├── src/                       # React 前端
│   ├── components/            # UI 组件
│   │   └── charts/            # 图表组件
│   ├── hooks/                 # 自定义 Hooks
│   ├── lib/                   # 纯函数工具
│   ├── pages/HealthDashboard.tsx
│   ├── services/healthApi.ts
│   └── types/health.ts
├── docker-compose.yml
├── Dockerfile
└── vitest.config.ts
```
