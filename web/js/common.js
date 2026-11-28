/* DormCare · 宿舍智能报修与反馈系统 — shared client chrome
 *
 * Loaded by ALL FOUR pages (menu + student + technician + administrator)
 * before the page's own module.
 * Exposes exactly one global, `DC`, holding:
 *
 *   DC.t / DC.fill / DC.lang / DC.setLang / DC.I18N   — i18n
 *   DC.esc / DC.md                                    — safe renderers
 *   DC.api / DC.post / DC.busy / DC.setMsg            — transport + UI state
 *   DC.dayLabel / DC.slotAt / DC.slotTimeText         — date & slot helpers
 *   DC.cfg / DC.loadConfig / DC.loadWorkers / DC.loadTickets
 *   DC.health / DC.ready                              — key + connection state
 *   DC.me / DC.loadMe / DC.requireRole / DC.logout    — who is signed in
 *   DC.on / DC.afterLang                              — page hooks
 *
 * The sign-in page loads it too; each of them then loads exactly one module of
 * its own on top.
 *
 * The OpenRouter key lives in the server process memory only; nothing here
 * ever sees it. Bilingual by construction: the whole chrome switches between
 * 中文 and English, and the chosen language is passed to the server so the AI
 * agents answer in the same language.
 */
window.DC = (function () {
  "use strict";

  /* ====================================================================== */
  /*  i18n                                                                  */
  /* ====================================================================== */

  var I18N = {
    zh: {
      welcomeTitle: "欢迎回来",
      welcomeHint: "使用你的账号，进入专属服务工作台。",
      authEyebrow: "让宿舍生活更安心",
      authHeadline: "宿舍的小问题，\n在这里解决。",
      authDescription: "从描述故障到维修完成，DormCare 帮你连接每一步。",
      flowOne: "描述问题",
      flowOneSub: "文字、照片或语音，告诉我们哪里需要帮助。",
      flowTwo: "确认报修",
      flowTwoSub: "核对工单，选择方便上门的时间。",
      flowThree: "跟进与反馈",
      flowThreeSub: "查看维修进度，完成后留下评价。",
      authRoles: "学生 · 维修师傅 · 管理员",
      authRoleHint: "系统根据账号自动进入对应工作台；师傅和管理员账号由管理员发放。",
      registerHeading: "创建学生账号",
      registerIntro: "登记宿舍与联系方式，方便师傅准确上门。",
      workspaceLabel: "我的工作台",
      workspaceStudent: "让每一次报修，都有回应。",
      workspaceStudentSub: "提交宿舍问题、跟进维修进度，或更新你的个人信息。",
      workspaceWorker: "安排好今天，做好每一单。",
      workspaceWorkerSub: "生成上门路线，查看待办工单，并记录维修结果。",
      workspaceAdmin: "校园维修，一目了然。",
      workspaceAdminSub: "掌握整体运行情况，协调工单与班组，维护服务账号。",
      servicesHeading: "服务与功能",
      reportIntro: "先描述遇到的问题，AI 会协助整理；你确认后才会提交工单。也可以直接手动填写。",
      recordsIntro: "在这里查看上门安排、处理进度和改约消息，维修完成后可提交评价。",
      planIntro: "选择日期并生成排班，查看上门路线，处理未排入的工单。",
      jobsIntro: "查看分配给你的任务，接单后跟进处理，完工时上传维修照片。",
      overviewIntro: "查看工单与人员统计，了解各书院的维修需求和处理情况。",
      ticketsIntro: "查找和维护工单，协调负责人，并跟进处理状态。",
      usersIntro: "维护学生账号，发放师傅账号，处理宿舍更正与密码重置。",
      rosterIntro: "查看维修师傅的工种、服务范围和联系分机。",
      modelIntro: "配置 AI 服务提供商与模型，支持智能受理和维修建议。",
      accountIntro: "维护你的账号信息与登录密码。",
      serviceFooter: "DormCare · 宿舍智能报修与反馈系统",
      navLabel: "功能导航",
      htmlLang: "zh-CN",
      title: "DormCare · 宿舍智能报修与反馈系统",
      studentTitle: "学生端 · 报修申请",
      studentSub: "DormCare 宿舍智能报修系统",
      workerTitle: "师傅端 · 排班与派活",
      workerSub: "DormCare 维修调度工作台",
      brandSub: "宿舍智能报修与反馈系统",
      statusChecking: "连接中…",
      statusReady: "在线 · {t} 张工单 / {w} 位师傅",
      statusNeedKey: "AI 未启用（可手动填写）",
      statusDown: "无法连接服务端",
      roleStudent: "学生",
      roleWorker: "师傅",
      logout: "退出登录",
      backMenu: "主菜单",
      workerIdentityBar: "工号 {id}",
      /* ---- 主菜单 / the main menu ---- */
      menuTitle: "DormCare 主菜单",
      menuSub: "宿舍服务工作台",
      menuHello: "你好，{name}",
      menuRoleHint: "当前身份：{role}。",
      menuStudentReport: "我要报修",
      menuStudentReportSub: "描述故障并选择空闲时间",
      menuStudentRecords: "我的报修记录",
      menuStudentRecordsSub: "查看进度和评价",
      menuStudentAccount: "账号设置",
      menuStudentAccountSub: "改手机号、宿舍和密码",
      menuWorkerPlan: "排班与派活",
      menuWorkerPlanSub: "查看当天路线",
      menuWorkerPool: "我的工单",
      menuWorkerPoolSub: "接单和完工",
      menuWorkerAccount: "账号设置",
      menuWorkerAccountSub: "改密码",
      menuAdminPeople: "人员管理",
      menuAdminPeopleSub: "管理学生、师傅与管理员",
      menuAdminSettings: "系统设置",
      menuAdminSettingsSub: "AI 模型配置与账号安全",
      adDistribution: "工单分布",
      adPendingTickets: "待处理工单",
      adTicketTotal: "共 {n} 单",
      adReportedAt: "报修时间",
      adAppointment: "预约时间",
      adAppointmentPassed: "预约时间已过",
      adNoAppointment: "尚未确定",
      adScheduledDate: "维修日期",
      adSearchPeople: "搜索姓名或账号",
      adPeopleWorker: "维修师傅",
      adNoPeople: "没有匹配的人员",
      adPeopleGroup: "{role}（{n}）",
      adAISettings: "AI 模型配置",
      adAccountSecurity: "账号安全",
      adStatus_pending: "待受理",
      adStatus_accepted: "已接单",
      adStatus_done: "已完工",
      adStatus_confirmed: "已验收",
      adCertifiedValue: "是",
      adUncertifiedValue: "否",
      adPeopleTitle: "人员管理 · DormCare",
      adSettingsTitle: "系统设置 · DormCare",
      adPeopleIntro: "集中管理管理员、学生与维修师傅，查找账号和维修资料。",
      adSettingsIntro: "配置 AI 模型、Dify 工作流并管理当前账号的密码安全。",
      menuAdminDailyHeading: "日常管理",
      menuAdminSettingsHeading: "系统与账号设置",
      menuAdminOverview: "运行总览",
      menuAdminOverviewSub: "查看维修运行情况",
      menuAdminTickets: "全部工单",
      menuAdminTicketsSub: "处理与跟踪维修任务",
      menuAdminUsers: "账号管理",
      menuAdminUsersSub: "管理账号和密码",
      menuAdminRoster: "维修班组",
      menuAdminRosterSub: "查看师傅和工种",
      menuAdminModel: "模型密钥",
      menuAdminModelSub: "填写、修改和重置",
      menuAdminAccount: "账号设置",
      menuAdminAccountSub: "改密码",
      menuStudentOnly: "仅学生可更正宿舍",
      /* ---- 每个详情页的标题 / one title per detail page ---- */
      studentReportTitle: "我要报修 · DormCare",
      studentRecordsTitle: "我的报修记录 · DormCare",
      workerPlanTitle: "排班与派活 · DormCare",
      workerJobsTitle: "我的工单 · DormCare",
      adminOverviewTitle: "运行总览 · DormCare",
      adTicketPageTitle: "全部工单 · DormCare",
      adUsersPageTitle: "账号管理 · DormCare",
      adRosterPageTitle: "维修班组 · DormCare",
      adRosterHint: "新师傅账号请到「账号管理」。",
      accPwTitleOnly: "修改密码 · DormCare",
      accNoRoom: "此账号没有宿舍，只能改密码。",
      /* sign in / register */
      loginTitle: "DormCare 登录",
      loginSub: "宿舍智能报修与反馈系统",
      tabLogin: "登录",
      tabRegister: "学生注册",
      loginPaneHint: "",
      lblAccount: "账号",
      phAccount: "学号 / 工号 / admin",
      phStudentAccount: "学号",
      lblPassword: "密码",
      phPassword: "请输入密码",
      btnLogin: "登录",
      regHint: "",
      lblRegName: "姓名",
      phRegName: "如 王小明",
      lblStudentPhone: "手机号",
      phStudentPhone: "11 位手机号",
      studentPhoneHelp: "",
      lblRegCollege: "书院",
      regCollegeNone: "请选择书院",
      lblRegDorm: "宿舍号",
      regDormNote: "以后报修默认用这个宿舍。",
      regPassword2: "确认密码",
      btnRegister: "注册并登录",
      demoTitle: "演示账号",
      demoHint: "",
      demoRole: "角色",
      demoAccount: "账号",
      demoPassword: "密码",
      demoRoom: "报修地点",
      demoStudentRole: "学生",
      demoWorkerRole: "师傅",
      authWelcome: "登录成功，正在进入{role}界面…",
      authCreated: "注册成功，已自动登录。",
      auth_bad_credentials: "账号或密码不正确。",
      auth_username_taken: "该账号已被注册。",
      auth_missing_username: "请输入账号。",
      auth_bad_username: "账号只能包含字母、数字、点、下划线和短横线。",
      auth_missing_password: "请输入密码。",
      auth_weak_password: "密码至少 6 位。",
      auth_missing_name: "请输入姓名。",
      auth_missing_phone: "请输入注册手机号。",
      auth_bad_phone: "请输入有效的中国大陆 11 位手机号。",
      auth_need_password: "两次输入的密码不一致。",
      auth_too_many: "登录尝试过于频繁，请稍后再试。",
      err_forbidden: "你没有权限访问该内容。",
      err_delete_not_allowed: "工单已进入维修流程，无法删除，请联系物业前台。",
      err_bad_rating: "评分需在 0-5 之间。",
      err_bad_origin: "请求来源不被信任，已拒绝。",
      /* ticket status + appointment */
      tkWorker: "负责师傅",
      tkAppointment: "预计上门",
      tkNoWorker: "等待派单",
      tkNoAppointment: "当日班次已满，待重新安排",
      studentEtaNote: "{w} 将于 {d} {a} 上门。",
      studentOffRouteNote: "{w} 已接单。今天排不下，会顺路处理。",
      reschedOffer: "师傅建议改到 {d}，是否同意？",
      reschedNote: "师傅留言",
      btnReschedAccept: "接受新时间",
      btnReschedDecline: "暂不接受",
      reschedAccepted: "已改约，系统会重新安排这一单。",
      reschedDeclined: "已回复师傅：暂不改约，原时间不变。",
      tkFeedback: "学生反馈",
      /* feedback loop */
      fbTitle: "维修反馈",
      fbHint: "评分决定是否结案。",
      fbRating: "你的评分",
      fbPlaceholder: "补充说明（选填）",
      fbSubmit: "提交反馈",
      fbThanks: "感谢反馈，工单已结案。",
      fbReopened: "已记录，低分将把工单重新放回待办队列。",
      fbCurrent: "已提交反馈",
      fbStar: "{n} 星",
      btnAccept: "接单",
      btnComplete: "完成维修",
      btnConfirm: "确认完成",
      tkConfirmed: "已确认完成，感谢验收。",
      tkReopened: "已重新打开，师傅会再次处理。",
      btnReopen: "还没修好",
      minutes: "分钟",
      tagRag: "AI 辅助",
      tagAiFilled: "AI 已填充",
      /* intake */
      intakeTitle: "AI 智能受理",
      intakeHint: "确认草稿后才会创建工单。",
      intakeProgress: "受理进度",
      stepDescribe: "描述问题",
      stepAssist: "AI 追问 / 建议",
      stepDraft: "工单草稿",
      stepConfirm: "确认提交",
      intakeClearBtn: "清空",
      aiDetected: "识别结果",
      aiClass: "报修类别",
      aiPriority: "紧急度",
      aiReason: "判定依据",
      aiConfidence: "置信度",
      aiSource: "判定来源",
      sourceModel: "模型判定",
      sourceRules: "关键词规则",
      confHigh: "高",
      confMedium: "中",
      confLow: "低",
      certNeeded: "需持证技师",
      partsNeeded: "需备件",
      outOfScope: "超出范围",
      aiAskTitle: "还需要你补充几点",
      aiAskFill: "把这些填进故障描述，逐条回答",
      aiTipsTitle: "师傅上门前，你可以先试试",
      /* form */
      formTitle: "草稿编辑与手工报修",
      manualFallbackHint: "可修改草稿，或直接填写提交。",
      manualOpen: "改为手动填写",
      lblTitle: "工单标题",
      phTitle: "简要概括故障",
      lblType: "损坏类型",
      lblCollege: "书院",
      lblBlock: "楼栋 / 座",
      lblDorm: "宿舍号",
      phDorm: "如 A-301 / 3 栋 301",
      lblAddress: "报修地点",
      lblPublicArea: "公共区域报修",
      addrLockedNote: "来自账号登记的宿舍。",
      addrUnknown: "账号尚未登记宿舍",
      lblPublicWhere: "公共区域位置",
      phPublicWhere: "如「3 楼走廊东侧」「洗衣房」",
      addrPublicNote: "公共区域不受宿舍限制。",
      tagPublic: "公共区域",
      needPublicWhere: "请说明公共区域的具体位置。",
      blkAuto: "此书院没有楼栋列表，宿舍号请写全，如「3 栋 301」。",
      lblPriority: "紧急度",
      lblDate: "期望维修日期",
      lblSlots: "空闲时间（可多选）",
      lblSlotsNote: "只排在所选时段内",
      slotClear: "清空",
      slotMorning: "上午",
      slotAfternoon: "下午",
      slotAll: "全天",
      slotNone: "尚未选择空闲时间",
      slotPicked: "已选 {n} 个时段：{list}",
      lblName: "姓名（选填）",
      phName: "如 王同学",
      lblContact: "联系方式（选填）",
      phContact: "手机号 / 微信 / 邮箱",
      contactMissingPhone: "请填写联系方式。",
      lblDesc: "故障描述（选填）",
      phDesc: "补充说明，例如「下午三点后我在宿舍」",
      speechStart: "语音转文字",
      speechHint: "",
      speechListening: "正在听…",
      speechUnsupported: "当前浏览器不能语音输入。",
      speechFailed: "语音识别失败，请直接输入。",
      speechNetwork: "浏览器的语音识别服务连不上（需要联网）。请改用文字输入，或让管理员在系统设置里配置 DeepSeek 语音识别。",
      photoChoose: "拍照 / 相册",
      photoFallback: "仍可用文字提交。",
      reportPhotos: "故障照片",
      completionPhotos: "完工照片",
      completedAt: "完成时间",
      photoRules: "JPG/PNG，每张不超过 5MB，最多 5 张。",
      photoInvalid: "仅支持每张不超过 5MB 的 JPG/PNG。",
      photoTooMany: "最多上传 5 张图片。",
      agentPhotoRules: "JPG/PNG，每张不超过 5MB，每轮最多 {n} 张。",
      agentPhotoTooMany: "当前 AI 受理每轮最多接收 {n} 张图片。",
      agentImagesDelivered: "本轮已发送 {n} 张图片至 Dify。",
      photoRemove: "移除照片",
      agentPlaceholder: "继续描述故障或回答助手追问…",
      agentSend: "发送给 AI",
      agentConfirm: "确认草稿并创建",
      agentYou: "你",
      agentAssistant: "受理助手",
      agentImagesOnly: "已附加 {n} 张图片",
      agentDraftSummary: "AI 工单草稿",
      missingTitle: "还需补充",
      selfHelpTitle: "可安全尝试的处理方法",
      agentResolved: "已解决，无需报修",
      agentNeedRepair: "仍需师傅，生成工单",
      agentFallback: "AI 暂时不可用。你可以重试，或点击“改为手动填写”继续报修。",
      routeSelfHelp: "A 提供维修建议",
      routeRepair: "B 生成工单",
      emergencyRepair: "立即报修",
      kbEmpty: "知识库当前为空",
      kbHit: "依据知识库",
      kbNone: "知识库没有对应的自行维修步骤",
      confidenceLabel: "置信度",
      draftRestored: "已恢复上次受理草稿。",
      submitBtn: "手动提交报修",
      needType: "请选择损坏类型。",
      needSlots: "请至少选择一个空闲时段。",
      needDorm: "请填写宿舍号。",
      submitOk: "提交成功，单号 {id}。已进入师傅的排班池。",
      submitOkRedirect: "提交成功，单号 {id}。正在打开「我的报修记录」…",
      submitFail: "提交失败，请重试。",
      myTicketsTitle: "我的报修记录",
      myTicketsHint: "",
      refresh: "刷新",
      expandAll: "展开全部",
      collapseAll: "收起全部",
      /* ---- 账号设置 / account settings ---- */
      accTitle: "账号设置",
      accHint: "",
      accRoomTitle: "我的宿舍",
      accPhoneTitle: "我的手机号",
      accPhoneHint: "",
      accSavePhone: "保存手机号",
      accPhoneOk: "手机号已更新。",
      accRoomHint: "只影响之后的新工单。",
      accCurrentRoom: "当前登记",
      accPwTitle: "修改密码",
      accPwHint: "其他设备会退出登录。",
      accCurrentPw: "当前密码",
      accNewPw: "新密码",
      accNewPw2: "确认新密码",
      accSaveRoom: "保存宿舍信息",
      accSavePw: "修改密码",
      accRoomOk: "宿舍已更新，之后的工单用新地址。",
      accPwOk: "密码已修改，其他设备已退出。",
      accPwMismatch: "两次输入的新密码不一致。",
      auth_bad_current: "当前密码不正确。",
      auth_same_password: "新密码与当前密码相同。",
      /* worker */
      dispatchTitle: "AI 智能派活",
      dispatchHint: "",
      lblWorker: "维修师傅",
      lblWorkDate: "排班日期",
      lblFilterCollege: "路线筛选",
      allColleges: "全部书院",
      optimizeBtn: "⚡ 生成 AI 排班",
      dispatchBtn: "AI 逐单派活说明",
      rationaleBtn: "排班依据",
      timelineTitle: "当日路线时间轴",
      poolTitleMine: "我的工单",
      poolHintMine: "",
      needOptimizeFirst: "请先生成排班。",
      /* stats */
      stJobs: "当日工单",
      stWork: "维修工时",
      stTravel: "路程耗时",
      stIdle: "空余时间",
      stUnsched: "未能排入",
      stFirst: "首单开始",
      stLast: "末单结束",
      unitMin: "分钟",
      unitJob: "单",
      unitNone: "—",
      /* timeline */
      travelFromWorkshop: "从维修间出发 {m} 分钟",
      travelSame: "同书院搬迁 {m} 分钟",
      travelCross: "跨书院搬迁 {m} 分钟",
      travelBack: "返回维修间约 {m} 分钟",
      stops: "{n} 站",
      schedRange: "{a} — {b}",
      unschedTitle: "以下工单未能排入当天路线",
      unschedHint: "当天排不下。可顺路去修，或建议学生改约。",
      unschedWhy: "排不进去的原因",
      unschedPickDate: "建议改到哪天",
      btnTakeEnRoute: "顺路去修",
      btnSuggestReschedule: "建议改约",
      unschedTaken: "已接单 · 顺路处理",
      unschedSuggested: "已发出改约建议",
      offrouteTaken: "已接下这一单，会顺路过去处理；学生端已同步提示。",
      offrouteSuggested: "改约建议已发出，等待学生确认。",
      reasonNoTime: "当天已排满。",
      reasonWindow: "不在学生的空闲时间内。",
      reasonShort: "空闲时间短于维修所需时长。",
      reasonNone: "学生没有填写空闲时间。",
      tkFeedback: "学生反馈",
      aiMode: "AI",
      aiFallback: "规则",
      aiCardTitle: "AI 作业指引",
      /* ticket list */
      tkCollege: "书院",
      tkBlock: "楼栋",
      tkDorm: "宿舍",
      tkDate: "日期",
      tkWindow: "空闲",
      tkContact: "联系",
      tkDuration: "固定工时",
      tkPriority: "紧急度",
      tkDesc: "故障描述",
      tkStatus: "状态",
      tkFiled: "提交",
      emptyTickets: "暂无报修记录。",
      emptyPool: "暂无待排工单。",
      detail: "详情",
      /* setup */
      setupTitle: "启用模型密钥",
      setupBody: "仅管理员可配置。可选 OpenRouter、OpenAI、DeepSeek、月之暗面、智谱、硅基流动、通义千问，或填写自定义的 OpenAI 兼容接口。密钥只留在服务器内存中。",
      setupPlaceholder: "粘贴模型密钥…",
      setupProvider: "模型服务",
      setupModelPh: "模型名，可留空",
      modelExample: "例如 {example}",
      setupBasePh: "自定义接口根地址，例如 https://example.com/v1",
      providerOpenrouter: "OpenRouter",
      providerMoonshot: "月之暗面",
      providerZhipu: "智谱",
      providerSilicon: "硅基流动",
      providerDashscope: "通义千问",
      providerCustom: "自定义兼容接口",
      setupSubmit: "启用",
      setupWorking: "正在服务器上校验…",
      setup_ok: "密钥已启用并通过校验，AI 功能已就绪。",
      setup_unverified: "密钥已保存在服务端，但刚才无法连接模型校验。你调用 AI 时仍会使用它。",
      setup_rejected: "密钥被服务商拒绝（401/403），未写入。请检查后重试。",
      setup_not_a_key: "这看起来不是有效的密钥。",
      setup_bad_provider: "不支持这个模型服务。",
      setup_bad_base: "自定义接口必须是不带账号密码的 https 地址。",
      setup_bad_model: "模型名无效。自定义接口需要填写模型名。",
      setup_missing_key: "请输入密钥。",
      setup_already_enrolled: "服务端已登记过密钥。",
      setup_disabled_env: "服务端已通过环境变量配置密钥，页面登记已停用。",
      setup_reset: "已清除内存中的密钥。",
      setup_updated: "已更新并通过校验。",
      setupNetErr: "网络错误，未能提交。",
      modelPageTitle: "模型密钥 · DormCare",
      modelCardTitle: "模型密钥",
      modelName: "模型名",
      modelBase: "接口地址",
      modelKeyLabel: "API 密钥",
      modelSave: "保存",
      modelReplace: "保存修改",
      modelReset: "重置密钥",
      modelResetAsk: "清除当前保存在内存中的密钥？",
      modelKeyKeep: "留空则不更换密钥",
      modelStatusNone: "还没有密钥。填写后，AI 报修和排班才会连上模型。重启服务后需要重新填写。",
      modelStatusOn: "当前使用 {provider} · {model}。密钥只在这次运行的内存里，重启后会消失。",
      modelStatusEnv: "密钥来自服务器环境变量，页面不能修改或重置。当前模型 {model}。",
      adDifyTitle: "Dify 工作流配置",
      adDifyIntro: "填写 Dify 应用的 API 密钥与 API 服务根地址。保存后学生报修对话会直接使用这里的配置，页面不会显示完整密钥。",
      difyBaseLabel: "Dify API Base URL",
      difyBasePh: "https://api.dify.ai/v1",
      difyKeyLabel: "Dify API Key",
      difyKeyPh: "粘贴 Dify 应用密钥…",
      difyKeyKeep: "留空则不更换密钥",
      difySave: "保存 Dify 配置",
      difyReset: "清除页面配置",
      difyResetAsk: "清除本页填写的 Dify 配置？若环境变量中仍有值，将回退到环境变量。",
      difyStatusNone: "尚未配置 Dify；学生 AI 对话继续使用原有模型与规则。",
      difyStatusOn: "Dify 已配置（{source}），API 地址 {base}。",
      difyStatusEnv: "当前值来自服务器环境变量；在本页保存即可覆盖，无需修改 .env 文件。",
      difySourceSaved: "管理员页面",
      difySourceEnv: "环境变量",
      dify_setup_ok: "Dify 配置已保存，学生报修对话将使用该工作流。",
      dify_reset: "已清除本页填写的 Dify 配置。",
      dify_missing_key: "请输入 Dify API 密钥。",
      dify_bad_key: "这看起来不是有效的 Dify 密钥。",
      dify_bad_base: "API 地址须为不带账号密码的 https 地址；本机测试可用 http。",
      difyNetErr: "网络错误，Dify 配置未能提交。",
      asrSetupTitle: "DeepSeek 语音识别",
      asrSetupBody: "填写 DeepSeek API Key 后，学生报修页的语音输入会在服务端转写为文字；每次录音最长 60 秒。密钥不会回传页面。",
      asrKeyLabel: "DeepSeek API Key",
      asrKeyPh: "粘贴 DeepSeek API Key…",
      asrKeyKeep: "留空则不更换密钥",
      asrSave: "保存 ASR 配置",
      asrReset: "清除 ASR 配置",
      asrResetAsk: "清除本页保存的 DeepSeek API Key？",
      asrStatusNone: "尚未配置 DeepSeek 语音识别；学生端使用浏览器自带语音输入（若可用）。",
      asrStatusOn: "DeepSeek 语音识别已配置（{source}）；每次录音最长 60 秒。",
      asrStatusEnv: "当前值来自服务器环境变量；在本页保存即可覆盖。",
      asrSourceSaved: "管理员页面",
      asrSourceEnv: "环境变量",
      asr_setup_ok: "DeepSeek 语音识别已启用。",
      asr_reset: "已清除本页保存的 ASR 配置。",
      asr_missing_key: "请输入 DeepSeek API Key。",
      asr_bad_key: "这看起来不是有效的 DeepSeek 密钥。",
      asrNetErr: "网络错误，ASR 配置未能提交。",
      asrButton: "语音输入",
      asrStop: "结束录音",
      asrOpening: "正在打开麦克风…",
      asrRecording: "正在录音，最多 60 秒；再次点击结束。",
      asrBusy: "正在转写…",
      asrDenied: "无法使用麦克风，请检查浏览器权限。",
      asrUnsupported: "当前浏览器无法录音，请直接输入。",
      asrNoAudio: "没有录到声音，请重试或直接输入。",
      asrTooLong: "录音超过 60 秒，请重试或直接输入。",
      asrFailed: "语音转写失败，请直接输入。",
      asr_not_configured: "服务端尚未配置语音识别，请直接输入。",
      asr_bad_audio: "录音格式无效，请重试。",
      asr_too_large: "录音文件过大，请重试。",
      asr_too_long: "录音超过 60 秒，请重试。",
      asr_unauthorized: "DeepSeek 拒绝了密钥，请联系管理员。",
      asr_rate_limited: "转写请求过于频繁，请稍后再试。",
      asr_service_busy: "DeepSeek 服务繁忙，请稍后再试。",
      asr_failed: "语音转写失败，请直接输入。",
      /* errors */
      err_network: "网络连接失败，请检查网络后重试。",
      err_generic: "出了点问题，请稍后再试。",
      err_empty_text: "请输入故障描述。",
      err_bad_college: "书院无效，请重新选择。",
      err_bad_dorm: "请填写宿舍号。",
      err_account_no_address: "你的账号还没登记宿舍，请联系管理员补全。",
      err_auth_missing_college: "请选择所属书院。",
      err_auth_need_block: "请选择所在楼栋。",
      err_auth_missing_dorm: "请填写宿舍号。",
      err_bad_date: "日期无效。",
      err_bad_slots: "请至少选择一个有效的空闲时段。",
      err_bad_status: "状态无效。",
      err_not_found: "找不到对应记录。",
      err_bad_json: "请求格式有误。",
      err_bad_size: "请求内容过大。",
      err_too_many: "请求过于频繁，请稍等片刻。",
      err_busy: "模型当前繁忙，请稍后再试。",
      err_upstream: "模型暂时无法连接，请稍后再试。",
      err_key_inactive: "模型密钥当前未生效，请检查密钥。",
      err_server: "服务端出现异常，请稍后再试。",
      err_need_key: "AI 功能需要模型密钥，请先启用密钥。",
      /* ---- 管理员端 / administrator ---- */
      roleAdmin: "管理员",
      adminTitle: "管理员端 · 运行总览",
      adminSub: "DormCare 运维管理台",
      adminIdentityBar: "欢迎回来",
      adTotalTickets: "全部工单",
      adStudents: "学生账号",
      adWorkersCount: "师傅账号",
      adAdmins: "管理员",
      adRoster: "班组人数",
      adToday: "今日工单",
      adTodayOpen: "今日待办",
      adAvgRating: "平均评分",
      adByStatus: "按状态",
      adByPriority: "按紧急度",
      adByCollege: "按书院",
      adNoData: "暂无数据",
      adTicketSection: "全部工单",
      adTicketHint: "",
      adStatusFilter: "状态筛选",
      adFilterAll: "全部状态",
      adPriorityFilter: "按优先级筛选",
      adCollegeFilter: "按书院筛选",
      adReload: "刷新",
      adNoTickets: "暂无工单。",
      adOwner: "报修人",
      adAccount: "账号",
      adContact: "联系",
      adAssign: "负责师傅",
      adRating: "评分",
      adNewTicket: "新建工单",
      adCreateTicket: "新建工单",
      adEditTicket: "编辑工单",
      adEdit: "编辑",
      adStatus: "状态",
      adAssignAction: "指派",
      adChooseStudent: "请选择学生账号",
      adSlotsInput: "空闲时段（如 0-3,12-16）",
      adOverrideEvidence: "无完工图应急修正",
      adOverrideReason: "应急修正原因",
      adOwnerLocked: "不能更换报修人。",
      adTicketCreated: "工单已创建。",
      adTicketUpdated: "工单已更新。",
      adDelete: "删除",
      adDeleteConfirm: "确认删除这张工单？此操作不可撤销。",
      adDeleted: "工单已删除。",
      adUsersSection: "账号管理",
      adUsersHint: "",
      adUserCount: "{n} 个账号",
      adNewStudent: "新建学生",
      adNewWorker: "发放师傅账号",
      adCreateStudent: "新建学生账号",
      adCreateWorker: "发放师傅账号",
      adSave: "保存",
      adCancel: "取消",
      adSaved: "已保存。",
      adResetPw: "重置密码",
      adNewPw: "新密码（至少 6 位）",
      adPwReset: "密码已重置，该账号的其他登录已退出。",
      adWorkerId: "工号",
      adTradeZh: "工种（中文）",
      adTradeEn: "工种（英文）",
      adCertified: "持证技师",
      adPhone: "内部分机（选填）",
      adSpecialties: "可承接的报修类别",
      adCreate: "创建",
      adCreatedUser: "账号已创建。",
      adCreatedWorker: "师傅账号已发放，可用该工号登录师傅端。",
      adRoom: "报修地点",
      adNoRoom: "未登记宿舍",
      adWorkersSection: "维修班组",
      adTrade: "工种",
      adTicketCount: "{n} 单",
      err_nothing_to_update: "没有需要修改的内容。",
      err_need_specialty: "请至少选择一个可承接的报修类别。",
      err_worker_taken: "该工号的师傅档案已存在。",
      err_bad_owner: "请选择有效的学生账号。",
      err_bad_worker: "请选择有效的维修师傅。",
      err_bad_status: "工单状态无效。",
      err_bad_fields: "工单字段不完整或格式无效。",
      err_edit_conflict: "工单已被他人更新，请刷新后重试。",
      err_evidence_required: "设为已完工需要完工图片；应急修正请勾选并填写原因。",
      err_override_reason_required: "应急修正必须填写原因。",
      err_idempotency_conflict: "该请求编号已用于不同内容，请刷新后重试。"
    },

    en: {
      welcomeTitle: "Welcome back",
      welcomeHint: "Sign in to your personal service workspace.",
      authEyebrow: "A little care. A better campus.",
      authHeadline: "A better room.\nA simpler repair.",
      authDescription: "From the first report to the final fix, DormCare keeps everything connected.",
      flowOne: "Describe the issue",
      flowOneSub: "Use text, photos or voice to tell us what needs attention.",
      flowTwo: "Confirm your request",
      flowTwoSub: "Review your request and choose when you are available.",
      flowThree: "Track and review",
      flowThreeSub: "Follow the repair progress and share your feedback.",
      authRoles: "Students · Technicians · Administrators",
      authRoleHint: "Your account determines your workspace. Technician and administrator accounts are issued by an administrator.",
      registerHeading: "Create a student account",
      registerIntro: "Add your room and contact details so your technician can find you.",
      workspaceLabel: "MY WORKSPACE",
      workspaceStudent: "Your room, taken care of.",
      workspaceStudentSub: "Report an issue, follow your repairs or update your personal details.",
      workspaceWorker: "A clear plan for the day ahead.",
      workspaceWorkerSub: "Plan your route, review assigned jobs and record completed repairs.",
      workspaceAdmin: "Campus maintenance at a glance.",
      workspaceAdminSub: "Monitor operations, coordinate repairs and manage service accounts.",
      servicesHeading: "Services and tools",
      reportIntro: "Describe the issue and let AI help organize it. A ticket is submitted only after you confirm. You can also fill it in manually.",
      recordsIntro: "Check visits, repair progress and rescheduling requests. Leave a review after completion.",
      planIntro: "Choose a date, generate your schedule and review the route and unscheduled jobs.",
      jobsIntro: "Review your assigned jobs, accept work and upload repair photos when finished.",
      overviewIntro: "Review ticket and team statistics across colleges.",
      ticketsIntro: "Find and manage tickets, assign technicians and follow progress.",
      usersIntro: "Manage student accounts, issue technician accounts and update rooms or reset passwords.",
      rosterIntro: "Review technician specialties, supported repairs and extensions.",
      modelIntro: "Configure the AI provider and model for intake and repair guidance.",
      accountIntro: "Keep your account details and password up to date.",
      serviceFooter: "DormCare · Smart dorm repair & feedback",
      navLabel: "Workspace navigation",
      htmlLang: "en",
      title: "DormCare · Smart Dorm Repair & Feedback System",
      studentTitle: "Student · File a repair",
      studentSub: "DormCare smart dorm repair system",
      workerTitle: "Technician · Schedule & dispatch",
      workerSub: "DormCare maintenance dispatch console",
      brandSub: "Smart dorm repair & feedback system",
      statusChecking: "Connecting…",
      statusReady: "Online · {t} tickets / {w} technicians",
      statusNeedKey: "AI off (manual entry still works)",
      statusDown: "Cannot reach the server",
      roleStudent: "Student",
      roleWorker: "Technician",
      logout: "Sign out",
      backMenu: "Main menu",
      workerIdentityBar: "Staff {id}",
      /* ---- the main menu ---- */
      menuTitle: "DormCare main menu",
      menuSub: "Choose a function",
      menuHello: "Hello, {name}",
      menuRoleHint: "Signed in as {role}.",
      menuStudentReport: "Report a fault",
      menuStudentReportSub: "Describe the fault and pick a time",
      menuStudentRecords: "My repair records",
      menuStudentRecordsSub: "Progress and feedback",
      menuStudentAccount: "Account settings",
      menuStudentAccountSub: "Mobile, room and password",
      menuWorkerPlan: "Schedule & dispatch",
      menuWorkerPlanSub: "Today's route",
      menuWorkerPool: "My jobs",
      menuWorkerPoolSub: "Accept and complete jobs",
      menuWorkerAccount: "Account settings",
      menuWorkerAccountSub: "Change password",
      menuAdminPeople: "People",
      menuAdminPeopleSub: "Manage students, technicians and administrators",
      menuAdminSettings: "System settings",
      menuAdminSettingsSub: "AI model configuration and account security",
      adDistribution: "Ticket distribution",
      adPendingTickets: "Pending tickets",
      adTicketTotal: "{n} tickets in total",
      adReportedAt: "Reported at",
      adAppointment: "Appointment",
      adAppointmentPassed: "Appointment has passed",
      adNoAppointment: "Not yet scheduled",
      adScheduledDate: "Repair date",
      adSearchPeople: "Search by name or account",
      adPeopleWorker: "Technicians",
      adNoPeople: "No matching people",
      adPeopleGroup: "{role} ({n})",
      adAISettings: "AI model configuration",
      adAccountSecurity: "Account security",
      adStatus_pending: "Pending",
      adStatus_accepted: "Accepted",
      adStatus_done: "Completed",
      adStatus_confirmed: "Confirmed",
      adCertifiedValue: "Yes",
      adUncertifiedValue: "No",
      adPeopleTitle: "People · DormCare",
      adSettingsTitle: "System settings · DormCare",
      adPeopleIntro: "Manage administrators, students and technicians, including account and repair details.",
      adSettingsIntro: "Configure the AI model, the Dify workflow and your account password.",
      menuAdminDailyHeading: "Daily Management",
      menuAdminSettingsHeading: "System & Account Settings",
      menuAdminOverview: "Operations overview",
      menuAdminOverviewSub: "Review repair operations",
      menuAdminTickets: "All tickets",
      menuAdminTicketsSub: "Manage and track repair tasks",
      menuAdminUsers: "Accounts",
      menuAdminUsersSub: "Accounts and passwords",
      menuAdminRoster: "Technician roster",
      menuAdminRosterSub: "Technicians and trades",
      menuAdminModel: "Model key",
      menuAdminModelSub: "Set, change, or reset",
      menuAdminAccount: "Account settings",
      menuAdminAccountSub: "Change password",
      menuStudentOnly: "Only a student can correct a room",
      /* ---- one title per detail page ---- */
      studentReportTitle: "Report a fault · DormCare",
      studentRecordsTitle: "My repair records · DormCare",
      workerPlanTitle: "Schedule & dispatch · DormCare",
      workerJobsTitle: "My jobs · DormCare",
      adminOverviewTitle: "Operations overview · DormCare",
      adTicketPageTitle: "All tickets · DormCare",
      adUsersPageTitle: "Accounts · DormCare",
      adRosterPageTitle: "Technician roster · DormCare",
      adRosterHint: "Issue new technician accounts from Accounts.",
      accPwTitleOnly: "Change password · DormCare",
      accNoRoom: "This account has no room on file. Password only.",
      loginTitle: "Sign in to DormCare",
      loginSub: "Smart dorm repair & feedback system",
      tabLogin: "Sign in",
      tabRegister: "Student sign-up",
      loginPaneHint: "",
      lblAccount: "Account",
      phAccount: "Student ID / staff ID / admin",
      phStudentAccount: "Student ID",
      lblPassword: "Password",
      phPassword: "Enter your password",
      btnLogin: "Sign in",
      regHint: "",
      lblRegName: "Name",
      phRegName: "e.g. Alex Wong",
      lblStudentPhone: "Mobile",
      phStudentPhone: "11-digit mobile",
      studentPhoneHelp: "",
      lblRegCollege: "College",
      regCollegeNone: "Choose a college",
      lblRegDorm: "Room",
      regDormNote: "Later repairs use this room.",
      regPassword2: "Confirm password",
      btnRegister: "Register and sign in",
      demoTitle: "Demo accounts",
      demoHint: "",
      demoRole: "Role",
      demoAccount: "Account",
      demoPassword: "Password",
      demoRoom: "Repair address",
      demoStudentRole: "Student",
      demoWorkerRole: "Technician",
      authWelcome: "Signed in — taking you to the {role} console…",
      authCreated: "Account created and signed in.",
      auth_bad_credentials: "Incorrect account or password.",
      auth_username_taken: "That account is already registered.",
      auth_missing_username: "Please enter your account.",
      auth_bad_username: "An account may only contain letters, digits, dot, underscore and hyphen.",
      auth_missing_password: "Please enter your password.",
      auth_weak_password: "A password needs at least 6 characters.",
      auth_missing_name: "Please enter your name.",
      auth_missing_phone: "Please enter your registered mobile number.",
      auth_bad_phone: "Enter a valid 11-digit mainland China mobile number.",
      auth_need_password: "The two passwords do not match.",
      auth_too_many: "Too many sign-in attempts. Please try again later.",
      err_forbidden: "You do not have access to that.",
      err_delete_not_allowed: "This job is already under way, so it cannot be deleted. Please contact the maintenance office.",
      err_bad_rating: "A rating must be between 0 and 5.",
      err_bad_origin: "The request came from an untrusted origin and was refused.",
      tkWorker: "Technician",
      tkAppointment: "Appointed",
      tkNoWorker: "Awaiting assignment",
      tkNoAppointment: "The shift is full — a new time is being arranged",
      studentEtaNote: "{w} will arrive on {d} at {a}.",
      studentOffRouteNote: "{w} accepted this job. It does not fit today and will be done en route.",
      reschedOffer: "Move this to {d}?",
      reschedNote: "Note from the technician",
      btnReschedAccept: "Accept the new time",
      btnReschedDecline: "Not now",
      reschedAccepted: "Moved — the system will schedule this again.",
      reschedDeclined: "The technician has been told you would rather keep the original time.",
      tkFeedback: "Student feedback",
      fbTitle: "Repair feedback",
      fbHint: "Your rating decides whether this ticket is closed.",
      fbRating: "Your rating",
      fbPlaceholder: "Optional note",
      fbSubmit: "Submit feedback",
      fbThanks: "Thanks — the ticket is now closed.",
      fbReopened: "Noted — a low rating puts the job back in the queue.",
      fbCurrent: "Feedback submitted",
      fbStar: "{n} star(s)",
      btnAccept: "Accept job",
      btnComplete: "Mark complete",
      btnConfirm: "Confirm fixed",
      tkConfirmed: "Confirmed — thanks for signing off.",
      tkReopened: "Reopened — the technician will take another look.",
      btnReopen: "Not fixed yet",
      minutes: "min",
      tagRag: "AI assisted",
      tagAiFilled: "Filled by AI",
      intakeTitle: "AI intake",
      intakeHint: "A ticket is created only after you confirm the draft.",
      intakeProgress: "Intake progress",
      stepDescribe: "Describe",
      stepAssist: "AI questions / advice",
      stepDraft: "Ticket draft",
      stepConfirm: "Confirm",
      intakeClearBtn: "Clear",
      aiDetected: "Result",
      aiClass: "Category",
      aiPriority: "Priority",
      aiReason: "Reasoning",
      aiConfidence: "Confidence",
      aiSource: "Decided by",
      sourceModel: "model",
      sourceRules: "keyword rules",
      aiAskTitle: "A few things we still need",
      aiAskFill: "Paste these into the description and answer them",
      aiTipsTitle: "Worth trying before the technician arrives",
      confHigh: "high",
      confMedium: "medium",
      confLow: "low",
      certNeeded: "Certified tech required",
      partsNeeded: "Parts",
      outOfScope: "Out of scope",
      formTitle: "Edit draft or report manually",
      manualFallbackHint: "Edit the draft, or fill it in yourself.",
      manualOpen: "Fill manually",
      lblTitle: "Ticket title",
      phTitle: "Summarize the fault",
      lblType: "Damage / repair type",
      lblCollege: "College",
      lblBlock: "Block / tower",
      lblDorm: "Dorm number",
      phDorm: "e.g. A-301 / Block 3, Room 301",
      lblAddress: "Repair address",
      lblPublicArea: "Public area",
      addrLockedNote: "Taken from your account.",
      addrUnknown: "No room on file for this account",
      lblPublicWhere: "Where is the public area?",
      phPublicWhere: "e.g. \"east end of the 3rd-floor corridor\", \"laundry room\"",
      addrPublicNote: "Shared areas are not limited to your room.",
      tagPublic: "Public area",
      needPublicWhere: "Please describe where the public area is.",
      blkAuto: "No block list. Give the full room reference, e.g. \"Block 3, Room 301\".",
      lblPriority: "Priority",
      lblDate: "Preferred date",
      lblSlots: "Free time (select any)",
      lblSlotsNote: "Scheduled only in the times you pick",
      slotClear: "Clear",
      slotMorning: "Morning",
      slotAfternoon: "Afternoon",
      slotAll: "All day",
      slotNone: "No free time selected yet",
      slotPicked: "{n} block(s) selected: {list}",
      lblName: "Name (optional)",
      phName: "e.g. Alex Wong",
      lblContact: "Contact (optional)",
      phContact: "Phone / WeChat / email",
      contactMissingPhone: "Enter a contact.",
      lblDesc: "Description (optional)",
      phDesc: "Anything else, e.g. \"I'm in the dorm after 3pm\"",
      speechStart: "Speech to text",
      speechHint: "",
      speechListening: "Listening…",
      speechUnsupported: "Speech input is unavailable.",
      speechFailed: "Speech failed. Please type.",
      speechNetwork: "The browser speech service is unreachable (it needs the network). Type instead, or ask an administrator to configure DeepSeek speech recognition.",
      photoChoose: "Camera / photos",
      photoFallback: "You can still submit with text.",
      reportPhotos: "Fault photos",
      completionPhotos: "Completion photos",
      completedAt: "Completed at",
      photoRules: "JPG/PNG only, up to 5 MB each and 5 images.",
      photoInvalid: "Use JPG/PNG images no larger than 5 MB each.",
      photoTooMany: "Up to 5 images are allowed.",
      agentPhotoRules: "JPG/PNG, up to 5 MB each and {n} images per turn.",
      agentPhotoTooMany: "AI intake accepts at most {n} images per turn.",
      agentImagesDelivered: "Sent {n} image(s) to Dify for this turn.",
      photoRemove: "Remove photo",
      agentPlaceholder: "Describe the fault or answer the assistant…",
      agentSend: "Send to AI",
      agentConfirm: "Confirm draft and create",
      agentYou: "You",
      agentAssistant: "Intake assistant",
      agentImagesOnly: "{n} image(s) attached",
      agentDraftSummary: "AI ticket draft",
      missingTitle: "Still needed",
      selfHelpTitle: "Safe steps to try",
      agentResolved: "Resolved — no ticket needed",
      agentNeedRepair: "Still need help — create draft",
      agentFallback: "AI is temporarily unavailable. Retry, or choose “Fill manually” to continue.",
      routeSelfHelp: "A Repair advice",
      routeRepair: "B Create ticket",
      emergencyRepair: "Report now",
      kbEmpty: "Knowledge base is currently empty",
      kbHit: "From the knowledge base",
      kbNone: "No do-it-yourself steps in the knowledge base",
      confidenceLabel: "Confidence",
      draftRestored: "Your previous intake draft was restored.",
      submitBtn: "Submit manually",
      needType: "Please pick a repair type.",
      needSlots: "Please select at least one free-time block.",
      needDorm: "Please enter the dorm number.",
      submitOk: "Submitted — ticket {id}. It is now in the technician's queue.",
      submitOkRedirect: "Submitted — ticket {id}. Opening your repair records…",
      submitFail: "Submission failed. Please try again.",
      myTicketsTitle: "My repair records",
      myTicketsHint: "",
      refresh: "Refresh",
      expandAll: "Expand all",
      collapseAll: "Collapse all",
      /* ---- account settings ---- */
      accTitle: "Account settings",
      accHint: "",
      accRoomTitle: "My room",
      accPhoneTitle: "My mobile number",
      accPhoneHint: "",
      accSavePhone: "Save mobile number",
      accPhoneOk: "Mobile number updated.",
      accRoomHint: "Applies only to new tickets.",
      accCurrentRoom: "Currently on file",
      accPwTitle: "Change password",
      accPwHint: "Other devices will be signed out.",
      accCurrentPw: "Current password",
      accNewPw: "New password",
      accNewPw2: "Confirm new password",
      accSaveRoom: "Save room",
      accSavePw: "Change password",
      accRoomOk: "Room updated. New tickets use the new address.",
      accPwOk: "Password changed. Other devices are signed out.",
      accPwMismatch: "The two new passwords do not match.",
      auth_bad_current: "That is not your current password.",
      auth_same_password: "The new password is the same as the old one.",
      dispatchTitle: "AI dispatch",
      dispatchHint: "",
      lblWorker: "Technician",
      lblWorkDate: "Schedule date",
      lblFilterCollege: "Route filter",
      allColleges: "All colleges",
      optimizeBtn: "⚡ Generate AI schedule",
      dispatchBtn: "AI job-by-job briefing",
      rationaleBtn: "Why this plan",
      timelineTitle: "Route timeline",
      poolTitleMine: "My jobs",
      poolHintMine: "",
      needOptimizeFirst: "Generate a schedule first.",
      stJobs: "Jobs today",
      stWork: "Work time",
      stTravel: "Travel time",
      stIdle: "Idle time",
      stUnsched: "Not schedulable",
      stFirst: "First start",
      stLast: "Last finish",
      unitMin: "min",
      unitJob: "jobs",
      unitNone: "—",
      travelFromWorkshop: "{m} min from the workshop",
      travelSame: "same college · {m} min",
      travelCross: "cross-college · {m} min",
      travelBack: "~{m} min back to the workshop",
      stops: "{n} stops",
      schedRange: "{a} — {b}",
      unschedTitle: "These tickets could not be placed today",
      unschedHint: "These do not fit today. Take them en route, or ask the student to rebook.",
      unschedWhy: "Why it did not fit",
      unschedPickDate: "Suggest a day",
      btnTakeEnRoute: "Take it en route",
      btnSuggestReschedule: "Suggest a new time",
      unschedTaken: "Accepted · on the way",
      unschedSuggested: "Suggestion sent",
      offrouteTaken: "Taken on as an en-route job — the student has been told.",
      offrouteSuggested: "Rebooking suggestion sent; waiting for the student.",
      reasonNoTime: "The day is full.",
      reasonWindow: "Outside the student's free time.",
      reasonShort: "Free time is shorter than the repair needs.",
      reasonNone: "The student gave no free time.",
      tkFeedback: "Student feedback",
      aiMode: "AI",
      aiFallback: "rules",
      aiCardTitle: "AI work guidance",
      tkCollege: "College",
      tkBlock: "Block",
      tkDorm: "Dorm",
      tkDate: "Date",
      tkWindow: "Free",
      tkContact: "Contact",
      tkDuration: "Fixed",
      tkPriority: "Priority",
      tkDesc: "Description",
      tkStatus: "Status",
      tkFiled: "Filed",
      emptyTickets: "No repair records yet.",
      emptyPool: "No tickets waiting.",
      detail: "Details",
      setupTitle: "Enable the model key",
      setupBody: "Administrators only. Choose OpenRouter, OpenAI, DeepSeek, Moonshot, Zhipu, SiliconFlow, DashScope, or a custom OpenAI-compatible endpoint. The key stays in server memory only.",
      setupPlaceholder: "Paste the model key…",
      setupProvider: "Model provider",
      setupModelPh: "Model name, optional",
      modelExample: "for example {example}",
      setupBasePh: "Custom API root, for example https://example.com/v1",
      providerOpenrouter: "OpenRouter",
      providerMoonshot: "Moonshot",
      providerZhipu: "Zhipu",
      providerSilicon: "SiliconFlow",
      providerDashscope: "DashScope",
      providerCustom: "Custom compatible endpoint",
      setupSubmit: "Enable",
      setupWorking: "Verifying on the server…",
      setup_ok: "Key enrolled and verified. AI features are ready.",
      setup_unverified: "Key enrolled, but the model could not be reached to verify it just now. It will still be used when you call the AI.",
      setup_rejected: "The provider rejected this key (401/403). It has not been enrolled — check the value and try again.",
      setup_not_a_key: "That does not look like a valid key.",
      setup_bad_provider: "That model provider is not supported.",
      setup_bad_base: "A custom endpoint must be an https URL with no embedded credentials.",
      setup_bad_model: "That model name is not valid. A custom endpoint needs a model name.",
      setup_missing_key: "Please enter a key.",
      setup_already_enrolled: "A key is already enrolled on this server.",
      setup_disabled_env: "This server was started with a key in its environment, so page enrollment is disabled.",
      setup_reset: "The in-memory key has been cleared.",
      setup_updated: "Updated and verified.",
      setupNetErr: "Network error — the key was not submitted.",
      modelPageTitle: "Model key · DormCare",
      modelCardTitle: "Model key",
      modelName: "Model name",
      modelBase: "API address",
      modelKeyLabel: "API key",
      modelSave: "Save",
      modelReplace: "Save changes",
      modelReset: "Reset key",
      modelResetAsk: "Clear the key currently held in memory?",
      modelKeyKeep: "Leave blank to keep the current key",
      modelStatusNone: "No key yet. AI intake and scheduling connect only after one is saved. A restart clears it.",
      modelStatusOn: "Using {provider} · {model}. The key lives only in this process and disappears on restart.",
      modelStatusEnv: "The key comes from the server environment, so this page cannot change or reset it. Current model {model}.",
      adDifyTitle: "Dify workflow",
      adDifyIntro: "Enter the Dify app key and API root here. Once saved, student repair chats use these values directly; the full key is never shown again.",
      difyBaseLabel: "Dify API Base URL",
      difyBasePh: "https://api.dify.ai/v1",
      difyKeyLabel: "Dify API Key",
      difyKeyPh: "Paste the Dify app key…",
      difyKeyKeep: "Leave blank to keep the current key",
      difySave: "Save Dify settings",
      difyReset: "Clear page settings",
      difyResetAsk: "Clear the Dify values entered here? If the server environment still has a key, that value will be used again.",
      difyStatusNone: "Dify is not configured; student AI chats keep using the local model and rules.",
      difyStatusOn: "Dify is configured ({source}), API root {base}.",
      difyStatusEnv: "The current value comes from the server environment. Saving here overrides it without editing .env.",
      difySourceSaved: "admin page",
      difySourceEnv: "environment",
      dify_setup_ok: "Dify settings saved. Student repair chats will use this workflow.",
      dify_reset: "The page-entered Dify settings were cleared.",
      dify_missing_key: "Please enter a Dify API key.",
      dify_bad_key: "That does not look like a valid Dify key.",
      dify_bad_base: "The API root must be an https URL with no embedded credentials; http is allowed on localhost.",
      difyNetErr: "Network error — the Dify settings were not submitted.",
      asrSetupTitle: "DeepSeek speech recognition",
      asrSetupBody: "Save a DeepSeek API key and the repair page transcribes voice on the server. Each recording is limited to 60 seconds. The key is never sent back to the page.",
      asrKeyLabel: "DeepSeek API Key",
      asrKeyPh: "Paste the DeepSeek API key…",
      asrKeyKeep: "Leave blank to keep the current key",
      asrSave: "Save ASR settings",
      asrReset: "Clear ASR settings",
      asrResetAsk: "Clear the DeepSeek API key saved on this page?",
      asrStatusNone: "DeepSeek ASR is not configured; the repair page falls back to browser speech input when available.",
      asrStatusOn: "DeepSeek ASR is configured ({source}); each recording is limited to 60 seconds.",
      asrStatusEnv: "The current value comes from the server environment. Saving here overrides it.",
      asrSourceSaved: "admin page",
      asrSourceEnv: "environment",
      asr_setup_ok: "DeepSeek speech recognition is enabled.",
      asr_reset: "The page-entered ASR settings were cleared.",
      asr_missing_key: "Please enter a DeepSeek API key.",
      asr_bad_key: "That does not look like a valid DeepSeek key.",
      asrNetErr: "Network error — the ASR settings were not submitted.",
      asrButton: "Voice input",
      asrStop: "Stop recording",
      asrOpening: "Opening the microphone…",
      asrRecording: "Recording, up to 60 seconds. Click again to stop.",
      asrBusy: "Transcribing…",
      asrDenied: "Microphone unavailable. Check your browser permission.",
      asrUnsupported: "This browser cannot record audio. Please type instead.",
      asrNoAudio: "No audio was captured. Try again or type instead.",
      asrTooLong: "Recording exceeded 60 seconds. Try again or type instead.",
      asrFailed: "Transcription failed. Please type instead.",
      asr_not_configured: "Server-side speech recognition is not configured. Please type instead.",
      asr_bad_audio: "The recording is invalid. Please try again.",
      asr_too_large: "The recording is too large. Please try again.",
      asr_too_long: "The recording exceeded 60 seconds. Please try again.",
      asr_unauthorized: "DeepSeek rejected the API key. Ask the administrator to check it.",
      asr_rate_limited: "Too many transcription requests. Try again shortly.",
      asr_service_busy: "DeepSeek is busy. Try again shortly.",
      asr_failed: "Transcription failed. Please type instead.",
      err_network: "Network error — please check your connection and try again.",
      err_generic: "Something went wrong. Please try again in a moment.",
      err_empty_text: "Please describe the fault.",
      err_bad_college: "Invalid college — please pick again.",
      err_bad_dorm: "Please enter the dorm number.",
      err_account_no_address: "Your account has no room on file yet — please ask the administrator.",
      err_auth_missing_college: "Please choose your college.",
      err_auth_need_block: "Please choose your tower.",
      err_auth_missing_dorm: "Please give your room number.",
      err_bad_date: "Invalid date.",
      err_bad_slots: "Please select at least one valid free-time block.",
      err_bad_status: "Invalid status.",
      err_not_found: "That record was not found.",
      err_bad_json: "The request was malformed.",
      err_bad_size: "The request was too large.",
      err_too_many: "Too many requests in a short time. Please wait a moment.",
      err_busy: "The model is busy right now. Please try again shortly.",
      err_upstream: "The model could not be reached. Please try again shortly.",
      err_key_inactive: "The model key is not active right now — please check it.",
      err_server: "Something went wrong on the server. Please try again.",
      err_need_key: "AI features need a model key. Please enable one in the panel above.",
      /* ---- administrator ---- */
      roleAdmin: "Administrator",
      adminTitle: "Administrator · Operations overview",
      adminSub: "DormCare operations console",
      adminIdentityBar: "Welcome back",
      adTotalTickets: "All tickets",
      adStudents: "Student accounts",
      adWorkersCount: "Technician accounts",
      adAdmins: "Administrators",
      adRoster: "Roster size",
      adToday: "Jobs today",
      adTodayOpen: "Open today",
      adAvgRating: "Average rating",
      adByStatus: "By status",
      adByPriority: "By priority",
      adByCollege: "By college",
      adNoData: "Nothing yet",
      adTicketSection: "All tickets",
      adTicketHint: "",
      adStatusFilter: "Filter by status",
      adFilterAll: "All statuses",
      adPriorityFilter: "Filter by priority",
      adCollegeFilter: "Filter by college",
      adReload: "Refresh",
      adNoTickets: "No tickets yet.",
      adOwner: "Filed by",
      adAccount: "Account",
      adContact: "Contact",
      adAssign: "Technician",
      adRating: "Rating",
      adNewTicket: "New ticket",
      adCreateTicket: "Create ticket",
      adEditTicket: "Edit ticket",
      adEdit: "Edit",
      adStatus: "Status",
      adAssignAction: "Assign",
      adChooseStudent: "Choose a student account",
      adSlotsInput: "Availability (e.g. 0-3,12-16)",
      adOverrideEvidence: "Emergency completion override without photos",
      adOverrideReason: "Override reason",
      adOwnerLocked: "The student cannot be changed.",
      adTicketCreated: "Ticket created.",
      adTicketUpdated: "Ticket updated.",
      adDelete: "Delete",
      adDeleteConfirm: "Delete this ticket? This cannot be undone.",
      adDeleted: "Ticket deleted.",
      adUsersSection: "Accounts",
      adUsersHint: "",
      adUserCount: "{n} accounts",
      adNewStudent: "New student",
      adNewWorker: "Issue a technician account",
      adCreateStudent: "New student account",
      adCreateWorker: "Issue a technician account",
      adSave: "Save",
      adCancel: "Cancel",
      adSaved: "Saved.",
      adResetPw: "Reset password",
      adNewPw: "New password (6+ characters)",
      adPwReset: "Password reset. Other sessions are signed out.",
      adWorkerId: "Staff number",
      adTradeZh: "Trade (Chinese)",
      adTradeEn: "Trade (English)",
      adCertified: "Certified technician",
      adPhone: "Internal extension (optional)",
      adSpecialties: "Repair categories covered",
      adCreate: "Create",
      adCreatedUser: "Account created.",
      adCreatedWorker: "Technician account issued — it can sign in with that staff number.",
      adRoom: "Repair address",
      adNoRoom: "No room on file",
      adWorkersSection: "Technician roster",
      adTrade: "Trade",
      adTicketCount: "{n} tickets",
      err_nothing_to_update: "There is nothing to update.",
      err_need_specialty: "Pick at least one repair category the technician covers.",
      err_worker_taken: "A technician record with that staff number already exists.",
      err_bad_owner: "Choose a valid student account.",
      err_bad_worker: "Choose a valid technician.",
      err_bad_status: "The ticket status is invalid.",
      err_bad_fields: "Ticket fields are incomplete or invalid.",
      err_edit_conflict: "Someone updated this ticket. Refresh and try again.",
      err_evidence_required: "Completion photos are required; use the explicit emergency override with a reason if necessary.",
      err_override_reason_required: "An emergency override reason is required.",
      err_idempotency_conflict: "That request id was used for different content. Refresh and try again."
    }
  };

  var LANG_KEY = "dormcare.lang";
  var LANG = "zh";
  var L = I18N.zh;

  /*: The one front door. Mirrors auth.MENU_PATH on the server. */
  var MENU = "/menu.html";

  /* ====================================================================== */
  /*  shared state                                                          */
  /* ====================================================================== */

  var SLOT_COUNT = 17;        // 08:00 .. 16:30
  var SLOT_START_HOUR = 8;
  var STEP = 30;
  var LUNCH_FROM = 8;         // slot index 8 == 12:00
  var LUNCH_TO = 11;          // slot index 11 == 13:30

  var DC = {
    I18N: I18N,
    MENU: MENU,                // the one front door every role lands on
    SLOT_COUNT: SLOT_COUNT,
    SLOT_START_HOUR: SLOT_START_HOUR,
    STEP: STEP,
    LUNCH_FROM: LUNCH_FROM,
    LUNCH_TO: LUNCH_TO,
    cfg: null,                // /api/config payload
    tickets: [],
    ready: false,             // server holds a usable model key
    lastPlan: null
  };

  var langHooks = [];         // page modules that need a repaint on language change

  /* ====================================================================== */
  /*  language                                                              */
  /* ====================================================================== */

  Object.defineProperty(DC, "lang", { get: function () { return LANG; } });

  function pickLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === "zh" || saved === "en") return saved;
    } catch (e) { /* private mode */ }
    var nav = (navigator.language || navigator.userLanguage || "").toLowerCase();
    return nav.indexOf("zh") === 0 ? "zh" : (nav ? "en" : "zh");
  }

  /* ====================================================================== */
  /*  i18n plumbing                                                         */
  /* ====================================================================== */

  function t(key) {
    return (L[key] !== undefined) ? L[key] : (I18N.zh[key] || key);
  }
  DC.t = t;

  function fill(str, params) {
    if (!params) return str;
    return str.replace(/\{(\w+)\}/g, function (m, k) {
      return (params[k] !== undefined) ? params[k] : m;
    });
  }
  DC.fill = fill;

  /**
   * Server errors carry a stable `code`; the message is produced here so both
   * consoles are localised from the same table. Auth codes are keyed by their
   * own name (`auth_bad_credentials`), older API errors by an `err_` prefix
   * (`err_bad_college`) — try both before falling back.
   */
  function errorText(data) {
    data = data || {};
    if (data.code) {
      var bare = t(data.code);
      if (bare !== data.code) return bare;
      var byCode = t("err_" + data.code);
      if (byCode !== "err_" + data.code) return byCode;
    }
    // Server prose is diagnostic English. Chinese UI must never leak it when
    // a stable code is missing or a new code reaches an older client.
    return (LANG === "en" && data.error) ? data.error : t("err_generic");
  }
  DC.errorText = errorText;

  /* ====================================================================== */
  /*  safe renderers                                                        */
  /* ====================================================================== */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  DC.esc = esc;

  function markdownUrl(value) {
    try {
      var url = new URL(value);
      return /^https?:\/\//i.test(value) &&
        (url.protocol === "https:" || url.protocol === "http:") &&
        !url.username && !url.password;
    } catch (ignore) { return false; }
  }

  function inline(text) {
    var pattern = /`([^`]+)`|(!?)\[([^\]\n]*)\]\(([^()\s]+)\)|\*\*([^*]+)\*\*/g;
    var out = [], cursor = 0, match;
    while ((match = pattern.exec(text))) {
      out.push(esc(text.slice(cursor, match.index)));
      if (match[1] !== undefined) {
        out.push("<code>" + esc(match[1]) + "</code>");
      } else if (match[5] !== undefined) {
        out.push("<strong>" + inline(match[5]) + "</strong>");
      } else if (markdownUrl(match[4])) {
        var url = esc(match[4]);
        var attrs = ' href="' + url + '" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"';
        if (match[2]) {
          out.push('<a class="markdown-image"' + attrs + '><img src="' + url +
            '" alt="' + esc(match[3]) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>');
        } else {
          out.push("<a" + attrs + ">" + esc(match[3]) + "</a>");
        }
      } else {
        out.push(esc(match[0]));
      }
      cursor = pattern.lastIndex;
    }
    out.push(esc(text.slice(cursor)));
    return out.join("");
  }

  /** Minimal, safe Markdown rendering for model output. */
  function md(text) {
    var lines = String(text || "").split(/\r?\n/);
    var out = [], list = null;
    function closeList() { if (list) { out.push("</" + list + ">"); list = null; } }
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var m;
      if ((m = ln.match(/^\s*(#{1,4})\s+(.*)$/))) {
        closeList();
        var lvl = Math.min(4, m[1].length + 1);
        out.push("<h" + lvl + ">" + inline(m[2]) + "</h" + lvl + ">");
      } else if ((m = ln.match(/^\s*[-*·]\s+(.*)$/))) {
        if (list !== "ul") { closeList(); out.push("<ul>"); list = "ul"; }
        out.push("<li>" + inline(m[1]) + "</li>");
      } else if ((m = ln.match(/^\s*(\d+)[.)]\s+(.*)$/))) {
        if (list !== "ol") { closeList(); out.push("<ol>"); list = "ol"; }
        out.push("<li>" + inline(m[2]) + "</li>");
      } else if (/^\s*(-{3,}|\*{3,})\s*$/.test(ln)) {
        closeList(); out.push("<hr>");
      } else if (!ln.trim()) {
        closeList();
      } else {
        closeList();
        out.push("<p>" + inline(ln) + "</p>");
      }
    }
    closeList();
    return out.join("");
  }
  DC.md = md;

  /* ====================================================================== */
  /*  API                                                                   */
  /* ====================================================================== */

  function api(path, options) {
    return fetch(path, options).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        // A session can die while a page is open (expiry, or a sign-out in
        // another tab). Bounce to the sign-in page instead of leaving an empty
        // console on screen.
        if (r.status === 401 && !/^\/api\/auth\/(login|register|me)/.test(path)) {
          window.location.replace("/login.html");
        }
        return { ok: r.ok, status: r.status, data: d };
      });
    });
  }
  DC.api = api;

  function post(path, body) {
    return api(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
  }
  DC.post = post;

  function busy(btn, on) {
    if (!btn) return;
    btn.classList.toggle("busy", !!on);
    btn.disabled = !!on;
  }
  DC.busy = busy;

  function setMsg(node, code, state) {
    if (!node) return;
    node.dataset.code = code || "";
    node.dataset.state = state || "";
    node.textContent = code ? t(code) : "";
  }
  DC.setMsg = setMsg;

  /* ====================================================================== */
  /*  date + time helpers                                                   */
  /* ====================================================================== */

  var WD_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  var WD_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MO_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
               "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseDay(iso) {
    var p = String(iso).split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function dayLabel(iso) {
    if (!iso) return "";
    var d = parseDay(iso);
    if (LANG === "zh") return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + WD_ZH[d.getDay()];
    return WD_EN[d.getDay()] + ", " + MO_EN[d.getMonth()] + " " + d.getDate();
  }
  DC.dayLabel = dayLabel;

  function hhmm(mins) {
    return ("0" + Math.floor(mins / 60)).slice(-2) + ":" + ("0" + (mins % 60)).slice(-2);
  }

  function slotTimeText(i) {
    var mins = SLOT_START_HOUR * 60 + i * STEP;
    return hhmm(mins) + "-" + hhmm(mins + STEP);
  }
  DC.slotTimeText = slotTimeText;
  DC.slotAt = slotTimeText;

  function slotFromMinute(minute) {
    return ("0" + Math.floor(minute / 60)).slice(-2) + ":" + ("0" + (minute % 60)).slice(-2);
  }
  DC.hhmm = hhmm;
  DC.slotFromMinute = slotFromMinute;

  /* ====================================================================== */
  /*  loaders                                                               */
  /* ====================================================================== */

  function loadConfig() {
    return api("/api/config").then(function (res) {
      if (!res.ok) return null;
      DC.cfg = res.data;
      return DC.cfg;
    });
  }
  DC.loadConfig = loadConfig;

  function loadWorkers() {
    return api("/api/workers").then(function (res) {
      if (!res.ok) return [];
      return res.data.workers || [];
    });
  }
  DC.loadWorkers = loadWorkers;

  function loadTickets() {
    return api("/api/tickets?lang=" + encodeURIComponent(LANG)).then(function (res) {
      if (!res.ok) return DC.tickets;
      DC.tickets = res.data.tickets || [];
      return DC.tickets;
    });
  }
  DC.loadTickets = loadTickets;

  function refreshHealth() {
    return api("/api/health").then(function (res) {
      var d = res.data || {};
      DC.ready = !!(d.key_configured || (d.dify_enabled && DC.me && DC.me.role === "student"));
      if (DC.ready) setStatus("ready", "statusReady", { t: d.tickets, w: d.workers });
      else setStatus("warn", "statusNeedKey");
      var setup = document.getElementById("setup");
      // Enrolling a key requires being signed in, so the panel is only offered
      // to someone the server would actually accept it from.
      if (setup) setup.hidden = !(d.enrollable && DC.me && DC.me.role === "admin");
      return d;
    }).catch(function () {
      setStatus("down", "statusDown");
    });
  }
  DC.refreshHealth = refreshHealth;

  function setStatus(state, key, params) {
    var box = document.getElementById("status");
    var txt = document.getElementById("statusText");
    if (!box || !txt) return;
    box.dataset.state = state;
    txt.textContent = fill(t(key), params);
  }
  DC.setStatus = setStatus;

  /* ====================================================================== */
  /*  identity                                                              */
  /*                                                                        */
  /*  The server decides what you may see; this is only the browser's echo   */
  /*  of that decision. The pages themselves are already gated server-side,  */
  /*  so nothing here is load-bearing for security — it just makes the       */
  /*  interface honest about who you are.                                    */
  /* ====================================================================== */

  function loadMe() {
    return api("/api/auth/me").then(function (res) {
      DC.me = (res.ok && res.data && res.data.user) ? res.data.user : null;
      return DC.me;
    }).catch(function () {
      DC.me = null;
      return null;
    });
  }
  DC.loadMe = loadMe;

  function displayName(user) {
    if (!user) return "";
    if (langIsZh()) return user.name || user.name_en || user.username;
    return user.name_en || user.name || user.username;
  }
  DC.displayName = displayName;

  function langIsZh() { return LANG === "zh"; }

  var COMPOUND_SURNAMES = [
    "欧阳", "司马", "上官", "诸葛", "东方", "皇甫", "尉迟", "公孙",
    "慕容", "司徒", "令狐", "宇文", "长孙", "夏侯", "南宫"
  ];

  /** Localized default addressee for a repair; callers still keep it editable. */
  function defaultStudentName(user, lang) {
    user = user || {};
    lang = lang || LANG;
    var name = String(user.name || "").trim();
    var nameEn = String(user.name_en || "").trim();
    var chinese = (name.match(/[\u4e00-\u9fff]/g) || []).join("");
    if (lang === "zh") {
      var surname = "";
      if (chinese) {
        surname = chinese.charAt(0);
        COMPOUND_SURNAMES.some(function (item) {
          if (chinese.indexOf(item) === 0) { surname = item; return true; }
          return false;
        });
      } else {
        surname = (name || nameEn || user.username || "").split(/\s+/)[0];
      }
      return surname ? surname + "同学" : "";
    }
    var tokens = (nameEn || name || user.username || "").split(/\s+/).filter(Boolean);
    if (!tokens.length) return "";
    return "Student " + ((chinese && nameEn) ? tokens[0] : tokens[tokens.length - 1]);
  }
  DC.defaultStudentName = defaultStudentName;

  function roleLabel(role) {
    if (role === "worker") return t("roleWorker");
    if (role === "admin") return t("roleAdmin");
    return t("roleStudent");
  }
  DC.roleLabel = roleLabel;

  function renderAdminNav() {
    if (!DC.me || DC.me.role !== "admin") return;
    document.body.classList.add("admin-console");
    var nav = document.querySelector(".workspace-nav");
    if (!nav) {
      var bar = document.querySelector(".rolebar");
      if (!bar) return;
      nav = document.createElement("nav");
      nav.className = "workspace-nav";
      bar.insertAdjacentElement("afterend", nav);
    }
    nav.setAttribute("aria-label", t("navLabel"));
    var current = window.location.pathname;
    if (current === "/roster.html") current = "/users.html";
    if (current === "/account.html") current = "/model.html";
    nav.innerHTML = [
      ["/menu.html", "backMenu"], ["/overview.html", "menuAdminOverview"],
      ["/tickets.html", "menuAdminTickets"], ["/users.html", "menuAdminPeople"],
      ["/model.html", "menuAdminSettings"]
    ].map(function (item) {
      return '<a href="' + item[0] + '"' +
        (current === item[0] ? ' aria-current="page"' : "") + '>' + esc(t(item[1])) + '</a>';
    }).join("");
  }

  function renderUser() {
    renderAdminNav();
    var chip = document.getElementById("userChip");
    if (!chip) return;
    if (!DC.me) { chip.hidden = true; return; }
    chip.hidden = false;
    var name = displayName(DC.me);
    var id = DC.me.worker_id || DC.me.username || "";
    // The label is written here rather than declared as data-i18n: this element
    // is rebuilt by renderUser() on every language change, so a static i18n
    // pass over it would be overwritten anyway. One source of truth.
    chip.innerHTML = (DC.me.role === "admin"
      ? '<span class="who"><code class="who-id">' + esc(id) + '</code></span>'
      : '<span class="who"><span class="who-role ' + esc(DC.me.role) + '">' +
      esc(roleLabel(DC.me.role)) + "</span>" +
      '<span class="who-name">' + esc(name) + "</span>" +
      (id ? '<code class="who-id">' + esc(id) + "</code>" : "") +
      "</span>") +
      '<a class="btn tiny ghost" href="' + MENU + '">' +
      '<span aria-hidden="true">☰</span> ' + esc(t("backMenu")) + "</a>" +
      '<button type="button" class="btn tiny ghost" id="logoutBtn">' +
      esc(t("logout")) + "</button>";
    var btn = document.getElementById("logoutBtn");
    if (btn) btn.addEventListener("click", logout);
  }
  DC.renderUser = renderUser;

  function logout() {
    post("/api/auth/logout", {}).then(function () {
      window.location.replace("/login.html");
    }).catch(function () {
      window.location.replace("/login.html");
    });
  }
  DC.logout = logout;

  /**
   * Last line of defence for a role page: ask the server who we are and, if
   * the answer is not the role this page belongs to, go where we belong.
   *
   * `home` is the main menu for everybody — sign-in opens one front door and
   * the menu decides what this person may then enter. A role page reached the
   * wrong way therefore lands on the menu, not on another console.
   */
  var HOME = { student: MENU, worker: MENU, admin: MENU };

  function requireRole(role) {
    return loadMe().then(function (user) {
      if (!user) {
        window.location.replace("/login.html");
        return null;
      }
      if (role && user.role !== role) {
        window.location.replace(HOME[user.role] || "/login.html");
        return null;
      }
      renderUser();
      return user;
    });
  }
  DC.requireRole = requireRole;
  DC.homeFor = function (role) { return HOME[role] || "/login.html"; };

  /* ====================================================================== */
  /*  shared render helpers                                                */
  /*                                                                        */
  /*  Small PURE functions used by more than one page module. They live     */
  /*  here because each console was split into one page per menu card, and  */
  /*  duplicating a priority lookup or a "逸夫书院 · 东座 1 栋 · A-301"     */
  /*  formatter into nine files is how the copies drift apart.              */
  /* ====================================================================== */

  /** Fill a <select> from an HTML option list, preserving the current pick. */
  function fillSelect(sel, html) {
    if (!sel) return;
    var keep = sel.value;
    sel.innerHTML = html;
    // A browser selects the first option implicitly; set it explicitly so the
    // value is defined as soon as the options exist, and so a stale pick that
    // is no longer in the list falls back to the first entry rather than "".
    var opts = sel.options || [];
    var values = [];
    for (var i = 0; i < opts.length; i++) values.push(opts[i].value);
    sel.value = (keep && values.indexOf(keep) >= 0)
      ? keep
      : (values.length ? values[0] : "");
  }
  DC.fillSelect = fillSelect;

  /** Priority id -> the label in the current language. */
  function priLabel(p) {
    var info = (DC.cfg && DC.cfg.priorities && DC.cfg.priorities[p]) || {};
    return info[DC.lang] || p || "";
  }
  DC.priLabel = priLabel;

  /** College id -> its display name, falling back to the raw id. */
  function collegeLabel(id) {
    var hit = ((DC.cfg && DC.cfg.colleges) || []).filter(function (c) {
      return c.id === id;
    })[0];
    if (!hit) return id || "";
    return DC.lang === "zh" ? hit.zh : hit.en;
  }
  DC.collegeLabel = collegeLabel;

  /** "逸夫书院 · 东座 1 栋 · A-301" — the address an account files against. */
  function ownAddress(user) {
    var me = user || DC.me || {};
    return [collegeLabel(me.college), me.block || "", me.dorm || ""]
      .filter(Boolean).join(" · ");
  }
  DC.ownAddress = ownAddress;

  /** One label/value line inside a ticket or account detail body. */
  function row(label, value) {
    return '<div class="tk-row"><span class="lbl2">' + esc(label) + "</span>" +
      "<span>" + value + "</span></div>";
  }
  DC.row = row;

  /** [[2,5],[9,9]] -> "10:00-11:30、15:00-15:30" */
  function pairsText(pairs) {
    if (!pairs || !pairs.length) return t("unitNone");
    return pairs.map(function (p) {
      var a = slotTimeText(p[0]).split("-")[0];
      var b = slotTimeText(p[1]).split("-")[1];
      return a + "-" + b;
    }).join(DC.lang === "zh" ? "、" : ", ");
  }
  DC.pairsText = pairsText;

  /** "Medium" / "High" — capitalise a confidence value for display. */
  function cap(s) {
    s = String(s || "medium").toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  DC.cap = cap;

  /** A technician's name in the current language. */
  function workerName(w) {
    if (!w) return "";
    return DC.lang === "zh" ? (w.name || w.name_en) : (w.name_en || w.name);
  }
  DC.workerName = workerName;

  /**
   * Five clickable stars, or a read-only verdict when `id` is omitted.
   * With an id the buttons carry data-star/data-id so one delegated listener
   * can serve every ticket on the page.
   */
  function stars(n, id) {
    var out = "";
    for (var i = 1; i <= 5; i++) {
      out += '<button type="button" class="star' + (i <= n ? " on" : "") + '"' +
        (id ? ' data-star="' + i + '" data-id="' + esc(id) + '"' : " disabled") +
        ' aria-label="' + esc(fill(t("fbStar"), { n: i })) + '">★</button>';
    }
    return out;
  }
  DC.stars = stars;

  /** <option> list for the colleges, with `selected` marked. */
  function collegeOptionsHtml(selected) {
    return ((DC.cfg && DC.cfg.colleges) || []).map(function (c) {
      return '<option value="' + esc(c.id) + '"' +
        (c.id === selected ? " selected" : "") + ">" +
        esc(DC.lang === "zh" ? c.zh : c.en) + "</option>";
    }).join("");
  }
  DC.collegeOptionsHtml = collegeOptionsHtml;

  /**
   * <option> list for a college's towers.
   *
   * A college whose only recorded "block" is a catch-all placeholder gets a
   * single disabled entry: a dropdown of one meaningless option is worse than
   * none, but silently dropping the control hides the fact that the tower is
   * written into the room number instead.
   */
  function blockOptionsHtml(collegeId, selected) {
    var college = ((DC.cfg && DC.cfg.colleges) || []).filter(function (c) {
      return c.id === collegeId;
    })[0];
    var blocks = (college && college.blocks) || [];
    var real = blocks.filter(function (b) { return b.indexOf("以现场标识为准") < 0; });
    return '<option value="">' + esc(t("unitNone")) + "</option>" +
      real.map(function (b) {
        return '<option value="' + esc(b) + '"' +
          (b === selected ? " selected" : "") + ">" + esc(b) + "</option>";
      }).join("");
  }
  DC.blockOptionsHtml = blockOptionsHtml;

  /** How many towers a college actually records, ignoring placeholders. */
  function realBlockCount(collegeId) {
    var college = ((DC.cfg && DC.cfg.colleges) || []).filter(function (c) {
      return c.id === collegeId;
    })[0];
    return ((college && college.blocks) || []).filter(function (b) {
      return b.indexOf("以现场标识为准") < 0;
    }).length;
  }
  DC.realBlockCount = realBlockCount;

  /** The "these towers, and here's what they are" hint under a block picker. */
  function blockHintText(collegeId) {
    var college = ((DC.cfg && DC.cfg.colleges) || []).filter(function (c) {
      return c.id === collegeId;
    })[0];
    var txt = college
      ? (DC.lang === "zh" ? college.blocks_zh : college.blocks_en)
      : "";
    if (realBlockCount(collegeId)) return txt || "";
    return txt ? txt + " · " + t("blkAuto") : t("blkAuto");
  }
  DC.blockHintText = blockHintText;

  /**
   * Render the identity bar (role, subtitle, chip) and, when the page declares
   * a `data-page-title`, the breadcrumb back to the menu.
   *
   * Every detail page shares this chrome, so it is written once here rather
   * than copied into eleven HTML files that would drift.
   */
  function applyRoleBar(me) {
    var bar = document.querySelector("[data-rolebar]");
    if (!bar) return;
    var role = (me || {}).role || "";
    var note = bar.querySelector("[data-rolebar-note]");
    if (note) {
      var key = note.getAttribute("data-i18n");
      note.textContent = key ? t(key) : "";
    }
    renderUser();
  }
  DC.applyRoleBar = applyRoleBar;

  /* ====================================================================== */
  /*  chrome                                                                */
  /* ====================================================================== */

  function applyChrome() {
    document.documentElement.lang = L.htmlLang;
    var titleNode = document.querySelector("title[data-i18n]");
    if (titleNode) document.title = t(titleNode.getAttribute("data-i18n"));

    var n, nodes;
    nodes = document.querySelectorAll("[data-i18n]");
    for (n = 0; n < nodes.length; n++) {
      nodes[n].textContent = t(nodes[n].getAttribute("data-i18n"));
    }
    nodes = document.querySelectorAll("[data-i18n-html]");
    for (n = 0; n < nodes.length; n++) {
      nodes[n].innerHTML = t(nodes[n].getAttribute("data-i18n-html"));
    }
    nodes = document.querySelectorAll("[data-i18n-ph]");
    for (n = 0; n < nodes.length; n++) {
      nodes[n].placeholder = t(nodes[n].getAttribute("data-i18n-ph"));
    }
    nodes = document.querySelectorAll("[data-i18n-aria]");
    for (n = 0; n < nodes.length; n++) {
      nodes[n].setAttribute("aria-label", t(nodes[n].getAttribute("data-i18n-aria")));
    }

    var langBox = document.getElementById("lang");
    if (langBox) {
      var btns = langBox.querySelectorAll("button[data-lang]");
      for (n = 0; n < btns.length; n++) {
        btns[n].setAttribute("aria-pressed",
          String(btns[n].getAttribute("data-lang") === LANG));
      }
    }

    ["formMsg", "planMsg", "setupMsg"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.dataset.code) el.textContent = t(el.dataset.code);
    });

    renderUser();
    for (n = 0; n < langHooks.length; n++) {
      try { langHooks[n](LANG); } catch (e) { /* keep the other hooks alive */ }
    }
  }

  function setLang(next) {
    LANG = (next === "en") ? "en" : "zh";
    L = I18N[LANG];
    try { localStorage.setItem(LANG_KEY, LANG); } catch (e) { /* ignore */ }
    applyChrome();
  }
  DC.setLang = setLang;

  /** Register a repaint callback that fires on every language change. */
  function afterLang(fn) { langHooks.push(fn); }
  DC.afterLang = afterLang;

  /* ====================================================================== */
  /*  setup panel (administrator pages only)                               */
  /* ====================================================================== */

  function wireSetup() {
    var form = document.getElementById("setupForm");
    if (!form) return;
    var keyInput = document.getElementById("setupKey");
    var provider = document.getElementById("setupProvider");
    var modelInput = document.getElementById("setupModel");
    var baseInput = document.getElementById("setupBase");
    var btn = document.getElementById("setupBtn");
    var msg = document.getElementById("setupMsg");
    function syncProvider() {
      if (!provider || !baseInput) return;
      var custom = provider.value === "custom";
      baseInput.hidden = !custom;
      baseInput.required = custom;
    }
    if (provider) provider.addEventListener("change", syncProvider);
    syncProvider();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = keyInput.value;
      if (!v) return;
      busy(btn, true);
      msg.textContent = t("setupWorking");
      post("/api/setup", {
        key: v,
        provider: provider ? provider.value : "openrouter",
        model: modelInput ? modelInput.value : "",
        base_url: baseInput ? baseInput.value : ""
      }).then(function (res) {
        keyInput.value = "";
        busy(btn, false);
        var code = (res.data && res.data.code) || "";
        if (res.ok && res.data && res.data.ok) {
          setMsg(msg, code || "setup_ok", "ok");
          refreshHealth();
        } else {
          setMsg(msg, code || "err_generic", "err");
          if (!code) msg.textContent = errorText(res.data);
        }
      }).catch(function () {
        keyInput.value = "";
        busy(btn, false);
        setMsg(msg, "setupNetErr", "err");
      });
    });
  }

  /* ====================================================================== */
  /*  boot                                                                  */
  /* ====================================================================== */

  function boot() {
    var langBox = document.getElementById("lang");
    if (langBox) {
      langBox.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-lang]");
        if (b) setLang(b.getAttribute("data-lang"));
      });
    }
    wireSetup();
    setLang(pickLang());
  }

  /**
   * Called once by the role module when its own listeners are in place.
   * A role module registers its repaint hooks via DC.afterLang() *before*
   * calling this, so the very first paint already includes their content.
   *
   * `role` is optional. When given, identity is settled BEFORE the page boots,
   * so a visitor who does not belong here is redirected instead of seeing an
   * empty shell of somebody else's console.
   */
  function start(onReady, role) {
    return Promise.resolve(role ? requireRole(role) : loadMe())
      .then(function (user) {
        if (role && !user) return null;        // a redirect is already under way
        boot();
        return Promise.resolve(onReady ? onReady(user) : null);
      })
      .then(refreshHealth);
  }
  DC.start = start;

  return DC;
})();
