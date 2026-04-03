# Vue 3 + Vite 对接 Spring Boot 会话认证：新手分步教程

本教程面向**零基础到能独立改代码**的读者，技术细节为主，顺序与当前仓库 `vue-platform` 一致。完成后你将理解：**Cookie 会话如何在浏览器与 SPA 中工作**、**为何要 `credentials: 'include'`**、**401 的两种含义**、**Pinia + 路由守卫如何配合**。

---

## 你将得到什么

- 前端：`Vue 3` + `Vite` + `TypeScript` + `Pinia` + `Vue Router`
- 后端假设：`Spring Boot`，`POST /api/auth/login` 等接口返回统一 JSON，`Set-Cookie: JSESSIONID=...`
- 开发时通过 **Vite 代理** 把 `/api` 转到 `localhost:8080`，浏览器以为 API 与页面**同源**，Cookie 行为简单

---

## 0. 前置条件

| 项 | 说明 |
|----|------|
| Node.js | 建议 **20 LTS** 或 22；终端执行 `node -v` 有版本号即可 |
| 包管理器 | 本仓库用 `npm`；`pnpm` / `yarn` 亦可，命令对应替换 |
| 后端 | 本地能启动，且文档中的 `/api/auth/*` 可用（默认端口常见为 `8080`） |
| 基础 | 知道 **终端**、**保存文件**、**浏览器开发者工具 Network** 三个概念即可 |

---

## 1. 创建工程骨架

### 1.1 用 Vite 创建 Vue + TS 项目

在空目录执行（若目录已有本仓库可跳过）：

```bash
npm create vite@latest vue-platform -- --template vue-ts
cd vue-platform
npm install
```

### 1.2 安装路由与状态库

```bash
npm install vue-router pinia
```

- **Vue Router**：控制 URL 与页面组件对应关系，并做**路由守卫**（进页面前检查是否登录）。
- **Pinia**：全局存放 `user`、是否已尝试恢复会话等，任何组件都能读。

### 1.3 确认 `package.json` 脚本

应至少包含：

```json
"scripts": {
  "dev": "vite",
  "build": "vue-tsc --noEmit -p tsconfig.app.json && vite build",
  "preview": "vite preview"
}
```

---

## 2. 核心概念：会话 Cookie 与「同源」

### 2.1 后端怎么记住登录状态？

1. 浏览器 `POST /api/auth/login`，校验通过后响应头里有 **`Set-Cookie: JSESSIONID=...`**（名称以实际为准，多为 `JSESSIONID`）。登录成功前通常会 **invalidate 旧会话再建新会话**（防会话固定）。
2. 之后同源的请求，浏览器**自动**带上该 Cookie，后端从 `HttpSession` 读出 **`IUser`**（默认 Session 属性名 **`user`**，由 `app.auth.session-attribute-name` 配置）。**前端不要依赖该属性名**，只依赖接口 JSON。
3. 数据模型侧：登录名对应库表 **`sm_user.code`**，接口字段仍为 **`loginName`**；`userId` 与 **`sys_employee.id`** 一致。详见仓库 `docs/认证与接口契约.md`。

### 2.2 前端必须做什么？

所有需要带 Cookie 的请求，使用 `fetch` 时必须：

```ts
credentials: 'include'
```

否则浏览器**默认**对跨站请求少带 Cookie，你会莫名其妙一直 **401**。

### 2.3 开发时为什么用 Vite 代理？

- 页面：`http://localhost:5173`
- API：若直接写 `http://localhost:8080/api/...`，属于**跨源**，要配 CORS，且 Cookie 的 `SameSite`、域名细节容易踩坑。
- 代理后：页面里只请求 **`/api/...`**（相对当前页，即 `5173`），由 **Vite 转发到 8080**。对浏览器来说请求仍是 **5173 同源**，Cookie 仍按同源规则处理，开发体验最省事。

本仓库在 `vite.config.ts`：

```ts
server: {
  proxy: {
    '/api': { target: 'http://localhost:8080', changeOrigin: true },
    '/actuator': { target: 'http://localhost:8080', changeOrigin: true },
  },
},
```

**技术细节**：`changeOrigin: true` 会把转发请求里的 `Host` 改成目标主机，避免部分后端对 Host 校验失败。

### 2.4 环境变量 `VITE_API_BASE`

- 开发走代理：`.env` 里 **`VITE_API_BASE` 留空**（或根本不建 `.env`），代码里用 `import.meta.env.VITE_API_BASE ?? ''`，最终请求路径为 `'' + '/api/auth/login'` → `/api/auth/login`。
- 生产若前后端同域：同样可留空。
- 若必须浏览器直连另一域名后端：设为完整源，如 `https://api.example.com`，且后端 CORS 必须 **`Access-Control-Allow-Credentials: true`** 且 **`Allow-Origin` 不能是 `*`**。
- 若当前后端工程**未配置 CORS**，跨源页面将无法携带凭证访问 API，需后端开启或继续用反向代理 **同源**。

---

## 3. 路径别名 `@`

`vite.config.ts` 中：

```ts
resolve: {
  alias: {
    '@': fileURLToPath(new URL('./src', import.meta.url)),
  },
},
```

`tsconfig.app.json` 中 `paths` 与之一致，IDE 与 `vue-tsc` 才能识别 `@/api/...`。

---

## 4. 第一步写类型：`src/types/auth.ts`

与后端 JSON **字段名 camelCase** 对齐，先写类型再写请求，减少拼写错误。

要点：

- **`LoginRequest`**：仅 `loginName`、`password`（当前后端无多租户）。
- **`UserSessionDto`**：`userId`、`loginName`、`displayName`。
- **`ApiSuccessBody<T>`** / **`ApiErrorBody`**：与后端统一包装一致。
- **`ApiException`**：把 HTTP 状态码和错误体一起抛出，页面只 `catch` 后展示 `message` 即可。

（具体字段以你后端《对接手册》为准，本仓库已按手册实现。）

---

## 5. 第二步写 HTTP 封装：`src/api/client.ts`

### 5.1 `fetchApi` 逐行意图

1. **`API_BASE`**：来自 `VITE_API_BASE`，代理模式下为空字符串。
2. **`credentials: 'include'`**：**必加**，否则会话 Cookie 可能不带。
3. **有 body 时**自动加 `Content-Type: application/json;charset=UTF-8`，与后端约定一致。
4. **`readApiJson`**：先 `text()` 再 `JSON.parse`，避免空 body 的 `json()` 报错。
5. **错误时**：
   - 若响应体已是 `{ success: false, code, message }`，原样用于 `ApiException`。
   - 否则根据 HTTP 状态构造兜底 `ApiErrorBody`。
6. **关键**：仅当 **`status === 401` 且 `code === 'UNAUTHORIZED'`** 时调用全局回调 `onUnauthorized`。

**为什么要区分 `UNAUTHORIZED` 与 `AUTH_FAILED`？**

- 登录失败：后端也返回 **401**，但 `code` 为 **`AUTH_FAILED`**（对外统一「账号或密码错误」）。若这里也当「未登录踢出」，会误清状态、误跳转。
- 未登录访问受保护接口：`code` 为 **`UNAUTHORIZED`**，此时应清前端用户态并去登录页。

### 5.2 `unwrapSuccessData`

成功体形如 `{ success: true, data: { ... } }`，从 `unknown` 里取出 `data` 并带上泛型 `T`，供 `apiMe`、`apiLogin` 使用。

---

## 6. 第三步写认证 API：`src/api/auth.ts`

| 函数 | 方法 | 路径 | 成功 HTTP | 说明 |
|------|------|------|-----------|------|
| `apiRegister` | POST | `/api/auth/register` | **201** | `fetchApi` 把 2xx 都当成功，故 201 可行；**不建立会话**，前端不应把返回 DTO 当已登录 |
| `apiLogin` | POST | `/api/auth/login` | 200 | 成功后浏览器存 Cookie |
| `apiLogout` | POST | `/api/auth/logout` | 200 | 体为 `{ success: true }`，不用 `unwrapSuccessData` |
| `apiMe` | GET | `/api/auth/me` | 200 | **需登录**；用于刷新/路由恢复用户 |

实现模式：

```ts
const json = await fetchApi('/api/auth/login', { method: 'POST', body: JSON.stringify(body) })
return unwrapSuccessData<UserSessionDto>(json)
```

---

## 7. 第四步 Pinia：`src/stores/auth.ts`

### 7.1 状态

- **`user`**：`UserSessionDto | null`，表示当前是否认为「已登录」。
- **`hydrated`**：是否已经尝试过用 **`GET /api/auth/me`** 恢复会话（无论成败）。

### 7.2 `hydrateFromMe`（最重要）

```ts
async function hydrateFromMe() {
  if (hydrated.value) return
  try {
    user.value = await apiMe()
  } catch {
    user.value = null
  } finally {
    hydrated.value = true
  }
}
```

**设计原因**：

- 用户**直接打开**需要登录的 URL（例如 `/`）时，内存里没有 `user`，必须问后端「Cookie 还有效吗」。
- 只应在**第一次进入受保护路由**时调用一次；之后 `hydrated === true` 则不再重复打 `/me`，避免对 `/me` **401** 无限重试。
- **公开路由**（登录、注册）**不要**调用它，否则未登录用户每次进登录页也会打 `/me`，多余且噪音大。

### 7.3 `POST /api/auth/logout` 的响应形状

手册约定成功体为 **`{ "success": true }`**，**没有** `data`，不是 `ApiSuccessBody`。`apiLogout` 单独判断 `success === true`，**勿**使用 `unwrapSuccessData`。

### 7.4 `login` / `logout` / `onSessionExpired`

- **`login`**：`apiLogin` 成功后写入 `user`，并 `hydrated = true`（已明确身份，不必再依赖首次 `/me` 流程）。
- **`logout`**：调后端 `logout` 清会话，前端 `user = null`，`hydrated` 保持 `true`（已知未登录，不必再狂刷 `/me`）。
- **`onSessionExpired`**：给 **`fetchApi` 的 401 UNAUTHORIZED 回调**用：只清 `user`，同样 **`hydrated = true`**。

---

## 8. 第五步路由：`src/router/index.ts`

### 8.1 路由表

- **`Login`、`Register`**：`meta.public` 仅作文档用；守卫里用 **`name` 白名单**判断公开页。
- **`Home`**（`/`）：需要登录。
- **兜底**：未知路径重定向到 `/`。

### 8.2 `beforeEach` 逻辑顺序

1. 若目标路由名在 `publicNames`（`Login` / `Register`）：
   - 若**已有 `user`**，再访问登录/注册 → 重定向到安全站内路径（`redirect` query 需校验，防 `//evil.com` 开放重定向），见 `src/utils/redirect.ts`。
   - 否则 **`return true`** 直接放行（**不调 `/me`**）。
2. 否则为受保护路由：
   - **`await auth.hydrateFromMe()`**
   - 若仍无 `user` → `return { name: 'Login', query: { redirect: to.fullPath } }`

---

## 9. 第六步入口挂载：`src/main.ts`

在 `app.use(pinia)`、`app.use(router)` 之后调用：

```ts
setUnauthorizedHandler(() => {
  const auth = useAuthStore()
  auth.onSessionExpired()
  const r = router.currentRoute.value
  if (r.name === 'Login' || r.name === 'Register') return
  void router.replace({ name: 'Login', query: { redirect: r.fullPath } })
})
```

**顺序很重要**：必须先注册 Pinia，否则 `useAuthStore()` 不可用。

**为何公开页要 `return`**：在登录页若某处误调了需登录接口导致 401，不应再 `replace` 到自己造成闪烁或死循环。

---

## 10. 页面层（实现顺序建议）

1. **`LoginView.vue`**：表单校验 → `auth.login` → `router.replace` 到 `redirect` 或 `/`。
2. **`RegisterView.vue`**：`auth.register` → **不要**写 `user`；跳转 `Login` 并带 `loginName`、`registered=1`。
3. **`MainLayout.vue` + `HomeDashboardView.vue`**：侧栏导航 + 工作台；`logout` 在布局内。

UI 可后做；**逻辑必须先跑通**。

---

## 11. 联调检查清单（按顺序做）

1. 启动后端（如 `8080`）。
2. 项目根目录：`npm run dev`，浏览器打开 Vite 地址（如 `5173`）。
3. **Network** 面板：
   - 登录请求：状态 **200**，响应头有 **`Set-Cookie`**（若 HttpOnly 正常）。
   - 后续 **`GET /api/auth/me`**：请求头里 **Request Headers** 应有 **`Cookie: JSESSIONID=...`**（视浏览器展示方式而定）。
4. 刷新首页：应能靠 Cookie 恢复用户；清 Cookie 后应被踢回登录。

---

## 12. 常见故障（技术对照）

| 现象 | 可能原因 |
|------|----------|
| 一直 401 | 未加 `credentials: 'include'`；或开发未走代理却跨域未配凭证 |
| 登录成功下一请求仍 401 | `SameSite` / 域名 / `context-path` 与前端 URL 不一致 |
| 登录失败却跳转登录页 | 把 `AUTH_FAILED` 也当成 `UNAUTHORIZED` 处理了；应对齐 `client.ts` 里的判断 |
| 注册成功但以为已登录 | 后端注册 **不建会话**；必须再 `login` |
| TypeScript 报 `@/` 找不到 | 检查 `vite.config.ts` 与 `tsconfig.app.json` 的 `paths` |

---

## 13. 与本仓库文件的对应关系

| 主题 | 路径 |
|------|------|
| 全局样式 / CSS 变量 | `src/styles/global.css` |
| fetch 与 401 策略 | `src/api/client.ts` |
| 认证 REST 封装 | `src/api/auth.ts` |
| 类型与 `ApiException` | `src/types/auth.ts` |
| Pinia | `src/stores/auth.ts` |
| 路由与守卫 | `src/router/index.ts` |
| 401 回调注册 | `src/main.ts` |
| 开发代理 | `vite.config.ts` |
| 环境示例 | `.env.example` |

---

## 14. 建议的「自己动手」练习

1. 在 `fetchApi` 里 **临时去掉** `credentials: 'include'`，观察 Network 与 401，再改回来。
2. 把 `beforeEach` 里对公开路由的判断改错（例如对 `Login` 也 `hydrateFromMe`），用 Network 数 `/me` 调用次数。
3. 读一遍后端 `GlobalExceptionHandler` 或等价逻辑，对照前端的 `ErrorCode` 与 HTTP 状态。

完成以上三步，你对「会话 + SPA + 路由」的理解会明显扎实。

---

*文档版本与仓库 `vue-platform` 当前实现对齐；后端契约变更时请同步改类型与 `auth.ts`，并更新本节与手册。*
