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
const rightsSchemaMatch = usersContent.match(/const RIGHTS_SCHEMA = \[([\s\S]*?)\n\];/);
const rightsSchemaContent = rightsSchemaMatch ? rightsSchemaMatch[1] : '';
function sidebarNavigation(content) {
  const start = content.indexOf('class="nav-menu"');
  const end = content.indexOf('class="sidebar-footer"', start);
  return start === -1 || end === -1 ? '' : content.slice(start, end);
}
const dashboardNavContent = sidebarNavigation(dashboardContent);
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
  'Customer List Page and Authenticated Routes',
  fs.existsSync(customersHtmlPath)
    && indexContent.includes("app.get('/customers', requireAuth, checkPermission('Customer', 'can_view_customer')")
    && indexContent.includes("app.get('/api/customers', requireAuth, checkPermission('Customer', 'can_view_customer')")
    && indexContent.includes("app.get('/api/customers/:custno', requireAuth, checkPermission('Customer', 'can_view_customer')")
    && customersContent.includes("fetch('/api/customers?'"),
  'Customer page, list, and detail routes should require the Customer View right'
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
  'Dashboard Customer and Sales Counts Use Permission-Checked Live Data',
  dashboardContent.includes('id="customerCount">—</div>')
    && dashboardContent.includes("fetch('/api/customers?page=1&pageSize=1')")
    && dashboardContent.includes('id="salesCount">—</div>')
    && dashboardContent.includes("fetch('/api/sales?page=1&pageSize=1')")
    && dashboardContent.includes('salesData.pagination.total')
    && !dashboardContent.includes('<div class="val">124</div>')
    && indexContent.includes("app.get('/api/sales', requireAuth, checkPermission('Sales', 'can_view_sale_details')"),
  'Dashboard customer/sales count is hardcoded or does not use the permission-checked list APIs'
);

const publicStatsRouteStart = indexContent.indexOf("app.get('/api/public/stats'");
const publicStatsRouteEnd = indexContent.indexOf('async function getNextSalesTransNo()', publicStatsRouteStart);
const publicStatsRoute = indexContent.slice(publicStatsRouteStart, publicStatsRouteEnd);
assertTest(
  'SMK-013',
  'Splash Customer, Employee, and Sales Counts Use Live Supabase Data',
  splashContent.includes('id="customerCount">—</div>')
    && splashContent.includes('id="employeeCount">—</div>')
    && splashContent.includes('id="salesCount">—</div>')
    && splashContent.includes("fetch('/api/public/stats'")
    && splashContent.includes('data.employeeCount')
    && splashContent.includes('data.salesCount')
    && splashContent.includes("number.id !== 'salesCount'")
    && !splashContent.includes('<div class="number">124</div>')
    && !splashContent.includes('<div class="number">82</div>')
    && !splashContent.includes('<div class="number">32</div>')
    && indexContent.includes("app.get('/api/public/stats'")
    && indexContent.includes(".select('custno', { count: 'exact', head: true })")
    && indexContent.includes(".select('empno', { count: 'exact', head: true })")
    && publicStatsRoute.includes(".from('sales')")
    && publicStatsRoute.includes(".select('transno', { count: 'exact', head: true })")
    && publicStatsRoute.includes('salesCount: salesCount ?? 0')
    && indexContent.includes(".is('sepdate', null)")
    && indexContent.includes(".eq('is_deleted', false)"),
  'Splash customer/employee/sales counts are hardcoded or the live stats queries are missing'
);

assertTest(
  'SMK-014',
  'Customer Viewing Matches Product Access',
  Boolean(rightsSchemaMatch)
    && !rightsSchemaContent.includes("key: 'can_view_customer'")
    && usersContent.includes("enabled: isEnabled")
    && indexContent.includes('can_read: isEnabled')
    && !indexContent.includes('enabled: isEnabled')
    && indexContent.includes("checkPermission('Customer', 'can_view_customer')")
    && indexContent.includes("app.get('/products', requireAuth, checkPermission('Product', 'can_view_product')")
    && indexContent.includes("checkPermission('Customer', 'can_delete_customer')")
    && dashboardContent.includes('<a id="customerNavItem" href="/customers" class="nav-item">')
    && !dashboardContent.includes('data-customer-access'),
  'Customer links should remain visible while page and data access are guarded like Products'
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
    && dashboardContent.includes("toast.textContent = 'Logged in successfully'")
    && dashboardContent.includes(".app-toast::before { content: '✓'")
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
    && dashboardContent.includes('document.querySelectorAll(\'.role-admin-only\')')
    && (dashboardNavContent.match(/class="[^"]*nav-item-disabled/g) || []).length === 0
    && dashboardNavContent.includes('Organization')
    && dashboardNavContent.includes('role-admin-only role-hidden')
    && !dashboardContent.includes('Coming soon')
    && !customersContent.includes('Coming soon')
    && indexContent.includes('if (isSuperadminRole(roleName) || isManagerRole(roleName))')
    && indexContent.includes('const hasFullBusinessAccess = isSuperadminRole(roleName) || isManagerRole(roleName);')
    && indexContent.includes('const hasStatusControls = hasFullBusinessAccess || canDelete;')
    && indexContent.includes('Managers can only view rights for Staff accounts.')
    && indexContent.includes('Managers can only assign rights to Staff accounts.'),
  'Manager navigation, full business permissions, disabled items, or Staff-only restrictions are missing'
);

assertTest(
  'SMK-019',
  'Customer Page Uses Dashboard Sidebar and Sidebar Logout',
  customersContent.includes('<sidebar>')
    && customersContent.includes('href="/customers" class="nav-item active"')
    && customersContent.includes('id="sidebarUserName"')
    && customersContent.includes('id="logoutBtn"')
    && customersContent.lastIndexOf('loadCurrentUserProfile();')
      > customersContent.indexOf("document.getElementById('logoutBtn').addEventListener")
    && customersContent.indexOf('id="logoutBtn"') < customersContent.indexOf('<div class="main-container">')
    && !customersContent.includes('<button id="logoutBtn" class="btn"'),
  'Customer page sidebar, active navigation, profile, or sidebar-only logout is missing'
);

assertTest(
  'SMK-020',
  'Sidebar Navigation Defaults by User Role',
  (sidebarNavigation(usersContent).match(/class="[^"]*nav-item-disabled/g) || []).length === 0
    && ['Dashboard', 'Sales', 'Products', 'Customers'].every(label =>
      sidebarNavigation(usersContent).includes(label))
    && ['Dashboard', 'Sales', 'Products', 'Customers'].every(label =>
      sidebarNavigation(customersContent).includes(label))
    && ['Dashboard', 'Sales', 'Products', 'Customers'].every(label =>
      sidebarNavigation(dashboardContent).includes(label))
    && [usersContent, customersContent, dashboardContent].every(content =>
      sidebarNavigation(content).includes('role-admin-only role-hidden')
        && sidebarNavigation(content).includes('Employees')
        && sidebarNavigation(content).includes('Departments')
        && sidebarNavigation(content).includes('>Modules</div>')
        && sidebarNavigation(content).indexOf('>Dashboard</span>')
          < sidebarNavigation(content).indexOf('>Modules</div>')
        && sidebarNavigation(content).indexOf('>Modules</div>')
          < sidebarNavigation(content).indexOf('Sales')
        && content.includes("querySelectorAll('.role-admin-only')"))
    && !usersContent.includes('aria-disabled="true"')
    && !usersContent.includes('Coming soon')
    && usersContent.includes('href="/users" class="nav-item active role-admin-only role-hidden"'),
  'Core navigation remains visible and the Human Resources group is permission-gated'
);

assertTest(
  'SMK-021',
  'Customer Soft Delete and Restore',
  customersContent.includes('window.confirm')
    && customersContent.includes('data-delete-customer')
    && customersContent.includes('data-restore-customer')
    && customersContent.includes("method: 'DELETE'")
    && customersContent.includes("/restore")
    && customersContent.includes('Cannot delete this customer')
    && indexContent.includes("app.delete('/api/customers/:custno'")
    && indexContent.includes("checkPermission('Customer', 'can_delete_customer')")
    && indexContent.includes("app.patch('/api/customers/:custno/restore'")
    && indexContent.includes(".update({ is_deleted: true })")
    && indexContent.includes(".update({ is_deleted: false })")
    && indexContent.includes(".from('sales')")
    && indexContent.includes(".eq('is_deleted', false)")
    && indexContent.includes('canDelete'),
  'Customer soft-delete/restore UI, confirmation, delete-right guard, child-sales check, or audit update is missing'
);

assertTest(
  'SMK-022',
  'Customer Delete Actions Follow Assigned User Right',
  usersContent.includes("{ key: 'can_delete_customer', label: 'Delete Customer' }")
    && usersContent.includes('modPerms[p.key] = isEnabled && cb ? cb.checked : false;')
    && indexContent.includes("can_delete_customer: ['DELETE_CUSTOMER', 'can_delete_customer']")
    && indexContent.includes("customerRights?.granular_permission?.can_delete_customer")
    && indexContent.includes("checkPermission('Customer', 'can_delete_customer')")
    && indexContent.includes('const hasStatusControls = hasFullBusinessAccess || canDelete')
    && indexContent.includes('const { stamp, ...customerWithStatus } = customer')
    && customersContent.includes('state.canDelete = Boolean(data.canDelete)'),
  'The assigned Customer Delete right does not control soft delete/restore visibility and inactive-record access'
);

assertTest(
  'SMK-023',
  'Role Labels Use Context-Specific Casing',
  usersContent.includes('<option value="4">SUPERADMIN</option>')
    && usersContent.includes('<option value="5">ADMIN</option>')
    && usersContent.includes('<option value="6">STAFF</option>')
    && usersContent.includes('<option value="14">USER</option>')
    && usersContent.includes("superadmin: 'SUPERADMIN'")
    && usersContent.includes("administrator: 'ADMIN'")
    && usersContent.includes("staff: 'STAFF'")
    && usersContent.includes("user: 'USER'")
    && usersContent.includes('const roleLabel = normalizedRoleName.charAt(0).toUpperCase() + normalizedRoleName.slice(1);')
    && dashboardContent.includes("document.getElementById('headerUserRole').textContent = roleLabel")
    && dashboardContent.includes('const roleLabel = normalizedRoleName.charAt(0).toUpperCase() + normalizedRoleName.slice(1);')
    && customersContent.includes('const roleLabel = normalizedRoleName.charAt(0).toUpperCase() + normalizedRoleName.slice(1);')
    && customersContent.includes("document.getElementById('sidebarUserRole').textContent = roleLabel"),
  'Role labels should display in uppercase in role selection, user badges, and signed-in profile areas'
);

const departmentsHtmlPath = path.join(ROOT_DIR, 'public', 'departments.html');
const departmentsContent = fs.existsSync(departmentsHtmlPath)
  ? fs.readFileSync(departmentsHtmlPath, 'utf8')
  : '';
const jobsHtmlPath = path.join(ROOT_DIR, 'public', 'jobs.html');
const jobsContent = fs.existsSync(jobsHtmlPath)
  ? fs.readFileSync(jobsHtmlPath, 'utf8')
  : '';
const employeesHtmlPath = path.join(ROOT_DIR, 'public', 'employees.html');
const employeesContent = fs.existsSync(employeesHtmlPath)
  ? fs.readFileSync(employeesHtmlPath, 'utf8')
  : '';
const sidebarPages = [customersContent, departmentsContent, jobsContent, employeesContent, dashboardContent, usersContent];
const logoutButtonMarkup = sidebarPages.map(content =>
  content.match(/<button id="logoutBtn" type="button" class="logout-btn">[\s\S]*?<\/button>/)?.[0]
    ?.replace(/\s+/g, ' ')
    .trim()
);
const logoutButtonStyles = sidebarPages.map(content => {
  const styles = content.match(/\.logout-btn\s*\{([^}]*)\}\s*\.logout-btn:hover\s*\{([^}]*)\}/);
  return styles
    ? styles.slice(1).map(style => style.replace(/\s+/g, ' ').trim()).join(' | ')
    : null;
});
assertTest(
  'SMK-024',
  'Sidebar Logout Matches Across Pages',
  logoutButtonMarkup.every(markup => markup && markup === logoutButtonMarkup[0])
    && logoutButtonStyles.every(styles => styles && styles === logoutButtonStyles[0]),
  'Sidebar logout markup or styles differ between customers, dashboard, and user management'
);

const productsHtmlPath = path.join(ROOT_DIR, 'public', 'products.html');
const productsContent = fs.existsSync(productsHtmlPath)
  ? fs.readFileSync(productsHtmlPath, 'utf8')
  : '';
assertTest(
  'SMK-025',
  'Product List Page and Permission-Protected Routes',
  fs.existsSync(productsHtmlPath)
    && indexContent.includes("app.get('/products', requireAuth, checkPermission('Product', 'can_view_product')")
    && indexContent.includes("app.get('/api/products', requireAuth, checkPermission('Product', 'can_view_product')")
    && productsContent.includes("fetch('/api/products?'"),
  'Product page, authenticated permission guard, or product API route is missing'
);

assertTest(
  'SMK-026',
  'Product Search, Unit Filter, Status, and Pagination',
  productsContent.includes('id="searchInput"')
    && productsContent.includes('id="unitFilter"')
    && productsContent.includes('String(roleName).trim().toLowerCase()')
    && productsContent.includes('value="pc"')
    && productsContent.includes('value="ea"')
    && productsContent.includes('value="mtr"')
    && productsContent.includes('data-sort="prodcode"')
    && productsContent.includes('id="pageControls"')
    && productsContent.includes('id="pageSizeSelect"')
    && indexContent.includes(".from('product')")
    && indexContent.includes("['pc', 'ea', 'mtr', 'pkg', 'ltr'].includes(unit)")
    && indexContent.includes("description.ilike.%${escapedSearch}%,prodcode.ilike.%${escapedSearch}%")
    && indexContent.includes('.eq(\'is_deleted\', false)')
    && indexContent.includes('.range(from, to)'),
  'Product catalog search, unit filter, active-only query, sorting, or pagination is missing'
);

assertTest(
  'SMK-027',
  'Product Navigation Reaches Protected Catalog',
  dashboardContent.includes('href="/products" class="module-tile"')
    && dashboardContent.includes('href="/products" class="nav-item"')
    && customersContent.includes('href="/products" class="nav-item"')
    && usersContent.includes('href="/products" class="nav-item"')
    && productsContent.includes('href="/products" class="nav-item active"'),
  'Product navigation links are missing or the Products sidebar entry is still disabled'
);

assertTest(
  'SMK-028',
  'Product Create/Edit Form and Validation',
  productsContent.includes('id="addProductBtn"')
    && productsContent.includes('id="productModal"')
    && productsContent.includes('id="prodcodeInput" name="prodcode" maxlength="6" readonly')
    && productsContent.includes('Product code will be generated automatically when saved.')
    && !productsContent.includes('prodcode:prodcodeInput.value')
    && productsContent.includes('id="productDescriptionInput" name="description" maxlength="30" required')
    && productsContent.includes("method:state.editingProdcode?'PUT':'POST'")
    && indexContent.includes("app.post('/api/products', requireAuth, checkPermission('Product', 'can_add_product')")
    && indexContent.includes("app.put('/api/products/:prodcode', requireAuth, checkPermission('Product', 'can_edit_product')")
    && indexContent.includes('function validateProductPayload(payload)')
    && indexContent.includes('function validateProductDetails(payload)')
    && indexContent.includes('async function generateProductCode()')
    && indexContent.includes(".like('prodcode', 'PRD___')")
    && indexContent.includes(".insert({ prodcode, ...validated.value, is_deleted: false })")
    && indexContent.includes("if (prodcode.length > 6)")
    && indexContent.includes("if (description.length > 30)")
    && indexContent.includes("['pc', 'ea', 'mtr', 'pkg', 'ltr'].includes(unit)")
    && indexContent.includes("if (error?.code === '23505')")
    && indexContent.includes("canCreate: hasProductActionPermission(req, 'can_add_product')")
    && indexContent.includes("canEdit: hasProductActionPermission(req, 'can_edit_product')"),
  'Product create/edit form, permission guards, field validation, or duplicate-code handling is missing'
);

assertTest(
  'SMK-030',
  'Product Soft Delete and Restore',
  indexContent.includes("app.delete('/api/products/:prodcode', requireAuth, checkPermission('Product', 'can_delete_product')")
    && indexContent.includes("app.patch('/api/products/:prodcode/restore', requireAuth, checkPermission('Product', 'can_delete_product')")
    && indexContent.includes("table: 'salesdetail'")
    && indexContent.includes("table: 'pricehist'")
    && indexContent.includes(".update({ is_deleted: true })")
    && indexContent.includes(".update({ is_deleted: false })")
    && indexContent.includes("canDelete")
    && productsContent.includes('data-delete-product')
    && productsContent.includes('data-restore-product')
    && productsContent.includes('statusFilterWrap')
    && indexContent.includes('Cannot delete this product'),
  'Product delete/restore permission checks, active-child blockers, or status controls are missing'
);

assertTest(
  'SMK-033',
  'Effective-Date Product Price History CRUD',
  indexContent.includes("'/api/products/:prodcode/prices'")
    && indexContent.includes("'/api/products/:prodcode/prices/:effdate'")
    && indexContent.includes("requireProductAction('can_add_price')")
    && indexContent.includes("requireProductAction('can_edit_price')")
    && indexContent.includes("requireProductAction('can_delete_price')")
    && indexContent.includes('function requirePriceHistoryAccess')
    && indexContent.includes('function validatePricePayload(payload)')
    && indexContent.includes(".from('pricehist')")
    && indexContent.includes(".update({ is_deleted: true })")
    && indexContent.includes("can_read_price_history: ['VIEW_PRICING', 'MANAGE_PRICING', 'can_read_price_history']")
    && productsContent.includes('id="priceModal"')
    && productsContent.includes('id="priceEffdateInput" name="effdate" type="date" required')
    && productsContent.includes('id="priceUnitInput" name="unitprice" type="number"')
    && productsContent.includes('data-view-prices')
    && productsContent.includes('data-edit-price')
    && productsContent.includes('data-delete-price')
    && productsContent.includes("method:editing?'PUT':'POST'"),
  'Price history endpoints, permission gates, effective-date form, or soft-delete UI are missing'
);

assertTest(
  'SMK-034',
  'Current Product Price Display',
  indexContent.includes('current_price')
    && indexContent.includes(".lte('effdate'")
    && indexContent.includes('const canViewPrices = true;')
    && indexContent.includes('canViewPriceHistory')
    && indexContent.includes('canShowActions')
    && productsContent.includes('Current price')
    && productsContent.includes('id="actionsHeader" class="hidden"')
    && productsContent.includes("classList.toggle('hidden',!state.canShowActions)")
    && productsContent.includes("state.canShowActions?`<td><div class=\"row-actions\">"),
  'Current effective prices or permission-dependent Actions column are missing'
);

assertTest(
  'SMK-029',
  'Product Sidebar Matches Workspace Navigation',
  productsContent.includes('Business Workspace')
    && productsContent.includes('placeholder="Search database..."')
    && productsContent.includes('class="nav-item active" aria-current="page"')
    && /\.nav-section-title\.role-hidden\s*\{\s*display:none !important;\s*\}/.test(productsContent)
    && productsContent.includes('.user-name { overflow:hidden; color:#fff; font-size:13px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }')
    && productsContent.includes('.user-role { color:var(--blue); font-size:11px; }'),
  'Product sidebar branding, search, active destination, or compact user profile differs from the reference'
);

assertTest(
  'SMK-032',
  'Hope Logo Used for Sidebar Branding and Favicon',
  fs.existsSync(path.join(ROOT_DIR, 'public', 'hope-logo.png'))
    && splashContent.includes('<img class="logo-badge" src="/hope-logo.png" alt="Hope, Inc. logo">')
    && [customersContent, departmentsContent, jobsContent, employeesContent, productsContent, dashboardContent, usersContent]
      .every(content => content.includes('<img class="brand-logo-box" src="/hope-logo.png" width="42" height="42" alt="" aria-hidden="true">'))
    && [customersContent, departmentsContent, jobsContent, employeesContent, productsContent, dashboardContent, usersContent, splashContent]
      .every(content => content.includes('<link rel="icon" type="image/png" href="/hope-logo.png">')),
  'The Hope logo should be used by every sidebar and as the favicon on all pages'
);

assertTest(
  'SMK-035',
  'Department List Page, RBAC Guards, and Navigation',
  fs.existsSync(departmentsHtmlPath)
    && indexContent.includes("app.get('/departments', requireAuth, checkPermission('Human Resources', 'can_view_department')")
    && indexContent.includes("app.get('/api/departments', requireAuth, checkPermission('Human Resources', 'can_view_department')")
    && !/\bcan(?:View|Add|Edit|Delete)JobHistory\b/.test(indexContent.slice(
      indexContent.indexOf("app.get('/api/departments'"),
      indexContent.indexOf("app.post('/api/departments'")
    ))
    && indexContent.includes("can_view_department: ['VIEW_DEPARTMENTS', 'can_view_department']")
    && departmentsContent.includes("fetch('/api/departments?'")
    && dashboardContent.includes('href="/departments" class="nav-item"')
    && customersContent.includes('href="/departments" class="nav-item"')
    && productsContent.includes('href="/departments" class="nav-item"')
    && usersContent.includes('href="/departments" class="nav-item"')
    && departmentsContent.includes('href="/departments" class="nav-item active"'),
  'Department page, HR View permission guard, API route, or sidebar navigation is missing'
);

assertTest(
  'SMK-036',
  'Department CRUD, Uniqueness Validation, and Soft Delete/Restore',
  indexContent.includes("app.post('/api/departments', requireAuth, checkPermission('Human Resources', 'can_add_department')")
    && indexContent.includes("app.put('/api/departments/:deptcode', requireAuth, checkPermission('Human Resources', 'can_edit_department')")
    && indexContent.includes("app.delete('/api/departments/:deptcode', requireAuth, checkPermission('Human Resources', 'can_delete_department')")
    && indexContent.includes("app.patch('/api/departments/:deptcode/restore', requireAuth, checkPermission('Human Resources', 'can_delete_department')")
    && indexContent.includes('function validateDepartmentPayload(payload)')
    && indexContent.includes('function validateDepartmentDetails(payload)')
    && indexContent.includes(".from('department')")
    && indexContent.includes(".from('jobhistory')")
    && departmentsContent.includes('id="departmentModal"')
    && departmentsContent.includes('id="deptcodeInput"')
    && departmentsContent.includes('id="deptnameInput"')
    && departmentsContent.includes('data-edit-department')
    && departmentsContent.includes('data-delete-department')
    && departmentsContent.includes('data-restore-department'),
  'Department CRUD endpoints, uniqueness validation, soft delete/restore, or modal form controls are missing'
);

assertTest(
  'SMK-037',
  'Job List Page, RBAC Guards, and Navigation',
  fs.existsSync(jobsHtmlPath)
    && indexContent.includes("app.get('/jobs', requireAuth, checkPermission('Human Resources', 'can_view_job')")
    && indexContent.includes("app.get('/api/jobs', requireAuth, checkPermission('Human Resources', 'can_view_job')")
    && !/\bcan(?:View|Add|Edit|Delete)JobHistory\b/.test(indexContent.slice(
      indexContent.indexOf("app.get('/api/jobs'"),
      indexContent.indexOf("app.post('/api/jobs'")
    ))
    && indexContent.includes("can_view_job: ['VIEW_JOBS', 'can_view_job']")
    && jobsContent.includes("fetch('/api/jobs?'")
    && dashboardContent.includes('href="/jobs" class="nav-item"')
    && customersContent.includes('href="/jobs" class="nav-item"')
    && productsContent.includes('href="/jobs" class="nav-item"')
    && departmentsContent.includes('href="/jobs" class="nav-item"')
    && usersContent.includes('href="/jobs" class="nav-item"')
    && jobsContent.includes('href="/jobs" class="nav-item active"'),
  'Job page, HR View permission guard, API route, or sidebar navigation is missing'
);

assertTest(
  'SMK-038',
  'Job CRUD, Validation, and Soft Delete/Restore',
  indexContent.includes("app.post('/api/jobs', requireAuth, checkPermission('Human Resources', 'can_add_job')")
    && indexContent.includes("app.put('/api/jobs/:jobcode', requireAuth, checkPermission('Human Resources', 'can_edit_job')")
    && indexContent.includes("app.delete('/api/jobs/:jobcode', requireAuth, checkPermission('Human Resources', 'can_delete_job')")
    && indexContent.includes("app.patch('/api/jobs/:jobcode/restore', requireAuth, checkPermission('Human Resources', 'can_delete_job')")
    && indexContent.includes('function validateJobPayload(payload)')
    && indexContent.includes('function validateJobDetails(payload)')
    && indexContent.includes(".from('job')")
    && jobsContent.includes('id="jobModal"')
    && jobsContent.includes('id="jobcodeInput"')
    && jobsContent.includes('id="jobdescInput"')
    && jobsContent.includes('data-edit-job')
    && jobsContent.includes('data-delete-job')
    && jobsContent.includes('data-restore-job'),
  'Job CRUD endpoints, validation, soft delete/restore, or modal form controls are missing'
);

assertTest(
  'SMK-039',
  'Employee List Page, RBAC Guards, and Navigation',
  fs.existsSync(employeesHtmlPath)
    && indexContent.includes("app.get('/employees', requireAuth, checkPermission('Human Resources', 'can_view_employee')")
    && indexContent.includes("app.get('/api/employees', requireAuth, checkPermission('Human Resources', 'can_view_employee')")
    && indexContent.includes("can_view_employee: ['VIEW_EMPLOYEES', 'can_view_employee']")
    && employeesContent.includes("fetch('/api/employees?'")
    && dashboardContent.includes('href="/employees" class="nav-item"')
    && dashboardContent.includes('href="/employees" class="module-tile"')
    && customersContent.includes('href="/employees" class="nav-item"')
    && productsContent.includes('href="/employees" class="nav-item"')
    && departmentsContent.includes('href="/employees" class="nav-item"')
    && jobsContent.includes('href="/employees" class="nav-item"')
    && usersContent.includes('href="/employees" class="nav-item"')
    && employeesContent.includes('href="/employees" class="nav-item active"'),
  'Employee page, HR View permission guard, API route, or sidebar navigation is missing'
);

assertTest(
  'SMK-040',
  'Employee Search, Department Filter, Sort, and Pagination',
  employeesContent.includes('id="searchInput"')
    && employeesContent.includes('id="departmentFilter"')
    && employeesContent.includes('id="statusFilter"')
    && employeesContent.includes('data-sort="empno"')
    && employeesContent.includes('data-sort="lastname"')
    && employeesContent.includes('data-sort="deptname"')
    && employeesContent.includes('id="pageControls"')
    && employeesContent.includes('id="pageSizeSelect"')
    && indexContent.includes(".from('vw_employee_current_assignment')")
    && indexContent.includes("query.eq('deptcode', deptcode)")
    && indexContent.includes('.range(from, to)'),
  'Employee directory search, department filter, sorting, pagination, or view query is missing'
);

assertTest(
  'SMK-041',
  'Employee Create and Edit Form, Validation, and RBAC',
  indexContent.includes("app.post('/api/employees', requireAuth, checkPermission('Human Resources', 'can_add_employee')")
    && indexContent.includes("app.put('/api/employees/:empno', requireAuth, checkPermission('Human Resources', 'can_edit_employee')")
    && indexContent.includes('function validateEmployeeCreatePayload(payload)')
    && indexContent.includes('function validateEmployeeDetails(payload)')
    && indexContent.includes(".from('employee')")
    && indexContent.includes(".from('jobhistory')")
    && employeesContent.includes('id="employeeModal"')
    && employeesContent.includes('id="empnoInput"')
    && employeesContent.includes('id="empDeptInput"')
    && employeesContent.includes('id="empJobInput"')
    && employeesContent.includes('data-edit-employee'),
  'Employee create/edit endpoints, initial assignment, validation, or modal form controls are missing'
);

assertTest(
  'SMK-042',
  'Employee Soft Delete/Restore and Separation Date',
  indexContent.includes("app.delete('/api/employees/:empno', requireAuth, checkPermission('Human Resources', 'can_delete_employee')")
    && indexContent.includes("app.patch('/api/employees/:empno/restore', requireAuth, checkPermission('Human Resources', 'can_delete_employee')")
    && indexContent.includes('.update({ is_deleted: true, sepdate })')
    && indexContent.includes('.update({ is_deleted: false, sepdate: null })')
    && employeesContent.includes('data-delete-employee')
    && employeesContent.includes('data-restore-employee'),
  'Employee soft delete/restore endpoints, separation date handling, or UI buttons are missing'
);

assertTest(
  'SMK-043',
  'Job History CRUD, Validation, and Per-Action RBAC',
  indexContent.includes("'/api/employees/:empno/job-history'")
    && indexContent.includes("'/api/employees/:empno/job-history/:effdate'")
    && indexContent.includes("requireHrAction('can_add_job_history')")
    && indexContent.includes("requireHrAction('can_edit_job_history')")
    && indexContent.includes("requireHrAction('can_delete_job_history')")
    && indexContent.includes("'/api/employees/:empno/job-history/:effdate/restore'")
    && indexContent.includes(".update({ is_deleted: false })")
    && indexContent.includes(".eq('is_deleted', true)")
    && indexContent.includes('is_deleted: row.is_deleted')
    && indexContent.includes('function requireJobHistoryAccess')
    && indexContent.includes('function validateJobHistoryPayload(payload, employee)')
    && indexContent.includes("change_type: 'Hire'")
    && employeesContent.includes('id="jhChangeTypeInput"')
    && employeesContent.includes('<th>Type</th>')
    && employeesContent.includes('id="jobHistoryModal"')
    && employeesContent.includes('id="jobHistoryForm"')
    && employeesContent.includes('data-view-job-history')
    && employeesContent.includes('data-edit-job-history')
    && employeesContent.includes('data-delete-job-history')
    && employeesContent.includes('data-restore-job-history')
    && employeesContent.includes('No active job history records found.')
    && employeesContent.includes('<th>Status</th>'),
  'Job history CRUD endpoints, per-action RBAC, validation, or modal controls are missing'
);

assertTest(
  'SMK-044',
  'Employee Profile and Chronological Job Timeline',
  employeesContent.includes('id="employeeProfileDetails"')
    && employeesContent.includes('id="employeeJobTimeline"')
    && employeesContent.includes('id="jobTimelineDropdown"')
    && employeesContent.includes('class="job-timeline-summary"')
    && employeesContent.includes('<details')
    && employeesContent.includes('class="job-timeline"')
    && employeesContent.includes('class="timeline-entry"')
    && employeesContent.includes('Employee Profile')
    && employeesContent.includes('data-view-job-history')
    && indexContent.includes(".select('empno, firstname, lastname, gender, birthdate, hiredate, sepdate')")
    && indexContent.includes('.order(\'effdate\', { ascending: false })'),
  'Employee profile details or chronological job timeline UI is missing'
);

assertTest(
  'SMK-055',
  'Job History Salary Visibility and Initial Assignment RBAC',
  indexContent.includes('function canViewJobHistorySalary(req)')
    && indexContent.includes("...(canViewJobHistorySalary(req) ? ['salary'] : [])")
    && indexContent.includes('...(canViewJobHistorySalary(req) ? { salary: row.salary } : {})')
    && indexContent.includes("requireHrAction('can_add_job_history'), async (req, res) =>")
    && employeesContent.includes('canViewJobHistorySalary: false')
    && employeesContent.includes('classList.toggle(\'hidden\', !state.canViewJobHistorySalary)')
    && employeesContent.includes('state.canViewJobHistorySalary ?')
    && employeesContent.includes('entry?.salary == null ? \'\' : String(entry.salary)'),
  'Salary visibility is not restricted to administrators/managers or initial job history creation is not permission-gated'
);

const salesHtmlPath = path.join(ROOT_DIR, 'public', 'sales.html');
const salesContent = fs.existsSync(salesHtmlPath)
  ? fs.readFileSync(salesHtmlPath, 'utf8')
  : '';
assertTest(
  'SMK-045',
  'Sales List Search and Module-Based Visibility',
  fs.existsSync(salesHtmlPath)
    && salesContent.includes('id="searchInput"')
    && salesContent.includes('<th>Sale Date</th>')
    && salesContent.includes('<th>Customer</th>')
    && salesContent.includes('<th>Salesperson</th>')
    && salesContent.includes('<th class="numeric">Total Amount</th>')
    && indexContent.includes("app.get('/sales', requireAuth, checkPermission('Sales', 'can_view_sale_details')")
    && indexContent.includes("app.get('/api/sales', requireAuth, checkPermission('Sales', 'can_view_sale_details')")
    && indexContent.includes("const isModuleViewPermission = permissionKey.startsWith('can_view_');")
    && indexContent.includes('can_read: isEnabled')
    && indexContent.includes(".or(`firstname.ilike.%${escaped}%,lastname.ilike.%${escaped}%`)")
    && indexContent.includes("searchConditions.push(`empno.in.(${matchingEmpNos.join(',')})`)")
    && [dashboardContent, customersContent, departmentsContent, employeesContent, jobsContent, productsContent, usersContent]
      .every(content => content.includes('href="/sales" class="nav-item"'))
    && !usersContent.includes("{ key: 'can_view_sale_details', label: 'View Sale' }"),
  'Sales list/search or module-based visibility is missing, or the redundant View Sale checkbox remains'
);

assertTest(
  'SMK-046',
  'New Sale Header, Auto-Numbering, Dropdowns, and Add Permission',
  salesContent.includes('id="newSaleBtn"')
    && salesContent.includes('id="newSaleModal"')
    && salesContent.includes('Transaction Number (Auto-assigned)')
    && salesContent.includes('id="transNoInput" readonly')
    && salesContent.includes('id="customerSelect"')
    && salesContent.includes('id="salespersonSelect"')
    && salesContent.includes('function formatLocalDate(date)')
    && salesContent.includes('/api/sales/form-options?')
    && salesContent.includes("fetch('/api/sales'")
    && indexContent.includes('async function getNextSalesTransNo()')
    && indexContent.includes("app.get('/api/sales/form-options', requireAuth, checkPermission('Sales', 'can_add_sale')")
    && indexContent.includes("app.post('/api/sales', requireAuth, checkPermission('Sales', 'can_add_sale')")
    && indexContent.includes(".is('sepdate', null)")
    && !indexContent.slice(
      indexContent.indexOf("app.get('/api/sales'"),
      indexContent.indexOf("app.post('/api/sales'")
    ).includes('salesRights?.can_create'),
  'New Sale modal, transaction number generation, customer/salesperson selectors, or Add permission is missing'
);

assertTest(
  'SMK-049',
  'New Sale Modal Includes Dated-Priced Line Items',
  salesContent.includes('id="newSaleItemsBody"')
    && salesContent.includes('id="newSaleProductSelect"')
    && salesContent.includes('id="newSaleQuantity"')
    && salesContent.includes('newSaleQuantity" type="number" min="1" step="1"')
    && salesContent.includes('newDetailQuantity" type="number" min="1" step="1"')
    && salesContent.includes('data-quantity-step="1"')
    && salesContent.includes('data-quantity-step="-1"')
    && salesContent.includes('Number(button.dataset.quantityStep)')
    && salesContent.includes('id="newSaleTotal"')
    && salesContent.includes('function formatQuantity(quantity)')
    && salesContent.includes('[hidden] { display: none !important; }')
    && salesContent.includes('id="saleDetailPermissionNotice"')
    && salesContent.includes('id="noSaleProductsNotice"')
    && salesContent.includes('newSaleItems.map(item => ({ prodcode: item.prodcode, quantity: item.quantity }))')
    && indexContent.includes('function getActiveProductsPricedAsOf(salesdate)')
    && indexContent.includes('canAddSaleDetail ? getActiveProductsPricedAsOf(salesdate) : []')
    && indexContent.includes('const detailPayloads = Array.isArray(req.body?.details) ? req.body.details : [];')
    && indexContent.includes('.insert(details.map(detail => ({ transno, ...detail, is_deleted: false })))'),
  'New sale modal does not collect dated-price line items or create them with the transaction'
);

assertTest(
  'SMK-050',
  'Sales Detail Access Respects Admin Roles and User Rights',
  indexContent.includes("return name.includes('super') || name.includes('system admin') || name.includes('sysadmin');")
    && indexContent.includes("return name.includes('manager') || (name.includes('admin') && !name.includes('super'));")
    && indexContent.includes('if (isSuperadminRole(roleName) || isManagerRole(roleName)) return true;')
    && indexContent.includes('const moduleEnabled = moduleRights?.enabled === true || moduleRights?.can_read === true;')
    && indexContent.includes("moduleRights?.granular_permission?.[permissionKey] === true")
    && indexContent.includes("checkPermission('Sales', 'can_add_sale_detail')")
    && indexContent.includes("checkPermission('Sales', 'can_edit_sale_detail')")
    && indexContent.includes("checkPermission('Sales', 'can_delete_sale_detail')")
    && indexContent.includes('if (detailPayloads.length > 0 && !hasModuleActionPermission(req, \'Sales\', \'can_add_sale_detail\'))'),
  'Admin role bypass or per-action sale detail permission checks are missing'
);

const salesDetailDeletePermissionPosition = indexContent.indexOf("checkPermission('Sales', 'can_delete_sale_detail')");
const salesDetailDeleteRouteStart = indexContent.lastIndexOf('app.delete(', salesDetailDeletePermissionPosition);
const salesDetailDeleteRouteEnd = indexContent.indexOf('async function getNextPaymentOrNo()', salesDetailDeleteRouteStart);
assertTest(
  'SMK-048',
  'Sale Detail CRUD, Point-in-Time Pricing, and Soft Delete',
  salesContent.includes('id="saleDetailsModal"')
    && salesContent.includes('id="newSaleDetailForm"')
    && salesContent.includes('data-save-detail')
    && salesContent.includes('data-delete-detail')
    && salesContent.includes('saleDetailsGrandTotal')
    && indexContent.includes('function validateSalesDetailPayload(payload)')
    && indexContent.includes('Quantity must be a whole number greater than zero.')
    && indexContent.includes("'/api/sales/:transno/details'")
    && indexContent.includes("'/api/sales/:transno/details/:prodcode'")
    && indexContent.includes(".lte('effdate', salesdate)")
    && salesDetailDeleteRouteStart >= 0
    && salesDetailDeleteRouteEnd > salesDetailDeleteRouteStart
    && indexContent.slice(salesDetailDeleteRouteStart, salesDetailDeleteRouteEnd).includes(".update({ is_deleted: true })")
    && /prodcode:\s*validated\.value\.prodcode,\s*quantity:\s*validated\.value\.quantity/.test(indexContent)
    && indexContent.includes('This product is already on the sale.'),
  'Sale detail editor, validation, price-as-of-sale-date lookup, granular API routes, soft delete, or product/quantity update is missing'
);

const salesDeleteRoutePath = indexContent.indexOf("'/api/sales/:transno',");
const salesDeleteRouteStart = indexContent.lastIndexOf('app.delete(', salesDeleteRoutePath);
const salesRestoreRoutePath = indexContent.indexOf("'/api/sales/:transno/restore',");
const salesRestoreRouteStart = indexContent.lastIndexOf('app.patch(', salesRestoreRoutePath);
const salesRestoreRouteEnd = indexContent.indexOf('function normalizeDepartmentCode', salesRestoreRouteStart);
assertTest(
  'SMK-058',
  'Sales Soft Delete, Restore, Audit Stamp, and Delete Rights',
  salesDeleteRouteStart >= 0
    && salesRestoreRouteStart > salesDeleteRouteStart
    && salesRestoreRouteEnd > salesRestoreRouteStart
    && indexContent.slice(salesDeleteRouteStart, salesRestoreRouteStart).includes("checkPermission('Sales', 'can_delete_sale')")
    && indexContent.slice(salesDeleteRouteStart, salesRestoreRouteStart).includes(".update({ is_deleted: true })")
    && indexContent.slice(salesDeleteRouteStart, salesRestoreRouteStart).includes(".select('transno, is_deleted, stamp')")
    && indexContent.slice(salesDeleteRouteStart, salesRestoreRouteStart).includes(".from('salesdetail')")
    && indexContent.slice(salesDeleteRouteStart, salesRestoreRouteStart).includes(".from('payment')")
    && indexContent.slice(salesRestoreRouteStart, salesRestoreRouteEnd).includes("checkPermission('Sales', 'can_delete_sale')")
    && indexContent.slice(salesRestoreRouteStart, salesRestoreRouteEnd).includes(".update({ is_deleted: false })")
    && indexContent.slice(salesRestoreRouteStart, salesRestoreRouteEnd).includes(".select('transno, is_deleted, stamp')")
    && salesContent.includes('id="showDeletedSales"')
    && salesContent.includes('data-sale-delete')
    && salesContent.includes('data-sale-restore')
    && salesContent.includes('sale.stamp')
    && salesContent.includes('.sales-row-actions { display: flex;')
    && salesContent.includes('.archive-toggle input[type="checkbox"]')
    && salesContent.includes("option.disabled = state.showDeleted && ['custname', 'total_amount'].includes(option.value)")
    && indexContent.slice(indexContent.lastIndexOf('app.get(', indexContent.indexOf("'/api/sales',")), salesDeleteRouteStart)
      .includes('Deleted sales can only be sorted by transaction number or sale date.')
    && indexContent.includes("checkPermission('Sales', 'can_delete_sale_detail')"),
  'Sales delete/restore APIs, status and stamp display, child-record checks, or separate delete rights are missing'
);

const paymentSchemaMigrationPath = path.join(
  ROOT_DIR,
  'supabase',
  'migrations',
  '20261210041230_s4_dba_09_payment_method_overpayment_guard.sql'
);
const paymentSchemaMigration = fs.existsSync(paymentSchemaMigrationPath)
  ? fs.readFileSync(paymentSchemaMigrationPath, 'utf8')
  : '';
assertTest(
  'SMK-053',
  'Payment Recording Modal, Balance Validation, and Payment Add Permission',
  salesContent.includes('id="paymentModal"')
    && salesContent.includes('id="paymentDateInput"')
    && salesContent.includes('id="paymentAmountInput" type="number" min="0.01" step="0.01"')
    && salesContent.includes('id="paymentMethodInput"')
    && salesContent.includes('/api/sales/${encodeURIComponent(transno)}/payments')
    && indexContent.includes("'/api/sales/:transno/payments'")
    && indexContent.includes("checkPermission('Reports', 'can_add_payment')")
    && indexContent.includes("can_add_payment: ['CREATE_PAYMENT', 'can_add_payment']")
    && indexContent.includes('Payment amount must be greater than zero and have at most two decimal places.')
    && indexContent.includes("amount > balanceDue")
    && indexContent.includes("from('v_payment_balance')")
    && paymentSchemaMigration.includes('ADD COLUMN IF NOT EXISTS payment_method')
    && paymentSchemaMigration.includes('trg_validate_payment_overpayment'),
  'Payment modal, payment API, balance validation, Payment - Add permission, or DBA schema prerequisite is missing'
);

assertTest(
  'SMK-057',
  'Live Outstanding Balances by Transaction and Customer',
  indexContent.includes("'/api/sales/balances'")
    && indexContent.includes(".from('v_payment_balance')")
    && indexContent.includes(".from('v_report_customer_master')")
    && indexContent.includes(".gt('balance_due', 0)")
    && indexContent.includes(".gt('outstanding_balance', 0)")
    && indexContent.includes('loadAllRows')
    && indexContent.includes('Math.round(Number(transaction.balance_due || 0) * 100)')
    && indexContent.includes('openTransactionCount: transactions.length')
    && indexContent.includes("partialCount: transactions.filter(transaction => transaction.payment_status === 'PARTIAL').length")
    && salesContent.includes('id="balanceView"')
    && salesContent.includes('id="balanceTransactionsBody"')
    && salesContent.includes('id="balanceCustomersBody"')
    && salesContent.includes('class="balance-transaction-table"')
    && salesContent.includes('class="balance-customer-table"')
    && salesContent.includes("fetch('/api/sales/balances')")
    && salesContent.includes("if (balanceState.loaded) refreshes.push(loadBalanceView())")
    && salesContent.includes('grid-template-columns: minmax(0, 1fr);')
    && salesContent.includes('.balance-transaction-table th:nth-child(8) { width: 9%; }'),
  'Balance API, customer/transaction tables, payment refresh, or responsive layout is missing'
);

const sidebarPageContents = [
  dashboardContent,
  customersContent,
  departmentsContent,
  employeesContent,
  jobsContent,
  productsContent,
  salesContent,
  usersContent,
  fs.readFileSync(path.join(ROOT_DIR, 'public', 'reports.html'), 'utf8')
];
const sidebarSectionScriptBodies = sidebarPageContents.map(content =>
  content.match(/<script id="sidebarSectionVisibility">([\s\S]*?)<\/script>/)?.[1] || ''
);
const normalizeScript = script => script.split(/\r?\n/).map(line => line.trim()).join('\n').trim();
const sidebarSectionsContent = sidebarSectionScriptBodies[0] || '';
assertTest(
  'SMK-047',
  'Sidebar Section Headings Follow Visible Navigation',
  sidebarPageContents.every((content, index) =>
    Boolean(sidebarSectionScriptBodies[index])
    && !content.includes('src="/sidebar-sections.js"')
    && !content.includes('nav-section-title role-admin-only'))
    && sidebarSectionScriptBodies.every(script =>
      normalizeScript(script) === normalizeScript(sidebarSectionsContent))
    && sidebarSectionsContent.includes("section.classList.toggle('role-hidden', !hasVisibleItem)")
    && sidebarSectionsContent.includes("item.closest('[hidden], .role-hidden, .search-hidden, .ss-hidden')")
    && sidebarSectionsContent.includes('new MutationObserver(updateSidebarSectionHeadings)'),
  'Sidebar section headings should stay visible for users with visible links and hide only when all links are hidden'
);

const allToastPages = [
  salesContent,
  productsContent,
  customersContent,
  fs.readFileSync(path.join(ROOT_DIR, 'public', 'departments.html'), 'utf8'),
  fs.readFileSync(path.join(ROOT_DIR, 'public', 'employees.html'), 'utf8'),
  fs.readFileSync(path.join(ROOT_DIR, 'public', 'jobs.html'), 'utf8'),
  usersContent,
  dashboardContent,
  splashContent,
  fs.readFileSync(path.join(ROOT_DIR, 'public', 'reports.html'), 'utf8')
];
assertTest(
  'SMK-051',
  'All Tabs Use the Green Success and Red Removal Toast Style',
  allToastPages.every(content =>
    content.includes('.app-toast')
    && content.includes('.app-toast-error')
    && content.includes('.app-toast.show')
    && /color:\s*#5effa2/i.test(content)
    && /color:\s*#ff6b6b/i.test(content)
    && !content.includes('toast.css')
    && !content.includes('toast.js')
  )
    && salesContent.includes('.app-toast.app-toast-error { background:rgba(4,15,24,.95);')
    && customersContent.includes("'Customer deleted successfully.', 'error'")
    && productsContent.includes("restore?'success':'error'")
    && productsContent.includes("showToast(data.message||'Price deleted successfully.','error')")
    && fs.readFileSync(path.join(ROOT_DIR, 'public', 'departments.html'), 'utf8').includes("restore ? 'success' : 'error'")
    && fs.readFileSync(path.join(ROOT_DIR, 'public', 'jobs.html'), 'utf8').includes("restore ? 'success' : 'error'")
    && fs.readFileSync(path.join(ROOT_DIR, 'public', 'employees.html'), 'utf8').includes("restore ? 'success' : 'error'")
    && salesContent.includes("method === 'DELETE' ? 'error' : 'success'")
    && usersContent.includes("User deleted successfully.', 'error'")
    && usersContent.includes("User rejected.', 'error'"),
  'Toast appearance, red deletion/removal states, or in-page-only assets are inconsistent across app tabs'
);

assertTest(
  'SMK-052',
  'New Products Can Start with an Effective-Today Price',
  productsContent.includes('id="initialPriceField"')
    && productsContent.includes('id="initialUnitPriceInput" name="initialUnitPrice" type="number"')
    && productsContent.includes("Boolean(product)||!state.canAddPrice")
    && productsContent.includes('const initialUnitPrice=initialUnitPriceInput.value.trim();')
    && productsContent.includes('today.getFullYear()')
    && productsContent.includes('JSON.stringify({effdate,unitprice:initialUnitPrice})')
    && productsContent.includes('/prices')
    && productsContent.includes('initial price could not be saved')
    && productsContent.includes('created with initial price history.')
    && indexContent.includes("requireProductAction('can_add_price')"),
  'Product creation should optionally add an initial price history record using the existing permission-checked endpoint'
);

const reportsHtmlPath = path.join(ROOT_DIR, 'public', 'reports.html');
const reportsContent = fs.existsSync(reportsHtmlPath)
  ? fs.readFileSync(reportsHtmlPath, 'utf8')
  : '';
assertTest(
  'SMK-054',
  'Reports Part 1, Per-Report Rights, and Print Layout',
  fs.existsSync(reportsHtmlPath)
    && reportsContent.includes('Product Master List')
    && reportsContent.includes('Active Employees')
    && reportsContent.includes('All Employees')
    && reportsContent.includes('Employee Job History')
    && reportsContent.includes('Print / Save as PDF')
    && reportsContent.includes("fetch('/api/reports/permissions')")
    && usersContent.includes("{ key: 'can_view_product_master_list', label: 'Product Master List' }")
    && usersContent.includes("{ key: 'can_view_active_employees', label: 'Active Employees' }")
    && usersContent.includes("{ key: 'can_view_all_employees', label: 'All Employees' }")
    && usersContent.includes("{ key: 'can_view_employee_job_history', label: 'Employee Job History' }")
    && indexContent.includes("checkPermission('Reports', 'can_view_product_master_list')")
    && indexContent.includes("employeeReportRoute(true, 'can_view_active_employees', 'Active Employees')")
    && indexContent.includes("employeeReportRoute(false, 'can_view_all_employees', 'All Employees')")
    && indexContent.includes("checkPermission('Reports', 'can_view_employee_job_history')")
    && indexContent.includes('const strictReportView = normalizedModule === \'Reports\' && isModuleViewPermission;')
    && indexContent.includes('const hasReportsModuleAccess = reportsRights?.enabled === true || reportsRights?.can_read === true;')
    && indexContent.includes("supabase.rpc('rpt_employees'")
    && indexContent.includes("supabase.rpc('rpt_employee_job_history'")
    && indexContent.includes("from('v_report_product_master')")
    && indexContent.includes("const { current_salary, ...safeRecord } = record;")
    && indexContent.includes("const { salary, ...safeRecord } = record;")
    && [dashboardContent, customersContent, departmentsContent, employeesContent, jobsContent, productsContent, salesContent, usersContent]
      .every(content => content.includes('href="/reports" class="nav-item"')),
  'Reports page, report-specific rights, protected data routes, print/PDF controls, or salary visibility guard is missing'
);

assertTest(
  'SMK-056',
  'Reports Part 2 Top Rankings, Date Range, Top N, and Per-Report Rights',
  reportsContent.includes('Top Customers')
    && reportsContent.includes('Top Products')
    && reportsContent.includes('Top Sales')
    && reportsContent.includes('id="startDateInput"')
    && reportsContent.includes('id="endDateInput"')
    && reportsContent.includes('id="topNInput"')
    && usersContent.includes("{ key: 'can_view_top_customers', label: 'Top Customers' }")
    && usersContent.includes("{ key: 'can_view_top_products', label: 'Top Products' }")
    && usersContent.includes("{ key: 'can_view_top_sales', label: 'Top Sales' }")
    && indexContent.includes("'can_view_top_customers'")
    && indexContent.includes("'can_view_top_products'")
    && indexContent.includes("'can_view_top_sales'")
    && indexContent.includes("'rpt_top_customers'")
    && indexContent.includes("'rpt_top_products'")
    && indexContent.includes("'rpt_top_sales'")
    && indexContent.includes("p_start_date")
    && indexContent.includes("p_end_date")
    && indexContent.includes("p_top_n"),
  'Top Customer/Product/Sales report tabs, range/Top N controls, rights, or RPC routes are missing'
);

const auditLogHtmlPath = path.join(ROOT_DIR, 'public', 'audit-log.html');
const auditLogContent = fs.existsSync(auditLogHtmlPath)
  ? fs.readFileSync(auditLogHtmlPath, 'utf8')
  : '';
const sidebarPermissionPages = [
  'dashboard.html', 'sales.html', 'products.html', 'customers.html', 'reports.html',
  'employees.html', 'departments.html', 'jobs.html', 'users.html', 'audit-log.html'
];
assertTest(
  'SMK-060',
  'Human Resources Sidebar Requires Module Access',
  !fs.existsSync(path.join(ROOT_DIR, 'public', 'sidebar-permissions.js'))
    && indexContent.includes('moduleAccess: {')
    && indexContent.includes("rightsMap['Human Resources']")
    && indexContent.includes('humanResourcesRights?.can_read === true')
    && sidebarPermissionPages.every(page => {
      const pageContent = fs.readFileSync(path.join(ROOT_DIR, 'public', page), 'utf8');
      return pageContent.includes('id="humanResourcesNavGroup"')
        && /id="humanResourcesNavGroup"[^>]*hidden/.test(pageContent)
        && pageContent.includes('.nav-group[hidden]')
        && !pageContent.includes('sidebar-permissions.js')
        && pageContent.includes("fetch('/api/auth/me')")
        && pageContent.includes("fetch('/api/auth/me/rights')")
        && pageContent.includes('isSuperadmin || isAdminOrManager')
        && pageContent.includes('humanResourcesNavGroup.hidden = false')
        && pageContent.includes('data.moduleAccess?.humanResources !== true');
    }),
  'Inline sidebar logic should retain admin access and require the HR module checkbox for other users'
);
const logoutConfirmationPages = [
  'dashboard.html', 'sales.html', 'products.html', 'customers.html', 'reports.html',
  'employees.html', 'departments.html', 'jobs.html', 'users.html', 'audit-log.html'
];
assertTest(
  'SMK-061',
  'Logout Requires User Confirmation',
  logoutConfirmationPages.every(page => {
    const pageContent = fs.readFileSync(path.join(ROOT_DIR, 'public', page), 'utf8');
    return pageContent.includes('<dialog id="logoutConfirmDialog"')
      && pageContent.includes('top:50%; left:50%; transform:translate(-50%,-50%)')
      && pageContent.includes('method="dialog"')
      && pageContent.includes('value="cancel">Cancel</button>')
      && pageContent.includes('id="confirmLogoutBtn">Log out</button>')
      && pageContent.includes('logoutDialog.showModal()')
      && pageContent.includes("getElementById('confirmLogoutBtn').addEventListener('click'")
      && pageContent.includes("fetch('/api/auth/logout'");
  }),
  'Every signed-in page should confirm before sending the logout request'
);
assertTest(
  'SMK-059',
  'Superadmin Audit Log Viewer and Filtered Query',
  fs.existsSync(auditLogHtmlPath)
    && auditLogContent.includes('id="auditTableFilter"')
    && auditLogContent.includes('id="auditActionFilter"')
    && auditLogContent.includes('id="auditActorFilter"')
    && auditLogContent.includes('id="auditStartDate"')
    && auditLogContent.includes('id="auditEndDate"')
    && ['/sales', '/products', '/customers', '/reports', '/employees', '/departments', '/jobs', '/users']
      .every(href => auditLogContent.includes(`href="${href}"`))
    && [
      'dashboard.html', 'sales.html', 'products.html', 'customers.html', 'reports.html',
      'employees.html', 'departments.html', 'jobs.html', 'users.html', 'audit-log.html'
    ].every(page => {
      const pagePath = path.join(ROOT_DIR, 'public', page);
      const pageContent = fs.existsSync(pagePath) ? fs.readFileSync(pagePath, 'utf8') : '';
      return pageContent.includes('href="/audit-log"')
        && pageContent.includes('role-superadmin-only role-hidden')
        && pageContent.includes("['superadmin', 'super admin', 'system admin', 'system administrator', 'sysadmin']")
        && pageContent.includes("classList.toggle('role-hidden', !canViewAuditLog)");
    })
    && auditLogContent.includes('old_values')
    && auditLogContent.includes('new_values')
    && auditLogContent.includes("fetch(`/api/audit-log?${params.toString()}`)")
    && indexContent.includes("app.get('/audit-log.html', requireAuth, requireSuperadmin")
    && indexContent.includes("app.get('/audit-log', requireAuth, requireSuperadmin")
    && indexContent.includes("app.get('/api/audit-log', requireAuth, requireSuperadmin")
    && indexContent.includes("supabaseAdmin.rpc('query_audit_log'")
    && indexContent.includes("['ADD', 'EDIT', 'DELETE', 'RESTORE']")
    && indexContent.includes("requester.role?.role_name")
    && indexContent.includes("Forbidden: Superadmin access is required."),
  'Audit viewer, required filters, secure routes, or filtered audit query is missing'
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
