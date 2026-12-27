# 部署指南（九州标讯）

目标环境：Linux 服务器 + Nginx（或 Caddy）+ Node.js ≥ 22 + PostgreSQL。

## 1. 服务器准备

```bash
# Node.js 22+
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs

# PostgreSQL
apt install -y postgresql
createdb duijie
```

## 2. 构建前端

```bash
npm ci
npm run build        # 产出 dist/
```

## 3. 后端部署

```bash
cd server
npm ci
cp .env.example .env
# 填写 DATABASE_URL / JWT_SECRET / PAY_COLLECTION_* / 支付配置

# 同步数据库结构
node_modules/.bin/prisma db push --schema prisma/schema.prisma

# 启动（推荐 pm2 托管）
npm i -g pm2
pm2 start index.js --name jiuzhou-api -i 1
pm2 save && pm2 startup
```

### 环境变量注入（必做）

- `JWT_SECRET`：`openssl rand -hex 48` 生成，**不要**使用仓库内任何示例值。
- `PAY_COLLECTION_ACCOUNT`：真实收款账号通过环境注入，不要写回 `.env` 提交。⚠️ **当前值为空，会直接导致 `/api/payment/accounts` 返回空账号（上线阻断项 P0-1）。**
- 上线前核对 `server/.env` 中微信 OAuth 密钥是否为真实生产凭证，废弃测试值。
- ⚠️ 支付宝/微信商户参数（`ALIPAY_APP_ID`、`WECHAT_APP_ID`、`WECHAT_MCH_ID` 等）当前为空；notify/return URL 为 `localhost`，上线前须改为 `https://www.jiuzhoubiaoxun.com/api/payment/.../notify`（P0-3）。
- ⚠️ 短信验证码当前未接真实网关，仅打印到服务日志（P0-2）；接入前请关闭手机号登录入口或勿依赖短信验证。

### 上线前必须补充的安全项（详见 docs/上线前检查与测试报告.md）

> 更新（2026-08-11）：以下 ①②④⑤ 已在代码中修复/实现，上线时验证生效即可；③ WS 鉴权仍未做。

- [x] `app.set('trust proxy', 1)` 已加入 `server/index.js`（P1，✅ 已修复）。
- [x] `/api/sms/send` 已挂 IP 限流（5 次/10 分钟）（P1，✅ 已修复）。
- [ ] WebSocket `/ws` 握手增加 JWT 鉴权，避免凭 `?userId=` 伪造他人连接（P1）。
- [x] 上传大小统一：`/api/upload` 单独 `express.json({ limit: '20mb' })`，全局仍 2mb（P1，✅ 已修复；上线时与 nginx `client_max_body_size` 对齐）。
- [x] `GET /healthz` 已实现（含 `SELECT 1` DB 探测）（✅ 已实现）。

## 4. Nginx 反向代理

```nginx
# 建议同时开启压缩与基础安全头
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;
gzip_min_length 1k;

server {
    listen 443 ssl;
    server_name www.jiuzhoubiaoxun.com;
    # ssl_certificate / ssl_certificate_key ...

    # 前端静态资源
    root /var/www/jiuzhou/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;   # history 路由
    }

    # 健康检查（探活用，放行给监控）
    location = /healthz {
        proxy_pass http://127.0.0.1:3000/healthz;
    }

    # 后端 API
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 上传文件
    location /uploads/ {
        proxy_pass http://127.0.0.1:3000;
    }

    # WebSocket（实时开标/通知）
    location /ws {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

> 前端已通过 `helmet()` 设置安全响应头，`/uploads` 静态托管带 `X-Content-Type-Options: nosniff`。

## 5. 日志与监控

- 后端结构化日志：`server/logs/app.log`、`server/logs/error.log`，单文件 20MB、保留 7 份自动轮转。
- 日志级别由 `LOG_LEVEL` 控制（生产建议 `info`）。
- pm2 日志：`pm2 logs jiuzhou-api`。

## 6. 上线安全检查清单

- [ ] `JWT_SECRET` 已替换为强随机值，旧 token 全部失效（用户需重新登录）
- [ ] `.env` 不含真实银行账号；`PAY_COLLECTION_ACCOUNT` 由环境变量注入（当前为空 ❌）
- [ ] 微信 OAuth / 支付宝 / 微信支付密钥均为生产凭证（当前支付参数为空 ❌；微信 v3 回调解密+金额校验代码已就绪 ✅）
- [ ] 短信验证码已接入真实服务商或已关闭手机号验证码入口（当前未接 ❌）
- [ ] `app.set('trust proxy', 1)`、`/api/sms` 限流已生效（✅ 已修复，重启后生效）；WS 握手鉴权仍未做 ❌
- [ ] `npm run type-check`、`npm run lint:check` 通过
- [ ] 数据库备份策略就绪（`pg_dump` 定时任务）
- [ ] 配置 HTTPS 与自动续期（certbot / caddy）
- [ ] `/healthz` 健康检查已接入站点探活（✅ 接口已实现，待接入）
