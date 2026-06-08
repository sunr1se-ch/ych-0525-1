# 社区堆肥箱翻堆间隔分析系统

基于 React + Node.js + SQLite 的社区堆肥箱温度监控与翻堆智能分析系统。

## 功能特性

- 📊 **温差趋势分析**：多箱叠加折线图，实时展示堆心与表层温差日均值变化
- 🔍 **智能筛选**：支持箱号多选、日期范围筛选
- ⚠️ **翻堆建议**：自动识别需要翻堆的堆肥箱（连续3天温差<5℃ 且 距上次翻堆≥14天）
- ✅ **手动确认**：一键确认翻堆，自动更新上次翻堆日期
- 📁 **CSV 导入**：支持批量导入测温记录
- 🐳 **Docker 一键部署**：开箱即用

## 核心算法

### 翻堆建议判断规则
1. 计算每箱每日 **堆心温度 - 表层温度** 的平均值
2. 按日期倒序检查，统计连续 **温差 < 5℃** 的天数
3. 若连续天数 ≥ 3 **且** 距上次翻堆日期 ≥ 14 天 → 标记为「建议翻堆」

### CSV 导入格式
```csv
箱号,记录日期,堆心温度,表层温度
A-01,2026-06-01,55.2,38.5
A-01,2026-06-02,54.8,39.1
```

## 快速开始

### 方式一：Docker 一键启动（推荐）

```bash
# 构建并启动
docker-compose up -d --build

# 访问应用
# 前端：http://localhost:8080
# 后端 API：http://localhost:3001

# 停止服务
docker-compose down

# 查看日志
docker-compose logs -f
```

### 方式二：本地开发

```bash
# 安装依赖
npm install

# 同时启动前后端开发服务器
npm run dev

# 或分别启动
npm run server:dev    # 后端：http://localhost:3001
npm run client:dev    # 前端：http://localhost:5173
```

### 方式三：生产构建

```bash
# 构建前后端
npm run build

# 启动后端服务
node dist/api/server.js

# 前端静态文件位于 dist/ 目录，可使用 Nginx 托管
```

## 种子数据

系统首次启动时自动初始化以下种子数据：

### 堆肥箱（5个）
| 箱号 | 容积 | 上次翻堆日期 |
|------|------|--------------|
| A-01 | 500L | 2026-05-15 |
| A-02 | 500L | 2026-05-20 |
| B-01 | 800L | 2026-05-10 |
| B-02 | 800L | 2026-05-25 |
| C-01 | 600L | 2026-05-18 |

### 测温记录
- 每箱 30 天的温度数据（2026-05-08 至 2026-06-06）
- 包含堆心温度、表层温度
- 部分箱子后期会出现温差缩小趋势，触发翻堆建议

## 项目结构

```
├── api/                    # 后端代码
│   ├── db/                # 数据库操作
│   ├── routes/            # API 路由
│   ├── services/          # 业务逻辑
│   ├── types/             # TypeScript 类型
│   ├── app.ts             # Express 应用
│   └── server.ts          # 服务入口
├── src/                   # 前端代码
│   ├── components/        # React 组件
│   ├── pages/             # 页面组件
│   ├── services/          # API 服务
│   ├── types/             # TypeScript 类型
│   ├── utils/             # 工具函数
│   ├── App.tsx            # 应用入口
│   └── main.tsx           # React 入口
├── samples/               # 示例数据
├── data/                  # SQLite 数据库文件
├── docker-compose.yml     # Docker Compose 配置
├── Dockerfile.frontend    # 前端 Dockerfile
├── Dockerfile.backend     # 后端 Dockerfile
└── nginx.conf             # Nginx 配置
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/bins` | 获取所有堆肥箱 |
| GET | `/api/analysis` | 获取分析结果（温差日均值、翻堆建议） |
| POST | `/api/bins/:id/turn` | 确认翻堆，更新翻堆日期 |
| POST | `/api/temperatures/import` | 导入 CSV 测温记录 |
| GET | `/api/health` | 健康检查 |

## 技术栈

- **前端**：React 18 + TypeScript + Vite + TailwindCSS 3 + ECharts
- **后端**：Node.js + Express 4 + TypeScript
- **数据库**：SQLite3
- **容器化**：Docker + Nginx

## 数据持久化

Docker 部署时，数据库文件通过 Docker Volume 持久化：
```yaml
volumes:
  - compost_data:/app/data
```

## License

MIT
