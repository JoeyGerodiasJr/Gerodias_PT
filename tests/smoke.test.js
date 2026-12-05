/**
 * Gerodias PT (Hope, Inc. ERP) — Sprint 1 Automated Smoke Test Suite
 * Task ID: S1-TST-05 / S2-SM-02 Alignment
 * 
 * Verifies core application syntax, route declarations, static assets,
 * and security guards without mutating remote database state.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
let passedTests = 0;
let totalTests = 0;

function assertTest(id, name, condition, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  \x1b[32m✔ [${id}]\x1b[0m ${name}`);
  } else {
    console.error(`  \x1b[31m✖ [${id}]\x1b[0m ${name} — FAILED: ${details}`);
  }
}

console.log('\n======================================================');
console.log(' Gerodias PT — Automated Smoke Test Suite (S1-TST-05)');
console.log('======================================================\n');

// 1. Syntax Check
try {
  execSync('node --check index.js', { cwd: ROOT_DIR, stdio: 'pipe' });
  assertTest('SMK-SYN', 'Backend Syntax Validation (index.js)', true);
} catch (e) {
  assertTest('SMK-SYN', 'Backend Syntax Validation (index.js)', false, e.message);
}

const indexContent = fs.readFileSync(path.join(ROOT_DIR, 'index.js'), 'utf8');
const splashContent = fs.readFileSync(path.join(ROOT_DIR, 'public', 'splashindex.html'), 'utf8');

// 2. SMK-001: Auth modals are available from the shared splash page.
const hasLegacyAuthPageAliases = [
  "app.get('/login'",
  "app.get('/register'",
  "app.get('/forgotPassword'",
  "app.get('/resetPassword'"
].some(route => indexContent.includes(route));
assertTest(
  'SMK-001',
  'Auth Modals on Shared Splash Page',
  indexContent.includes("app.get('/', (req, res) => res.sendFile(")
    && splashContent.includes('id="loginView"')
    && !hasLegacyAuthPageAliases,
  'Shared splash route/modal is missing or legacy page aliases remain'
);

// 3. SMK-002: Login route handler presence & credential validation
const hasLoginEndpoint = indexContent.includes("app.post('/api/auth/login'");
const hasPasswordValidation = indexContent.includes('bcrypt.compare') && indexContent.includes('is_blocked');
assertTest(
  'SMK-002',
  'Login Route Handler & Validation (/api/auth/login)',
  hasLoginEndpoint && hasPasswordValidation,
  'Login endpoint or bcrypt comparison missing'
);

// 4. SMK-003: Invalid credentials & blocked status rejection
const hasBlockedCheck = indexContent.includes('user.is_blocked') && indexContent.includes('403');
const hasPendingPasswordSetup = indexContent.includes('const isPendingSetup =')
  && indexContent.includes('This account has no password set.')
  && !indexContent.includes('requireSetPassword')
  && !indexContent.includes("app.post('/api/auth/setPassword'");
assertTest(
  'SMK-003',
  'Blocked User & First-Login Password Guard Verification',
  hasBlockedCheck && hasPendingPasswordSetup,
  'Blocked account or $2 prefix check missing'
);

// 5. SMK-004: Password Reset Flow (DBA password_reset_token alignment)
const hasResetEndpoint = indexContent.includes("app.post('/api/auth/resetPassword'");
const hasForgotEndpoint = indexContent.includes("app.post('/api/auth/forgotPassword'");
const hasResetTable = indexContent.includes('password_reset_token') && indexContent.includes('sha256');
const hasResetForms = splashContent.includes("fetch('/api/auth/forgotPassword'")
  && splashContent.includes("fetch('/api/auth/resetPassword'");
const sendsResetEmail = indexContent.includes('sendPasswordResetEmail')
  && !indexContent.includes("process.env.NODE_ENV === 'production'");
const handlesDuplicateResetAccounts = indexContent.includes(".limit(1)")
  && indexContent.includes(".eq('email', email)")
  && indexContent.includes('await supabaseAdmin')
assertTest(
  'SMK-004',
  'Password Reset Flow with SHA-256 Token Hash Alignment',
  hasResetEndpoint && hasForgotEndpoint && hasResetTable && hasResetForms && sendsResetEmail && handlesDuplicateResetAccounts,
  'Reset API, duplicate account handling, email delivery, modal handlers, or SHA-256 password_reset_token check missing'
);

// 6. SMK-005: Dashboard page template & metric card structure
const dashboardHtmlPath = path.join(ROOT_DIR, 'public', 'dashboard.html');
const hasDashboardHtml = fs.existsSync(dashboardHtmlPath);
const dashboardContent = hasDashboardHtml ? fs.readFileSync(dashboardHtmlPath, 'utf8') : '';
const hasCleanLogoutRedirect = dashboardContent.includes("window.location.href = '/?logout=1'")
  && dashboardContent.includes("fetch('/api/auth/logout'");
const redirectsSplashHtml = indexContent.includes("app.get('/splashindex.html'")
  && indexContent.includes("res.redirect(308, `/${query}`)");
assertTest(
  'SMK-005',
  'Main Dashboard Template & Metric Tiles (public/dashboard.html)',
  hasDashboardHtml
    && (dashboardContent.includes('metric-card') || dashboardContent.includes('card-box'))
    && indexContent.includes("app.get('/dashboard'")
    && hasCleanLogoutRedirect
    && redirectsSplashHtml,
  'dashboard.html, metric-card, clean logout redirect, or splash index redirect missing'
);

// 7. SMK-006: Essential navigation and role badge elements
const hasUsersHtml = fs.existsSync(path.join(ROOT_DIR, 'public', 'users.html'));
const usersContent = hasUsersHtml ? fs.readFileSync(path.join(ROOT_DIR, 'public', 'users.html'), 'utf8') : '';
const hasRightsModal = usersContent.includes('id="rightsModal"');
const hasRoleHideLogic = usersContent.includes('updateRoleSelectVisibility');
assertTest(
  'SMK-006',
  'User Management & Role-Based UI Controls (public/users.html)',
  hasUsersHtml && hasRightsModal && hasRoleHideLogic,
  'users.html, rightsModal, or updateRoleSelectVisibility missing'
);

// 8. SMK-007: Server-side RBAC Permission Middleware & Normalized Schema
const hasCheckPerm = indexContent.includes('function checkPermission(');
const hasSuperadminBypass = indexContent.includes('isSuperadminRole');
const hasUserPermJoin = indexContent.includes('user_permission') && indexContent.includes('rights');
assertTest(
  'SMK-007',
  'Server-Side Permission Middleware (checkPermission & user_permission)',
  hasCheckPerm && hasSuperadminBypass && hasUserPermJoin,
  'checkPermission, superadmin bypass, or user_permission schema integration missing'
);

// 9. SMK-008: Logout endpoint session clearing & cookie clearing
const hasLogoutEndpoint = indexContent.includes("app.post('/api/auth/logout'") || indexContent.includes('app.post("/api/auth/logout"');
const hasCookieClear = indexContent.includes('res.clearCookie("hope_session"');
const hasSessionClear = indexContent.includes('req.session = null');
assertTest(
  'SMK-008',
  'Logout Endpoint Session Lifecycle (/api/auth/logout)',
  hasLogoutEndpoint && hasCookieClear && hasSessionClear,
  'Logout endpoint, cookie clear, or session clear missing'
);

// 10. SMK-009: Vercel serves the exported Express app.
const vercelConfigPath = path.join(ROOT_DIR, 'vercel.json');
const vercelConfig = fs.existsSync(vercelConfigPath)
  ? JSON.parse(fs.readFileSync(vercelConfigPath, 'utf8'))
  : null;
assertTest(
  'SMK-009',
  'Vercel Express App Configuration',
  Boolean(vercelConfig
    && vercelConfig.builds?.some(build => build.src === 'index.js' && build.use === '@vercel/node')
    && vercelConfig.routes?.some(route => route.dest === 'index.js')
    && indexContent.includes('module.exports = app;')),
  'Vercel build/route config or Express export missing'
);

// 11. Sprint 2 customer list routes, permission guard, and controls.
const customersHtmlPath = path.join(ROOT_DIR, 'public', 'customers.html');
const customersContent = fs.existsSync(customersHtmlPath)
  ? fs.readFileSync(customersHtmlPath, 'utf8')
  : '';
assertTest(
  'SMK-010',
  'Customer List Page and Permission-Checked Routes',
  fs.existsSync(customersHtmlPath)
    && indexContent.includes("app.get('/customers'")
    && indexContent.includes("app.get('/api/customers'")
    && indexContent.includes("checkPermission('Customer', 'can_view_customer')")
    && indexContent.includes("can_view_customer: ['VIEW_CUSTOMERS'")
    && customersContent.includes("fetch('/api/customers?'"),
  'Customer page, API route, view-right mapping, or permission middleware guard missing'
);

// 12. Customer list search, payterm filter, sorting, pagination, and active-only response.
assertTest(
  'SMK-011',
  'Customer Search, Filter, Sort, and Pagination Controls',
  customersContent.includes('id="searchInput"')
    && customersContent.includes('id="paytermFilter"')
    && customersContent.includes('data-sort="custno"')
    && customersContent.includes('id="pageControls"')
    && customersContent.includes('id="pageSizeSelect"')
    && customersContent.includes('value="20"')
    && indexContent.includes(".eq('is_deleted', false)")
    && indexContent.includes("['COD', '30D', '45D'].includes(payterm)")
    && indexContent.includes(".range(from, to)"),
  'Customer live search/filter, sorting, pagination, or active-record query missing'
);

assertTest(
  'SMK-012',
  'Dashboard Customer Count Uses Permission-Checked Live Data',
  dashboardContent.includes('id="customerCount">—</div>')
    && dashboardContent.includes("fetch('/api/customers?page=1&pageSize=1')")
    && !dashboardContent.includes('<div class="val">82</div>'),
  'Dashboard customer count is hardcoded or does not use the protected customer API'
);

assertTest(
  'SMK-013',
  'Splash Customer Count Uses Live Supabase Data',
  splashContent.includes('id="customerCount">—</div>')
    && splashContent.includes("fetch('/api/public/stats'")
    && !splashContent.includes('<div class="number">82</div>')
    && indexContent.includes("app.get('/api/public/stats'")
    && indexContent.includes(".select('custno', { count: 'exact', head: true })")
    && indexContent.includes(".eq('is_deleted', false)"),
  'Splash customer count is hardcoded or live count API is missing'
);

assertTest(
  'SMK-014',
  'Customer View Right Can Be Assigned in User Management',
  usersContent.includes("{ key: 'can_view_customer', label: 'View Customers' }")
    && indexContent.includes("can_view_customer: ['VIEW_CUSTOMERS', 'can_view_customer']"),
  'User Management cannot assign the customer-list view right required by the API'
);

assertTest(
  'SMK-015',
  'Permission Lookup Matches the Supabase Rights Schema',
  indexContent.includes('rights (right_id, module_id, action_code, is_deleted, module (module_id, module_code, module_name, is_deleted))')
    && !indexContent.includes('action_code, right_name'),
  'Permission lookup requests the nonexistent rights.right_name column'
);

assertTest(
  'SMK-016',
  'Login and Logout Success Notifications',
  splashContent.includes("window.location.href = '/dashboard?login=1'")
    && splashContent.includes("sessionStorage.setItem('hopeLogin'")
    && dashboardContent.includes("params.get('login') !== '1'")
    && dashboardContent.includes("sessionStorage.getItem('hopeLogin'")
    && dashboardContent.includes('✓ Logged in successfully')
    && splashContent.includes("params.get('logout') !== '1' && !flagged")
    && usersContent.includes("window.location.href = '/?logout=1'")
    && customersContent.includes("window.location.href = '/?logout=1'"),
  'A successful login or a logout path does not display its success notification'
);

assertTest(
  'SMK-017',
  'Customer Create and Edit Form',
  customersContent.includes('id="addCustomerBtn"')
    && customersContent.includes('id="customerModal"')
    && customersContent.includes('Customer ID')
    && !customersContent.includes('Customer code')
    && customersContent.includes('Assigned automatically when saved')
    && customersContent.includes('Customer ID cannot be changed')
    && customersContent.includes('custnoInput.readOnly = true')
    && !customersContent.includes('payload.custno')
    && customersContent.includes('id="customerForm"')
    && customersContent.includes("fetch('/api/customers/'")
    && indexContent.includes("app.post('/api/customers'")
    && indexContent.includes("checkPermission('Customer', 'can_add_customer')")
    && indexContent.includes("app.put('/api/customers/:custno'")
    && indexContent.includes("checkPermission('Customer', 'can_edit_customer')")
    && indexContent.includes("validateCustomerPayload")
    && indexContent.includes('async function getNextCustomerId()')
    && indexContent.includes("return `C${String(id).padStart(4, '0')}`")
    && indexContent.includes(".insert({ ...validated.value, custno, is_deleted: false })")
    && indexContent.includes("['COD', '30D', '45D'].includes(payterm)"),
  'Customer create/edit form, permission guards, API routes, or payload validation missing'
);

assertTest(
  'SMK-018',
  'Manager Sidebar and Full Business Access',
  dashboardContent.includes('const isManager = normalizedRoleName.includes(\'manager\')')
    && dashboardContent.includes('if (isManager)')
    && dashboardContent.includes('Customer view permission is not assigned')
    && (dashboardContent.match(/class="nav-item nav-item-disabled"/g) || []).length === 4
    && dashboardContent.includes('Coming soon')
    && indexContent.includes('if (isSuperadminRole(roleName) || isManagerRole(roleName))')
    && indexContent.includes('const hasFullBusinessAccess = isSuperadminRole(roleName) || isManagerRole(roleName);')
    && indexContent.includes('const hasStatusControls = hasFullBusinessAccess;')
    && indexContent.includes('Managers can only view rights for Staff accounts.')
    && indexContent.includes('Managers can only assign rights to Staff accounts.'),
  'Manager navigation, full business permissions, Coming soon labels, or Staff-only restrictions are missing'
);

console.log('\n------------------------------------------------------');
console.log(` Results: ${passedTests}/${totalTests} tests passed (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('------------------------------------------------------\n');

if (passedTests === totalTests) {
  console.log('\x1b[32m✔ All Sprint 1 Smoke Test Scenarios Passed Successfully.\x1b[0m\n');
  process.exit(0);
} else {
  console.error('\x1b[31m✖ Some Smoke Test Scenarios Failed.\x1b[0m\n');
  process.exit(1);
}
