标讯通九州，服务零门槛。

Here is the complete, detailed information about the duijie-web project:

1. DATABASE MODELS (Prisma Schema)
User (users)
Field	Type	Notes
id	String (cuid)	PK
phone	String	unique
email	String?	unique, nullable
password	String?	nullable, bcrypt hashed
nickname	String	
avatar	String?	
role	Role enum	default: PROVIDER
creditScore	Float	default: 5.0
isVerified	Boolean	default: false
isActive	Boolean	default: true
intro	String?	
company	String?	
tags	String[]	array
realName	String?	
idCard	String?	
createdAt	DateTime	
updatedAt	DateTime	
Relations: demands (Publisher), applications, orders (Buyer), ordersAsSeller, favorites, payments, sentMessages, receivedMessages, sentEvaluations, receivedEvaluations, reportedComplaints, targetComplaints

Role Enum
PUBLISHER (demand creator/buyer)
PROVIDER (service provider/seller)
ADMIN
Demand (demands)
Field	Type	Notes
id	String (cuid)	PK
title	String	
category	String	
description	String	
budgetMin	Int	
budgetMax	Int	
deadline	DateTime	
status	DemandStatus	default: PENDING
viewCount	Int	default: 0
favoritedCount	Int	default: 0
createdAt	DateTime	
updatedAt	DateTime	
publisherId	String	FK -> User
Relations: publisher, applications, order, favorites

DemandStatus Enum
PENDING, ACTIVE, MATCHED, COMPLETED, EXPIRED, REJECTED

Application (applications)
Field	Type	Notes
id	String (cuid)	PK
demandId	String	FK -> Demand
providerId	String	FK -> User
proposal	String	
price	Int	
status	ApplicationStatus	default: PENDING
createdAt	DateTime	
updatedAt	DateTime	
Unique constraint: [demandId, providerId]

ApplicationStatus Enum
PENDING, APPROVED, REJECTED, WITHDRAWN

Order (orders)
Field	Type	Notes
id	String (cuid)	PK
demandId	String	unique, FK -> Demand
buyerId	String	FK -> User ("Buyer")
sellerId	String	FK -> User ("Seller")
amount	Int	
platformFee	Int	
status	OrderStatus	default: ACTIVE
contractUrl	String?	
createdAt	DateTime	
updatedAt	DateTime	
completedAt	DateTime?	
Relations: complaints, evaluations

OrderStatus Enum
ACTIVE, COMPLETED, DISPUTE, CANCELLED

Payment (payments)
Field	Type	Notes
id	String (cuid)	PK
orderId	String	
userId	String	FK -> User
amount	Int	(stored in fen/cents)
type	PaymentType	
status	PaymentStatus	default: PENDING
transactionId	String?	
channel	String?	
createdAt	DateTime	
completedAt	DateTime?	
PaymentType Enum
DEPOSIT, RELEASE, WITHDRAW, REFUND

PaymentStatus Enum
PENDING, SUCCESS, FAILED

Message (messages)
Field	Type	Notes
id	String (cuid)	PK
fromUserId	String	FK -> User ("FromUser")
toUserId	String	FK -> User ("ToUser")
content	String	
type	MessageType	default: CHAT
isRead	Boolean	default: false
readAt	DateTime?	
createdAt	DateTime	
Index: [fromUserId, toUserId]

MessageType Enum
CHAT, SYSTEM, ORDER

Evaluation (evaluations)
Field	Type	Notes
id	String (cuid)	PK
orderId	String	FK -> Order
fromUserId	String	FK -> User ("FromUser")
toUserId	String	FK -> User ("ToUser")
score	Float	
comment	String?	
createdAt	DateTime	
Unique constraint: [orderId, fromUserId]

Favorite (favorites)
Field	Type	Notes
id	String (cuid)	PK
userId	String	FK -> User
demandId	String	FK -> Demand
createdAt	DateTime	
Unique constraint: [userId, demandId]

Complaint (complaints)
Field	Type	Notes
id	String (cuid)	PK
orderId	String	FK -> Order
reporterId	String	FK -> User ("Reporter")
targetUserId	String	FK -> User ("TargetUser")
reason	String	
description	String?	
status	ComplaintStatus	default: PENDING
resolution	String?	
createdAt	DateTime	
resolvedAt	DateTime?	
ComplaintStatus Enum
PENDING, RESOLVED, REJECTED

2. ALL BACKEND API ENDPOINTS
Auth Routes (/api/auth) — server/routes/auth.js
Method	Path	Auth	Handler
POST	/api/auth/register	No	register
POST	/api/auth/login	No	login
GET	/api/auth/me	Yes	me
POST	/api/auth/logout	Yes	logout
Demand Routes (/api/demand) — server/routes/demand.js
Method	Path	Auth	Role	Handler
GET	/api/demand/	No	—	getDemands
GET	/api/demand/hot-categories	No	—	getHotCategories
GET	/api/demand/recommend	No	—	getRecommendDemands
GET	/api/demand/mine	Yes	any	getMyDemands
GET	/api/demand/my-accepts	Yes	any	getMyAccepts
GET	/api/demand/:id	No	—	getDemandById
POST	/api/demand/	Yes	any	createDemand
POST	/api/demand/:id/apply	Yes	PROVIDER	applyDemand
User Routes (/api/user) — server/routes/user.js
Method	Path	Auth	Handler
GET	/api/user/me	Yes	getUserInfo
PUT	/api/user/me	Yes	updateUserInfo
POST	/api/user/change-password	Yes	changePassword
GET	/api/user/me/income	Yes	getIncomeRecords
GET	/api/user/me/withdrawals	Yes	getWithdrawals
POST	/api/user/me/withdraw	Yes	withdraw
GET	/api/user/provider/:id	No	getProviderDetail
Message Routes (/api/message) — server/routes/message.js
Method	Path	Auth	Handler
GET	/api/message/	Yes	getMessages
POST	/api/message/send	Yes	sendMessage
PUT	/api/message/:id/read	Yes	markAsRead
PUT	/api/message/read-all	Yes	markAllAsRead
Favorite Routes (/api/favorite) — server/routes/favorite.js
Method	Path	Auth	Handler
GET	/api/favorite/	Yes	getFavorites
POST	/api/favorite/:demandId/toggle	Yes	toggleFavorite
GET	/api/favorite/:demandId/check	Yes	checkFavorite
Payment Routes (/api/payment) — server/routes/payment.js
Method	Path	Auth	Handler
POST	/api/payment/init-demo	No	initDemoData
POST	/api/payment/alipay/create	Yes	createAlipayPayment
POST	/api/payment/wechat/create	Yes	createWechatPayment
POST	/api/payment/alipay/notify	No (callback)	handleAlipayNotify
POST	/api/payment/wechat/notify	No (callback)	handleWechatNotify
POST	/api/payment/mock/notify-success	No (dev only)	mockNotifySuccess
GET	/api/payment/status/:orderId	No	queryPayment
GET	/api/payment/order/:orderId	No	getOrderDetail
Admin Routes (/api/admin) — server/routes/admin.js (ALL require ADMIN role)
Method	Path	Auth	Handler
GET	/api/admin/stats	Yes + ADMIN	getDashboardStats
GET	/api/admin/users	Yes + ADMIN	getUsers
PUT	/api/admin/users/:userId/toggle-status	Yes + ADMIN	toggleUserStatus
GET	/api/admin/demands/pending	Yes + ADMIN	getPendingDemands
POST	/api/admin/demands/:id/approve	Yes + ADMIN	approveDemand
POST	/api/admin/demands/:id/reject	Yes + ADMIN	rejectDemand
GET	/api/admin/orders	Yes + ADMIN	getOrders
GET	/api/admin/settings	Yes + ADMIN	getSettings
POST	/api/admin/settings	Yes + ADMIN	saveSettings
Provider Routes (/api/provider) — server/routes/provider.js
Method	Path	Auth	Role	Handler
GET	/api/provider/me/profile	Yes	PROVIDER	getMyProviderProfile
POST	/api/provider/me/profile	Yes	PROVIDER	saveProviderProfile
3. ALL FRONTEND ROUTES
Path	Name	Component	Auth Required
/	home	HomePage.vue	No
/login	login	LoginPage.vue	No
/register	register	RegisterPage.vue	No
/demands	demands	DemandListPage.vue	No
/demands/:id	demandDetail	DemandDetailPage.vue	No
/publish	publish	PublishDemandPage.vue	Yes
/my/demands	myDemands	MyDemandsPage.vue	Yes
/my/accepts	myAccepts	MyAcceptsPage.vue	Yes
/my/messages	messageCenter	MessageCenterPage.vue	Yes
/my/profile	profile	ProfilePage.vue	Yes
/my/earnings	earnings	EarningsPage.vue	Yes
/help	help	HelpPage.vue	No
/providers/:id	providerDetail	ProviderDetailPage.vue	No
/payment	PaymentPage	PaymentPage.vue	Yes
/admin	admin	AdminDashboard.vue	Yes + admin role
/admin/demands/audit	adminDemandsAudit	AdminDemandAudit.vue	Yes + admin role
/admin/users	adminUsers	AdminUsers.vue	Yes + admin role
/admin/orders	adminOrders	AdminOrders.vue	Yes + admin role
/admin/settings	adminSettings	AdminSettings.vue	Yes + admin role
Router Guard Logic:

If route has meta.requiresAuth and no token in localStorage → redirect to /login?redirect=...
If path starts with /admin, checks localStorage.user.role === 'admin' → redirect to login or home if not admin
4. SEED DATA (Test Accounts & Data)
Users (Password: 123456 for ALL)
Phone	Name	Role	Credit	Verified	Company	Tags
13800001001	张先生	PUBLISHER	4.8	Yes	星云科技有限公司	企业管理, 电商, SaaS
13800001002	李女士	PUBLISHER	4.5	Yes	明远品牌设计工作室	品牌设计, 营销, 视觉
13900002001	王技术	PROVIDER	4.9	Yes	极客科技工作室	Vue.js, React, Node.js, 全栈开发, 小程序
13900002002	李设计	PROVIDER	4.7	Yes	三原色设计工作室	UI设计, UX设计, Figma, 品牌设计
13900002003	赵运营	PROVIDER	4.3	Yes	增长引擎工作室	小红书运营, 抖音运营, 内容策划, 数据分析
13700000001	系统管理员	ADMIN	5.0	Yes	九州标讯运营团队	admin
Demands (9 total)
#	Title	Category	Budget	Status	Publisher
1	企业官网开发	软件开发	5000-10000	ACTIVE	张先生
2	品牌LOGO与VI设计	设计	3000-6000	ACTIVE	李女士
3	微信小程序商城开发	软件开发	15000-25000	ACTIVE	张先生
4	社交媒体运营方案策划	运营	8000-15000	ACTIVE	李女士
5	企业宣传片制作	视频制作	10000-20000	ACTIVE	张先生
6	市场调研与竞品分析报告	咨询	5000-12000	ACTIVE	李女士
7	Vue3后台管理系统开发	软件开发	12000-18000	MATCHED	张先生
8	APP界面UI设计项目	设计	6000-10000	COMPLETED	李女士
9	企业ERP系统开发	软件开发	30000-50000	PENDING	张先生
Applications (5 total)
Demand	Provider	Price	Status	Proposal
企业官网开发	王技术	8000	PENDING	5年经验, Vue3+Node.js
企业官网开发	李设计	9500	PENDING	设计+开发一体化
品牌LOGO与VI设计	李设计	5000	PENDING	30+企业经验
微信小程序商城开发	王技术	20000	PENDING	3个商城经验
社交媒体运营方案策划	赵运营	10000	APPROVED	2年美妆运营经验
Orders (3 total)
#	Demand	Buyer	Seller	Amount	Fee	Status
1	Vue3后台管理系统	张先生	王技术	15000	1200	ACTIVE
2	APP界面UI设计	李女士	李设计	8000	640	COMPLETED
3	企业宣传片制作	张先生	赵运营	15000	1200	DISPUTE
Payments (2)
Order 1: DEPOSIT, 15000, alipay, SUCCESS
Order 2: DEPOSIT, 8000, wechat, SUCCESS
Messages (4)
王技术 → 张先生: CHAT, unread (about 企业官网开发)
张先生 → 王技术: CHAT, read (reply asking for details)
系统管理员 → 张先生: SYSTEM, read (需求已通过审核)
系统管理员 → 王技术: SYSTEM, unread (报名已被查看)
Evaluations (2, both on Order 2)
李女士 → 李设计: 5.0, "设计非常满意"
李设计 → 李女士: 4.8, "客户需求清晰"
Favorites (5)
王技术: 企业官网开发, 微信小程序商城
李设计: 企业官网开发, 品牌LOGO
赵运营: 社交媒体运营
Complaints (1)
Order 3 (DISPUTE): 张先生 → 赵运营, "交付质量不达标", PENDING
5. SERVER CONFIG
Framework: Express.js with CORS, JSON body parser (10MB limit)
Port: env PORT or 3000
Frontend URL: env FRONTEND_URL or http://localhost:5173
Database: PostgreSQL (via Prisma + PrismaPg adapter)
JWT Secret: env JWT_SECRET or duijie_jwt_secret_2026
Payment gateways:
Alipay: appId, privateKey, alipayPublicKey, gateway (openapi.alipay.com), notifyUrl, returnUrl
WeChat Pay: appId, mchId, apiV3Key, notifyUrl, serialNo, privateKeyPath, platformCertPath
API prefix: All routes under /api/*
404 handler: Returns { code: 404, message: '接口不存在' }
Error handler: Returns { code: 500, message: '服务器内部错误' }
6. AUTH MIDDLEWARE (authMiddleware.js)
authMiddleware: Extracts Bearer <token> from Authorization header, verifies with JWT, sets req.user = decoded. Returns 401 if missing/invalid.
requireRole(roles[]): Checks req.user.role is in the allowed roles array. Returns 403 if unauthorized.
JWT payload contains { userId, role } (inferred from controller usage of req.user.userId).
7. FRONTEND PAGE FEATURES
HomePage (/)
HeroSection with role-based navigation (publisher → /publish, provider → /demands)
SearchBar → navigates to /demands?keyword=...
CategoryTags → navigates to /demands?category=...
RecommendList → calls getRecommendDemands()
AppHeader + AppFooter
AdminSettings (/admin/settings)
Platform service fee rate (1-20%, default 8%)
Auto audit toggle (AI auto-review demands)
Demand expiry days (1-90, default 30)
Real-name verification requirement toggle
Save button
Admin sidebar with: 数据总览, 需求审核, 用户管理, 订单管理, 系统设置
AdminOrders (/admin/orders)
Statistics bar: total, active, completed, dispute counts
Order table: ID, demand title, amount, buyer, seller, status, view action
Status tags: 进行中 (active), 已完成 (completed), 争议中 (dispute)
AdminDemandAudit (/admin/demands/audit)
Category filter dropdown (全部, 软件开发, 设计, 运营, 咨询, 营销, 视频制作)
Pending demand cards showing: category tag, status, title, description, budget, publisher, date
Actions: 通过 (approve), 驳回 (reject), 查看 (view detail → /demands/:id)
Badge showing pending count in sidebar
MyDemandsPage (/my/demands)
"发布新需求" button → /publish
Status tabs: 全部, 审核中, 进行中, 已对接, 已完成, 已过期
Demand cards: category, status, title, description, budget range, deadline, applicant count
Pagination (10 per page)
Calls getMyDemands({ page, pageSize })
MyAcceptsPage (/my/accepts)
"浏览更多需求" button → /demands
Status tabs: 全部, 报名中, 进行中, 已对接, 已完成, 已过期
Accept cards: category, status, "服务方" role tag, title, description, budget, deadline, publisher name
Pagination (10 per page)
Calls getMyAccepts({ page, pageSize })
EarningsPage (/my/earnings)
Stats grid: 累计收入, 可提现余额, 收入笔数, 提现笔数
Withdrawal section: balance display, amount input, withdraw button (0.5% fee noted)
Tabs: 收入明细 (income records), 提现记录 (withdrawal records)
Income records show: title (order ID), time, amount (positive, green), "已到账" status
Withdrawal records show: amount (negative, red), status (已到账/处理中/已拒绝)
Calls getIncomeRecords(), getWithdrawRecords(), withdraw(amount)
PaymentCenter (/payment)
Create payment order form: amount (default 99.9), subject/title
Two buttons: 微信支付, 支付宝支付
Response data display (JSON)
Calls createWechatPayment(), createAlipayPayment()
MessageCenterPage (/my/messages)
"全部标记为已读" button (when unread > 0)
Tabs: 全部消息 (with unread badge), 系统通知, 站内信 (with chat unread badge)
Message cards: icon (📢 system, 💬 chat, 📧 other), title, time, preview text, unread indicator
Click marks as read; "查看" button opens modal with full content
Pagination (10 per page)
Calls getMessages(), markMessageAsRead(), markAllMessagesAsRead()
8. USER CONTROLLER DETAILS (userController.js)
Endpoint	Logic
getUserInfo	Returns user profile: id, phone, email, nickname, role (mapped to lowercase), avatar, creditScore, isVerified, company, intro, tags, realName, createdAt
updateUserInfo	Updates: nickname, email, company, intro, tags, avatar
changePassword	Validates old password, requires new password ≥ 6 chars, hashes with bcrypt
getProviderDetail	Returns provider profile + completed order count + evaluations (with reviewer nicknames) + recent 5 applications (with demand titles)
getIncomeRecords	Returns all SUCCESS RELEASE payments for user
getWithdrawals	Returns all WITHDRAW payments for user
withdraw	Creates a WITHDRAW payment record with status PENDING. Amount multiplied by 100 (yuan→fen). OrderId format: WD_{timestamp}
9. COMPLETE API ENDPOINT COUNT
Total: 38 endpoints across 8 route files:

Auth: 4
Demand: 8
User: 7
Message: 4
Favorite: 3
Payment: 8 (including fallback GET routes returning 405)
Admin: 9
Provider: 2