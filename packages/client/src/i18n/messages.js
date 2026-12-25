export const STORAGE_KEY = "twm.locale";
export const DEFAULT_LOCALE = "en";

export const SUPPORTED_LOCALES = [
  { code: "zh-TW", label: "繁體中文", shortLabel: "繁" },
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "zh-CN", label: "简体中文", shortLabel: "简" },
];

const messages = {
  en: {
    nav: {
      query: "Query",
      add: "Add",
      users: "Users",
      detail: "Detail",
      signIn: "Sign In",
      signOut: "Sign out",
      accountAriaLabel: "account of current user",
    },
    language: {
      selectorAriaLabel: "Change language",
    },
    alerts: {
      signOutError: "Could not sign out. Please try again.",
      queryError: "Could not query expiration. Please try again.",
    },
    fields: {
      username: "Username",
      usernameHelper: "a-z,A-Z,0-9,@,_,.",
      password: "Password",
      passwordHelper: "Number allowed only",
    },
    query: {
      submit: "Query",
      expiration: "Expiration: {{days}} days",
    },
    login: {
      submit: "Sign In",
    },
    admin: {
      loadingUser: "User information fetching",
      loadUserError: "Fail to fetch user information",
      renewTitle: "Renew expiration",
      monthQuantity: "Month quantity",
      renew: "Renew",
      add: "Add",
      renewSuccess: "{{username}} expiration has been extended {{quantity}} months successfully",
      renewError: "Could not renew expiration. Please try again.",
      addSuccess: "{{username}} has been added successfully",
      addError: "Could not add user. Please try again.",
      resetPasswordTitle: "Reset password",
      newPassword: "New password",
      numbersOnly: "Numbers only",
      resetPasswordSubmit: "Reset password",
      resetPasswordValidation: "Enter a numeric password.",
      resetPasswordSuccess: "Password reset successfully.",
      resetPasswordError: "Could not reset password. Please try again.",
    },
    users: {
      searchLabel: "Search username",
      searchHelper: "Matches anywhere in the username. Use * as a wildcard, e.g. alice*.",
      tableAriaLabel: "Users",
      columns: {
        id: "ID",
        username: "Username",
        quota: "Quota",
        start: "Start",
        duration: "Duration (months)",
        actions: "Actions",
      },
      deleteActionAriaLabel: "Delete {{username}}",
      loading: "Loading...",
      retry: "Retry",
      empty: "No users found.",
    },
    deleteUser: {
      sectionTitle: "Delete user",
      button: "Delete user",
      dialogTitle: "Delete user?",
      dialogDescription: "Are you sure you want to permanently delete {{username}}? This action cannot be undone.",
      cancel: "Cancel",
      confirm: "Delete",
      success: "{{username}} has been deleted successfully",
      error: "Could not delete user. Please try again.",
    },
  },
  "zh-TW": {
    nav: {
      query: "查詢",
      add: "新增",
      users: "使用者",
      detail: "詳細資料",
      signIn: "登入",
      signOut: "登出",
      accountAriaLabel: "目前使用者帳戶",
    },
    language: {
      selectorAriaLabel: "切換語言",
    },
    alerts: {
      signOutError: "無法登出，請再試一次。",
      queryError: "無法查詢剩餘天數，請再試一次。",
    },
    fields: {
      username: "使用者名稱",
      usernameHelper: "僅允許 a-z、A-Z、0-9、@、_、.",
      password: "密碼",
      passwordHelper: "僅允許輸入數字",
    },
    query: {
      submit: "查詢",
      expiration: "剩餘天數：{{days}} 天",
    },
    login: {
      submit: "登入",
    },
    admin: {
      loadingUser: "正在載入使用者資料...",
      loadUserError: "無法載入使用者資料",
      renewTitle: "延長有效期",
      monthQuantity: "續期月數",
      renew: "續期",
      add: "新增",
      renewSuccess: "已成功為 {{username}} 延長 {{quantity}} 個月",
      renewError: "無法延長有效期，請再試一次。",
      addSuccess: "已成功新增使用者 {{username}}",
      addError: "無法新增使用者，請再試一次。",
      resetPasswordTitle: "重設密碼",
      newPassword: "新密碼",
      numbersOnly: "僅限數字",
      resetPasswordSubmit: "重設密碼",
      resetPasswordValidation: "請輸入純數字密碼。",
      resetPasswordSuccess: "密碼重設成功。",
      resetPasswordError: "無法重設密碼，請再試一次。",
    },
    users: {
      searchLabel: "搜尋使用者名稱",
      searchHelper: "可比對使用者名稱中的任意位置。使用 * 作為萬用字元，例如 alice*。",
      tableAriaLabel: "使用者列表",
      columns: {
        id: "ID",
        username: "使用者名稱",
        quota: "配額",
        start: "開始日期",
        duration: "期間（月）",
        actions: "操作",
      },
      deleteActionAriaLabel: "刪除 {{username}}",
      loading: "載入中...",
      retry: "重試",
      empty: "找不到符合條件的使用者。",
    },
    deleteUser: {
      sectionTitle: "刪除使用者",
      button: "刪除使用者",
      dialogTitle: "確定要刪除使用者？",
      dialogDescription: "確定要永久刪除使用者 {{username}} 嗎？此操作無法復原。",
      cancel: "取消",
      confirm: "刪除",
      success: "已成功刪除使用者 {{username}}",
      error: "無法刪除使用者，請再試一次。",
    },
  },
  "zh-CN": {
    nav: {
      query: "查询",
      add: "新增",
      users: "用户",
      detail: "详情",
      signIn: "登录",
      signOut: "退出登录",
      accountAriaLabel: "当前用户账户",
    },
    language: {
      selectorAriaLabel: "切换语言",
    },
    alerts: {
      signOutError: "无法退出登录，请重试。",
      queryError: "无法查询剩余天数，请重试。",
    },
    fields: {
      username: "用户名",
      usernameHelper: "仅允许 a-z、A-Z、0-9、@、_、.",
      password: "密码",
      passwordHelper: "仅允许输入数字",
    },
    query: {
      submit: "查询",
      expiration: "剩余天数：{{days}} 天",
    },
    login: {
      submit: "登录",
    },
    admin: {
      loadingUser: "正在加载用户信息...",
      loadUserError: "无法加载用户信息",
      renewTitle: "延长有效期",
      monthQuantity: "续期月数",
      renew: "续期",
      add: "新增",
      renewSuccess: "已成功为 {{username}} 延长 {{quantity}} 个月",
      renewError: "无法延长有效期，请重试。",
      addSuccess: "已成功添加用户 {{username}}",
      addError: "无法添加用户，请重试。",
      resetPasswordTitle: "重置密码",
      newPassword: "新密码",
      numbersOnly: "仅限数字",
      resetPasswordSubmit: "重置密码",
      resetPasswordValidation: "请输入纯数字密码。",
      resetPasswordSuccess: "密码重置成功。",
      resetPasswordError: "无法重置密码，请重试。",
    },
    users: {
      searchLabel: "搜索用户名",
      searchHelper: "可匹配用户名中的任意位置。使用 * 作为通配符，例如 alice*。",
      tableAriaLabel: "用户列表",
      columns: {
        id: "ID",
        username: "用户名",
        quota: "配额",
        start: "开始日期",
        duration: "时长（月）",
        actions: "操作",
      },
      deleteActionAriaLabel: "删除 {{username}}",
      loading: "加载中...",
      retry: "重试",
      empty: "未找到用户。",
    },
    deleteUser: {
      sectionTitle: "删除用户",
      button: "删除用户",
      dialogTitle: "确定要删除用户？",
      dialogDescription: "确定要永久删除用户 {{username}} 吗？此操作无法撤销。",
      cancel: "取消",
      confirm: "删除",
      success: "已成功删除用户 {{username}}",
      error: "无法删除用户，请重试。",
    },
  },
};

export function normalizeLocale(input) {
  if (!input || typeof input !== "string") return null;
  const tag = input.toLowerCase();
  if (tag === "zh-tw" || tag === "zh-hk" || tag === "zh-mo" || tag.startsWith("zh-hant")) {
    return "zh-TW";
  }
  if (tag === "zh-cn" || tag === "zh-sg" || tag.startsWith("zh-hans") || tag === "zh") {
    return "zh-CN";
  }
  if (tag === "en" || tag.startsWith("en-")) {
    return "en";
  }
  return null;
}

export function detectLocale() {
  try {
    const saved = normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }

  const candidates = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language];

  for (const candidate of candidates) {
    const matched = normalizeLocale(candidate);
    if (matched) return matched;
  }

  return DEFAULT_LOCALE;
}

function getNestedValue(obj, path) {
  return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function translate(locale, key, params) {
  const activeMessages = messages[locale] || messages[DEFAULT_LOCALE];
  const raw = getNestedValue(activeMessages, key) ?? getNestedValue(messages[DEFAULT_LOCALE], key) ?? key;
  if (!params || typeof raw !== "string") return raw;
  return raw.replace(/\{\{(\w+)\}\}/g, (match, name) => (
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
  ));
}
