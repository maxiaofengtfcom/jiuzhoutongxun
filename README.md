# 九州标讯（jiuzhoubiaoxun.com）

政府采购与招投标信息服务平台：需求发布、投标报名、加密投标、开标评标、中标公示、签约交付、合同模板、AI 评标、广告投放与线下充值核销等全流程业务。

## 技术栈

| 端 | 技术 |
| --- | --- |
| 前端 | Vue 3 · TypeScript · Vite · Naive UI · Pinia · vue-router |
| 后端 | Node.js · Express 4 · Prisma ORM · PostgreSQL |
| 支付 | 支付宝、微信支付（预留）；线下转账 + 人工核销 |
| 其他 | 微信/QQ OAuth 登录、WebSocket 实时开标、爬虫调度、winston 日志 |

## 目录结构

```
├─ src/                  # 前端（Vue3 + TS）
│  ├─ api/               # 接口封装
│  ├─ components/        # 公共组件
│  ├─ stores/            # Pinia（user / favorite）
│  ├─ views/             # 页面（含 admin/ 后台管理）
│  └─ router/            # 路由与登录鉴权
├─ server/               # 后端（Express + Prisma）
│  ├─ controllers/       # 业务控制器
│  ├─ routes/            # API 路由
│  ├─ services/          # 业务服务（扣费、广告、投标服务费等）
│  ├─ prisma/schema.prisma
│  └─ logs/              # winston 结构化日志（自动轮转）
├─ docs/                 # 需求 / 技术选型 / 说明书等文档
└─ weixinprog/           # 微信小程序（独立工程，不参与本仓库构建）
```

## 本地开发

```sh
# 1. 后端依赖（server/ 目录，Prisma 6）
cd server
npm install
cp .env.example .env   # 按需填写

# 2. 前端依赖（项目根目录）
cd ..
npm install

# 3. 数据库迁移
cd server
node_modules/.bin/prisma db push --schema prisma/schema.prisma

# 4. 启动后端（默认 3000）
node server/index.js

# 5. 启动前端（Vite 默认 5174）
npm run dev
```

> 提示：项目实际使用 PostgreSQL，库名 `duijie`。`DATABASE_URL` 见 `.env`。
> 开发期 Vite 已代理 `/api`、`/uploads`、`/ws` 到 `http://localhost:3000`。

## 常用脚本（根目录）

```sh
npm run dev            # 启动 Vite
npm run build          # 类型检查 + 生产构建
npm run type-check     # vue-tsc 类型检查
npm run lint           # ESLint 修复（src）
npm run lint:check     # ESLint 只检查
npm run format         # Prettier 格式化 src
npm run format:check   # Prettier 检查
```

## CI/CD

`.github/workflows/ci.yml` 在 push / PR 时自动执行（需先 `git init` 并推送到 GitHub）：

- **Frontend**：`npm ci` → `lint:check` → `format:check` → `type-check` → `build`
- **Backend**（`server/`）：`npm ci` → `prisma validate` → 语法检查 → 模块加载冒烟

```sh
git init && git add . && git commit -m "init"
git branch -M main
git remote add origin <你的仓库地址>
git push -u origin main
```

## 环境变量

复制 `server/.env.example` 为 `.env` 后填写。**敏感值（JWT_SECRET、收款账号、支付密钥）一律通过部署环境注入，严禁提交到代码库**。生产环境生成强密钥：

```sh
openssl rand -hex 48
```

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | PostgreSQL 连接串 |
| `JWT_SECRET` | 登录令牌签名密钥（必填，强随机） |
| `FRONTEND_URL` | CORS 白名单，逗号分隔 |
| `PAY_COLLECTION_*` | 平台线下收款账户（充值页面展示） |
| `ALIPAY_*` / `WECHAT_*` | 支付网关配置 |
| `LOG_LEVEL` | 日志级别（默认 http） |

## 测试账号（开发环境）

- 普通用户：`13266668888 / Test@1234`
- 管理员：`13800000000 / Admin@2026!`

## 文档

详见 `docs/` 目录：`使用说明书.md`、`技术选型文档.md`、`优化提升方案.md`、`全站功能对比分析报告.md` 等。
部署上线步骤见 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)。

## 代码规范

- ESLint（Vue3 essential + typescript-eslint + Prettier），入口配置 `eslint.config.js`
- 前端已开启 `noUncheckedIndexedAccess`，类型错误由 `vue-tsc` 在 `build` 阶段拦截
- `@typescript-eslint/no-explicit-any` 当前为 warn，存量 `any` 可后续分批收敛
- 后端为 JS，核心服务（`server/services/`）建议逐步补充 JSDoc 或迁移 TS
