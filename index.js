const express = require("express");
const path = require("path");
const supabase = require("./src/config/supabaseClient");
const cookieSession = require("cookie-session");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");
const nodemailer = require("nodemailer");

function isValidServiceKey(key) {
  return typeof key === 'string'
    && (key.startsWith('ey') || key.startsWith('sb_secret_'))
    && !key.includes('your-');
}

const supabaseAdmin = (process.env.SUPABASE_SERVICE_ROLE_KEY && isValidServiceKey(process.env.SUPABASE_SERVICE_ROLE_KEY))
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
  : null;

let verificationEmailTransporter = null;
const pendingRegistrations = new Map();

const app = express();
app.use(express.json());
app.set("trust proxy", 1);

if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set.");
}

app.get('/splashindex.html', (req, res) => {
  const queryIndex = req.originalUrl.indexOf('?');
  const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
  res.redirect(308, `/${query}`);
});

// Log incoming requests to terminal for debugging
app.use((req, res, next) => {
  console.log(`[${req.method}] ${req.url}`);
  next();
});

app.use(cookieSession({
  name: "hope_session",
  keys: [process.env.SESSION_SECRET],
  signed: true,
  maxAge: 1000 * 60 * 60 * 24,
  cookie: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax"
  }
}));

app.get('/customers.html', requireAuth, checkPermission('Customer', 'can_view_customer'), (req, res) =>
  res.redirect(308, '/customers')
);
app.get('/products.html', requireAuth, (req, res) =>
  res.redirect(308, '/products')
);
app.get('/departments.html', requireAuth, checkPermission('Human Resources', 'can_view_department'), (req, res) =>
  res.redirect(308, '/departments')
);
app.get('/jobs.html', requireAuth, checkPermission('Human Resources', 'can_view_job'), (req, res) =>
  res.redirect(308, '/jobs')
);
app.get('/employees.html', requireAuth, checkPermission('Human Resources', 'can_view_employee'), (req, res) =>
  res.redirect(308, '/employees')
);
app.get('/sales.html', requireAuth, checkPermission('Sales', 'can_view_sale_details'), (req, res) =>
  res.redirect(308, '/sales')
);
app.get('/reports.html', requireAuth, checkAnyReportPermission(), (req, res) =>
  res.redirect(308, '/reports')
);
app.get('/audit-log.html', requireAuth, requireSuperadmin, (req, res) =>
  res.redirect(308, '/audit-log')
);

// Serve static frontend files from 'public'
app.use(express.static(path.join(__dirname, "public"), { maxAge: '5m', etag: true }));

// Middleware to check if user is authenticated
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ message: "Unauthorized access." });
  }
  next();
}

const PERMISSION_MODULE_ALIASES = {
  Customer: ['Customer', 'Customer Management', 'CUST'],
  Product: ['Product', 'Product Management', 'INV'],
  'Human Resources': ['Human Resources', 'HR'],
  Sales: ['Sales'],
  Reports: ['Reports', 'FIN']
};

const ACTION_CODE_MAP = {
  can_view_customer: ['VIEW_CUSTOMERS', 'can_view_customer'],
  can_add_customer: ['CREATE_CUSTOMER', 'can_add_customer'],
  can_edit_customer: ['EDIT_CUSTOMER', 'can_edit_customer'],
  can_delete_customer: ['DELETE_CUSTOMER', 'can_delete_customer'],
  can_view_product: ['VIEW_PRODUCTS', 'can_view_product'],
  can_add_product: ['CREATE_PRODUCT', 'can_add_product'],
  can_edit_product: ['EDIT_PRODUCT', 'can_edit_product'],
  can_delete_product: ['DELETE_PRODUCT', 'can_delete_product'],
  can_read_price_history: ['VIEW_PRICING', 'MANAGE_PRICING', 'can_read_price_history'],
  can_add_price: ['MANAGE_PRICING', 'can_add_price'],
  can_edit_price: ['MANAGE_PRICING', 'can_edit_price'],
  can_delete_price: ['MANAGE_PRICING', 'can_delete_price'],
  can_view_job: ['VIEW_JOBS', 'can_view_job'],
  can_add_job: ['can_add_job'],
  can_edit_job: ['can_edit_job'],
  can_delete_job: ['can_delete_job'],
  can_add_department: ['MANAGE_DEPARTMENTS', 'can_add_department'],
  can_view_department: ['VIEW_DEPARTMENTS', 'can_view_department'],
  can_edit_department: ['can_edit_department'],
  can_delete_department: ['can_delete_department'],
  can_view_employee: ['VIEW_EMPLOYEES', 'can_view_employee'],
  can_add_employee: ['CREATE_EMPLOYEE', 'can_add_employee'],
  can_edit_employee: ['EDIT_EMPLOYEE', 'can_edit_employee'],
  can_delete_employee: ['DELETE_EMPLOYEE', 'can_delete_employee'],
  can_view_job_history: ['VIEW_JOB_HISTORY', 'can_view_job_history'],
  can_add_job_history: ['MANAGE_JOB_HISTORY', 'can_add_job_history'],
  can_edit_job_history: ['can_edit_job_history'],
  can_delete_job_history: ['can_delete_job_history'],
  can_add_sale: ['CREATE_SALE', 'can_add_sale'],
  can_edit_sale: ['EDIT_SALE', 'can_edit_sale'],
  can_delete_sale: ['can_delete_sale'],
  can_view_sale_details: ['VIEW_SALES', 'can_view_sale_details'],
  can_add_sale_detail: ['can_add_sale_detail'],
  can_edit_sale_detail: ['can_edit_sale_detail'],
  can_delete_sale_detail: ['can_delete_sale_detail'],
  can_add_payment: ['CREATE_PAYMENT', 'can_add_payment'],
  can_view_top_customers: ['can_view_top_customers'],
  can_view_product_master_list: ['can_view_product_master_list'],
  can_view_top_products: ['can_view_top_products'],
  can_view_active_employees: ['can_view_active_employees'],
  can_view_all_employees: ['can_view_all_employees'],
  can_view_employee_job_history: ['can_view_employee_job_history'],
  can_view_top_sales: ['VIEW_FIN_REPORTS', 'can_view_top_sales']
};

const REPORT_PERMISSION_KEYS = [
  'can_view_product_master_list',
  'can_view_active_employees',
  'can_view_all_employees',
  'can_view_employee_job_history',
  'can_view_top_customers',
  'can_view_top_products',
  'can_view_top_sales'
];

function hasOtpHashSecret() {
  const secret = process.env.EMAIL_OTP_SECRET || process.env.SESSION_SECRET;
  return typeof secret === 'string' && secret.length >= 32;
}

function getSmtpPort() {
  const port = Number(process.env.SMTP_PORT || 465);
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : null;
}

function hasEmailVerificationConfiguration() {
  return Boolean(
    process.env.SMTP_HOST
    && getSmtpPort()
    && process.env.SMTP_USER
    && process.env.SMTP_PASS
  );
}

function hashEmailVerificationCode(email, code) {
  const secret = process.env.EMAIL_OTP_SECRET || process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('EMAIL_OTP_SECRET or SESSION_SECRET must contain at least 32 characters.');
  }
  return crypto.createHmac('sha256', secret)
    .update(`${email.toLowerCase()}:${code}`)
    .digest('hex');
}

function getVerificationEmailTransporter() {
  if (verificationEmailTransporter) return verificationEmailTransporter;

  const port = getSmtpPort();
  if (!process.env.SMTP_HOST || !port || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS are required.');
  }

  verificationEmailTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS.replace(/\s+/g, '')
    }
  });
  return verificationEmailTransporter;
}

async function sendEmailVerificationCode(email, code) {
  await getVerificationEmailTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Your Hope, Inc. verification code',
    text: `Your verification code is ${code}. It expires in 2 minutes.`,
    html: `<p>Your Hope, Inc. verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p><p>This code expires in 2 minutes. If you did not request it, ignore this email.</p>`
  });
}

async function sendPasswordResetEmail(email, resetLink) {
  const info = await getVerificationEmailTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Reset your Hope, Inc. password',
    text: `Reset your password using this link: ${resetLink}\n\nThis link expires in 1 hour. If you did not request it, ignore this email.`,
    html: `
      <p>We received a request to reset your Hope, Inc. password.</p>
      <p><a href="${resetLink}" style="display:inline-block;padding:12px 20px;background:#FC734D;color:#02070A;text-decoration:none;font-weight:bold;border-radius:6px">Reset password</a></p>
      <p>This link expires in 1 hour.</p>
      <p>If you did not request it, you can ignore this email.</p>
    `
  });
  console.info('Password reset email delivery:', {
    accepted: info.accepted,
    rejected: info.rejected,
    messageId: info.messageId,
    response: info.response
  });
}

async function issueAndSendEmailVerificationCode(userId, email) {
  const code = String(crypto.randomInt(100000, 1000000));
  const { data: issued, error } = await supabaseAdmin.rpc('issue_email_verification_otp', {
    p_user_id: userId,
    p_token_hash: hashEmailVerificationCode(email, code)
  });
  if (error) throw error;
  if (!issued) return false;

  try {
    await sendEmailVerificationCode(email, code);
  } catch (sendError) {
    await supabaseAdmin.rpc('release_email_verification_otp', { p_user_id: userId });
    throw sendError;
  }
  return true;
}

function parseGranularPermissions(value) {
  const permissions = typeof value === 'string' ? JSON.parse(value) : value;
  if (permissions == null) return {};
  if (typeof permissions !== 'object' || Array.isArray(permissions)) {
    throw new Error('Invalid granular permissions data.');
  }
  return permissions;
}

function isMissingPermissionRelation(error) {
  return ['PGRST200', 'PGRST205', '42P01'].includes(error?.code);
}

async function getUserRightsMap(userId) {
  const moduleKeys = ['Customer', 'Product', 'Human Resources', 'Sales', 'Reports'];
  const rightsMap = {};

  moduleKeys.forEach(moduleName => {
    rightsMap[moduleName] = {
      module_name: moduleName,
      enabled: false,
      can_create: false,
      can_read: false,
      can_update: false,
      can_delete: false,
      granular_permission: {}
    };
  });

  const [
    { data: permissions, error: permissionError },
    { data: legacyRights, error: legacyError }
  ] = await Promise.all([
    supabase
      .from('user_permission')
      .select('right_id, is_deleted, rights (right_id, module_id, action_code, is_deleted, module (module_id, module_code, module_name, is_deleted))')
      .eq('user_id', userId),
    supabase
      .from('user_rights')
      .select('*')
      .eq('user_id', userId)
  ]);

  if (permissionError && !isMissingPermissionRelation(permissionError)) throw permissionError;
  if (legacyError && !isMissingPermissionRelation(legacyError)) throw legacyError;

  (permissions || []).forEach(permission => {
    if (permission.is_deleted || !permission.rights || permission.rights.is_deleted) return;

    const right = permission.rights;
    const moduleName = right.module?.module_name || right.module?.module_code;
    const normalizedModuleName = String(moduleName || '').trim().toLowerCase();
    const actionCode = String(right.action_code || '').trim().toLowerCase();
    const matchedModule = moduleKeys.find(key => {
      const aliases = PERMISSION_MODULE_ALIASES[key] || [key];
      return aliases.some(alias => normalizedModuleName.includes(String(alias).trim().toLowerCase()));
    });

    if (!matchedModule) return;

    rightsMap[matchedModule].enabled = true;
    rightsMap[matchedModule].can_read = true;
    Object.entries(ACTION_CODE_MAP).forEach(([permissionKey, codes]) => {
      if (codes.some(code => code.toLowerCase() === actionCode) || permissionKey.toLowerCase() === actionCode) {
        rightsMap[matchedModule].granular_permission[permissionKey] = true;
        rightsMap[matchedModule][permissionKey] = true;
        if (/^can_(add|create)_/.test(permissionKey)) rightsMap[matchedModule].can_create = true;
        if (/^can_(edit|update)_/.test(permissionKey)) rightsMap[matchedModule].can_update = true;
        if (/^can_delete_/.test(permissionKey)) rightsMap[matchedModule].can_delete = true;
      }
    });
  });

  (legacyRights || []).forEach(row => {
    const normalizedModuleName = String(row.module_name || '').trim().toLowerCase();
    const moduleName = moduleKeys.find(key => {
      const aliases = PERMISSION_MODULE_ALIASES[key] || [key];
      return aliases.some(alias => String(alias).trim().toLowerCase() === normalizedModuleName);
    }) || row.module_name;
    const granular = parseGranularPermissions(row.granular_permission);
    const enabled = typeof row.enabled === 'boolean' ? row.enabled : Boolean(row.can_read);

    if (moduleName === 'Customer') {
      rightsMap.Customer = {
        module_name: moduleName,
        enabled,
        can_create: Boolean(row.can_create),
        can_read: Boolean(row.can_read),
        can_update: Boolean(row.can_update),
        can_delete: Boolean(row.can_delete),
        granular_permission: granular,
        ...granular
      };
      return;
    }

    if (!rightsMap[moduleName]) {
      rightsMap[moduleName] = {
        module_name: moduleName,
        enabled,
        can_create: Boolean(row.can_create),
        can_read: Boolean(row.can_read),
        can_update: Boolean(row.can_update),
        can_delete: Boolean(row.can_delete),
        granular_permission: granular,
        ...granular
      };
      return;
    }

    const current = rightsMap[moduleName];
    current.enabled = current.enabled || enabled;
    current.can_read = current.can_read || Boolean(row.can_read);
    current.can_create = current.can_create || Boolean(row.can_create);
    current.can_update = current.can_update || Boolean(row.can_update);
    current.can_delete = current.can_delete || Boolean(row.can_delete);
    current.granular_permission = { ...current.granular_permission, ...granular };
    Object.assign(current, granular);
  });

  return rightsMap;
}

function sendAccessDenied(req, res, denyReason) {
  if (!req.path.startsWith('/api/') && req.accepts('html')) {
    const safeMessage = String(denyReason ?? 'Access denied.')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

    return res.status(403).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Hope, Inc. - Access Restricted</title>
  <link rel="icon" type="image/png" href="/hope-logo.png">
  <style>
    body { margin:0; min-height:100vh; display:grid; place-items:center; padding:24px; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color:#f5f8fb; background:radial-gradient(circle at 12% 10%,rgba(2,151,222,.16),transparent 38%),linear-gradient(135deg,#02070a,#011626); }
    .card { max-width:500px; width:100%; padding:32px; border:1px solid rgba(252,115,77,.45); border-radius:18px; background:rgba(4,15,24,.92); box-shadow:0 20px 50px rgba(0,0,0,.45); text-align:center; }
    .badge { display:inline-block; padding:6px 12px; border-radius:999px; background:rgba(252,115,77,.14); color:#ffad98; font-size:12px; font-weight:700; letter-spacing:.5px; text-transform:uppercase; }
    h1 { margin:14px 0 10px; font-size:22px; }
    p { margin:0 0 14px; color:rgba(255,255,255,.78); font-size:14px; line-height:1.5; }
    .detail { padding:10px 12px; border-radius:10px; background:rgba(255,255,255,.04); color:#8bd0f7; font-size:12.5px; margin-bottom:22px; }
    a { display:inline-block; padding:11px 18px; border-radius:10px; background:linear-gradient(135deg,#0278b3,#0297de); color:#fff; font-weight:600; text-decoration:none; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">Access Restricted</span>
    <h1>Sorry, you don't have access to this part/page</h1>
    <p>This module has not been enabled for your account in User Management. Please contact an administrator if you need access.</p>
    <div class="detail">${safeMessage}</div>
    <a href="/dashboard">Return to Dashboard</a>
  </div>
</body>
</html>`);
  }

  return res.status(403).json({ message: denyReason });
}

function checkPermission(moduleName, permissionKey) {
  return async (req, res, next) => {
    try {
      const userId = req.session?.user?.id;
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized access." });
      }

      // Fetch requester role before applying role-based module access.
      let roleName = req.authContext?.roleName;
      if (!roleName) {
        const { data: userRecord, error: userError } = await supabase
          .from('app_user')
          .select('role (role_name)')
          .eq('user_id', userId)
          .maybeSingle();

        if (userError) throw userError;
        roleName = userRecord?.role?.role_name;
      }

      req.authContext = { ...(req.authContext || {}), roleName };

      // Administrators and Superadmins have full access to business modules.
      if (isSuperadminRole(roleName) || isManagerRole(roleName)) {
        return next();
      }

      // Regular User accounts are restricted visitors with no business module access.
      if (String(roleName || '').trim().toLowerCase() === 'user') {
        return sendAccessDenied(req, res, `Access denied: Regular User accounts cannot access the ${moduleName} module.`);
      }

      // Regular User accounts are restricted visitors with no business module access.
      if (String(roleName || '').trim().toLowerCase() === 'user') {
        return sendAccessDenied(req, res, `Access denied: Regular User accounts cannot access the ${moduleName} module.`);
      }

      const rightsMap = req.authContext?.rightsMap || await getUserRightsMap(userId);
      req.authContext.rightsMap = rightsMap;
      const normalizedModule = Object.keys(rightsMap).find(key => {
        const aliases = PERMISSION_MODULE_ALIASES[key] || [key];
        return aliases.some(alias =>
          String(alias).trim().toLowerCase() === String(moduleName || '').trim().toLowerCase());
      }) || moduleName;
      const moduleRights = rightsMap[normalizedModule];
      const isModuleViewPermission = permissionKey.startsWith('can_view_');
      const strictReportView = normalizedModule === 'Reports' && isModuleViewPermission;
      const permissionGranted = (isModuleViewPermission && !strictReportView
        && (moduleRights?.enabled === true || moduleRights?.can_read === true))
        || moduleRights?.granular_permission?.[permissionKey] === true
        || moduleRights?.[permissionKey] === true;

      if (moduleRights && (moduleRights.can_read || moduleRights.enabled) && permissionGranted) {
        return next();
      }

      // 4. Deny access if permission flag is false or record doesn't exist
      return sendAccessDenied(req, res, `Access denied: You do not have '${permissionKey}' rights for the ${moduleName} module.`);
    } catch (err) {
      console.error(`Permission check error (${moduleName} - ${permissionKey}):`, err);
      return res.status(500).json({ message: 'Server error checking user rights.' });
    }
  };
}

function hasModuleActionPermission(req, moduleName, permissionKey) {
  const roleName = req.authContext?.roleName;
  if (isSuperadminRole(roleName) || isManagerRole(roleName)) return true;

  const moduleRights = req.authContext?.rightsMap?.[moduleName];
  const moduleEnabled = moduleRights?.enabled === true || moduleRights?.can_read === true;
  return moduleEnabled && (
    moduleRights?.granular_permission?.[permissionKey] === true
    || moduleRights?.[permissionKey] === true
  );
}

async function getReportPermissions(req) {
  const userId = req.session?.user?.id;
  if (!userId) throw new Error('Authenticated user is required to load report permissions.');

  let roleName = req.authContext?.roleName || req.session.user.roleName;
  if (!roleName) {
    const { data: userRecord, error } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    roleName = userRecord?.role?.role_name;
  }

  const hasFullAccess = isSuperadminRole(roleName) || isManagerRole(roleName);
  const rightsMap = req.authContext?.rightsMap || (
    hasFullAccess ? {} : await getUserRightsMap(userId)
  );
  req.authContext = { ...(req.authContext || {}), roleName, rightsMap };
  const reportsRights = rightsMap.Reports;
  const moduleEnabled = reportsRights?.enabled === true || reportsRights?.can_read === true;

  return Object.fromEntries(REPORT_PERMISSION_KEYS.map(permissionKey => [
    permissionKey,
    hasFullAccess || (moduleEnabled && (
      reportsRights?.granular_permission?.[permissionKey] === true
      || reportsRights?.[permissionKey] === true
    ))
  ]));
}

function checkAnyReportPermission() {
  return async (req, res, next) => {
    try {
      const permissions = await getReportPermissions(req);
      const reportsRights = req.authContext?.rightsMap?.Reports;
      const hasReportsModuleAccess = reportsRights?.enabled === true || reportsRights?.can_read === true;
      if (hasReportsModuleAccess || Object.values(permissions).some(Boolean)) return next();
      return sendAccessDenied(req, res, 'Access denied: You do not have access to the Reports module.');

    } catch (err) {
      console.error('Report permission check error:', err);
      return res.status(500).json({ message: 'Server error checking report rights.' });
    }
  };
}

function canViewJobHistorySalary(req) {
  const roleName = req.authContext?.roleName;
  return isSuperadminRole(roleName) || isManagerRole(roleName);
}

function hasProductActionPermission(req, permissionKey) {
  return hasModuleActionPermission(req, 'Product', permissionKey);
}

function requireProductAction(permissionKey) {
  return (req, res, next) => {
    if (hasProductActionPermission(req, permissionKey)) return next();
    return sendAccessDenied(req, res, `Access denied: You do not have '${permissionKey}' rights for the Product module.`);
  };
}

function requirePriceHistoryAccess(req, res, next) {
  const permissions = ['can_read_price_history', 'can_add_price', 'can_edit_price', 'can_delete_price'];
  if (permissions.some(permissionKey => hasProductActionPermission(req, permissionKey))) return next();
  return res.status(403).json({
    message: 'Access denied: You do not have price history rights for the Product module.'
  });
}

app.get('/api/products', requireAuth, checkPermission('Product', 'can_view_product'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const unit = typeof req.query.unit === 'string' ? req.query.unit.trim().toLowerCase() : '';
    const requestedStatus = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'active';
    const status = ['active', 'inactive', 'all'].includes(requestedStatus) ? requestedStatus : 'active';
    const canDelete = hasProductActionPermission(req, 'can_delete_product');
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'description';
    const direction = String(req.query.direction || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));
    const allowedSortColumns = new Set(['prodcode', 'description', 'unit']);
    const sortColumn = allowedSortColumns.has(sort) ? sort : 'description';

    let query = supabase
      .from('product')
      .select('prodcode, description, unit, is_deleted, stamp', { count: 'exact' });

    if (!canDelete || status === 'active') query = query.eq('is_deleted', false);
    if (canDelete && status === 'inactive') query = query.eq('is_deleted', true);

    if (['pc', 'ea', 'mtr', 'pkg', 'ltr'].includes(unit)) {
      query = query.eq('unit', unit);
    }

    if (search) {
      const escapedSearch = search
        .replace(/\\/g, '\\\\')
        .replace(/,/g, '\\,')
        .replace(/%/g, '\\%')
        .replace(/_/g, '\\_');
      query = query.or(`description.ilike.%${escapedSearch}%,prodcode.ilike.%${escapedSearch}%`);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query
      .order(sortColumn, { ascending: direction === 'asc', nullsFirst: false })
      .range(from, to);

    if (error) throw error;

    const canViewPrices = true;
    const canViewPriceHistory = [
      'can_read_price_history',
      'can_add_price',
      'can_edit_price',
      'can_delete_price'
    ].some(permissionKey => hasProductActionPermission(req, permissionKey));
    const canShowActions = hasProductActionPermission(req, 'can_edit_product')
      || canDelete
      || hasProductActionPermission(req, 'can_add_price')
      || hasProductActionPermission(req, 'can_edit_price')
      || hasProductActionPermission(req, 'can_delete_price');
    const currentPricesByProduct = new Map();
    if (canViewPrices && data?.length) {
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
      const { data: priceRows, error: priceError } = await supabase
        .from('pricehist')
        .select('prodcode, effdate, unitprice')
        .in('prodcode', data.map(product => product.prodcode))
        .eq('is_deleted', false)
        .lte('effdate', today)
        .order('effdate', { ascending: false });
      if (priceError) throw priceError;

      (priceRows || []).forEach(price => {
        if (!currentPricesByProduct.has(price.prodcode)) {
          currentPricesByProduct.set(price.prodcode, price);
        }
      });
    }

    res.json({
      products: (data || []).map(product => {
        const currentPrice = currentPricesByProduct.get(product.prodcode);
        const priceFields = canViewPrices ? {
          current_price: currentPrice?.unitprice ?? null,
          current_price_effdate: currentPrice?.effdate ?? null
        } : {};
        if (canDelete) {
          const { stamp, ...productWithStatus } = product;
          return { ...productWithStatus, ...priceFields };
        }
        const { is_deleted, stamp, ...activeProduct } = product;
        return { ...activeProduct, ...priceFields };
      }),
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize))
      },
      canCreate: hasProductActionPermission(req, 'can_add_product'),
      canEdit: hasProductActionPermission(req, 'can_edit_product'),
      canDelete,
      canViewPrices,
      canViewPriceHistory,
      canAddPrice: hasProductActionPermission(req, 'can_add_price'),
      canEditPrice: hasProductActionPermission(req, 'can_edit_price'),
      canDeletePrice: hasProductActionPermission(req, 'can_delete_price'),
      canShowActions
    });
  } catch (err) {
    console.error('Product list error:', err);
    res.status(500).json({ message: 'Failed to load products.' });
  }
});

function validateProductDetails(payload) {
  const description = typeof payload?.description === 'string' ? payload.description.trim() : '';
  const unit = typeof payload?.unit === 'string' ? payload.unit.trim().toLowerCase() : '';

  if (!description) return { error: 'Product description is required.' };
  if (description.length > 30) return { error: 'Product description must not exceed 30 characters.' };
  if (!['pc', 'ea', 'mtr', 'pkg', 'ltr'].includes(unit)) {
    return { error: 'Unit must be pc, ea, mtr, pkg, or ltr.' };
  }

  return { value: { description, unit } };
}

function validateProductPayload(payload) {
  const prodcode = typeof payload?.prodcode === 'string' ? payload.prodcode.trim().toUpperCase() : '';
  if (!prodcode) return { error: 'Product code is required.' };
  if (prodcode.length > 6) return { error: 'Product code must not exceed 6 characters.' };

  const details = validateProductDetails(payload);
  if (details.error) return details;
  return { value: { prodcode, ...details.value } };
}

async function generateProductCode() {
  const { data, error } = await supabase
    .from('product')
    .select('prodcode')
    .like('prodcode', 'PRD___');
  if (error) throw error;

  const usedCodes = new Set((data || []).map(product => String(product.prodcode).toUpperCase()));
  let highestSequence = 0;
  usedCodes.forEach(prodcode => {
    const match = /^PRD(\d{3})$/.exec(prodcode);
    if (match) highestSequence = Math.max(highestSequence, Number(match[1]));
  });

  for (let offset = 1; offset <= 999; offset++) {
    const sequence = ((highestSequence + offset - 1) % 999) + 1;
    const prodcode = `PRD${String(sequence).padStart(3, '0')}`;
    if (!usedCodes.has(prodcode)) return prodcode;
  }
  return null;
}

function validatePricePayload(payload) {
  const effdate = typeof payload?.effdate === 'string' ? payload.effdate.trim() : '';
  const unitprice = typeof payload?.unitprice === 'string' || typeof payload?.unitprice === 'number'
    ? String(payload.unitprice).trim()
    : '';
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(effdate);

  if (!dateParts) return { error: 'Effective date must be a valid date in YYYY-MM-DD format.' };
  const year = Number(dateParts[1]);
  const date = new Date(`${effdate}T00:00:00.000Z`);
  if (year < 1 || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== effdate) {
    return { error: 'Effective date must be a valid date in YYYY-MM-DD format.' };
  }
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(unitprice) || Number(unitprice) <= 0) {
    return { error: 'Unit price must be greater than zero and have no more than 2 decimal places.' };
  }

  return { value: { effdate, unitprice: Number(unitprice).toFixed(2) } };
}

function normalizeProductCode(value) {
  const prodcode = String(value || '').trim().toUpperCase();
  return prodcode && prodcode.length <= 6 ? prodcode : '';
}

async function findActiveProduct(prodcode) {
  const { data, error } = await supabase
    .from('product')
    .select('prodcode')
    .eq('prodcode', prodcode)
    .eq('is_deleted', false)
    .maybeSingle();
  if (error) throw error;
  return data;
}

app.post('/api/products', requireAuth, checkPermission('Product', 'can_add_product'), async (req, res) => {
  try {
    const validated = validateProductDetails(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    for (let attempt = 0; attempt < 5; attempt++) {
      const prodcode = await generateProductCode();
      if (!prodcode) {
        return res.status(409).json({ message: 'No automatic product codes are available.' });
      }
      const { data, error } = await supabase
        .from('product')
        .insert({ prodcode, ...validated.value, is_deleted: false })
        .select('prodcode, description, unit, is_deleted, stamp')
        .single();

      if (error?.code === '23505') continue;
      if (error) throw error;

      return res.status(201).json({
        product: data,
        message: `Product ${prodcode} created successfully.`
      });
    }

    return res.status(409).json({ message: 'Could not generate a unique product code. Please try again.' });
  } catch (err) {
    console.error('Product create error:', err);
    return res.status(500).json({ message: 'Failed to create product.' });
  }
});

app.put('/api/products/:prodcode', requireAuth, checkPermission('Product', 'can_edit_product'), async (req, res) => {
  try {
    const prodcode = String(req.params.prodcode || '').trim().toUpperCase();
    if (!prodcode || prodcode.length > 6) {
      return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
    }

    const validated = validateProductPayload({ ...req.body, prodcode });
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { data: existing, error: existingError } = await supabase
      .from('product')
      .select('prodcode')
      .eq('prodcode', prodcode)
      .eq('is_deleted', false)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Product not found.' });

    const { data, error } = await supabase
      .from('product')
      .update({ description: validated.value.description, unit: validated.value.unit })
      .eq('prodcode', prodcode)
      .eq('is_deleted', false)
      .select('prodcode, description, unit, is_deleted, stamp')
      .single();
    if (error) throw error;

    return res.json({ product: data, message: 'Product updated successfully.' });
  } catch (err) {
    console.error('Product update error:', err);
    return res.status(500).json({ message: 'Failed to update product.' });
  }
});

app.delete('/api/products/:prodcode', requireAuth, checkPermission('Product', 'can_delete_product'), async (req, res) => {
  try {
    const prodcode = String(req.params.prodcode || '').trim().toUpperCase();
    if (!prodcode || prodcode.length > 6) {
      return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('product')
      .select('prodcode, is_deleted')
      .eq('prodcode', prodcode)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Product not found.' });
    if (existing.is_deleted) {
      return res.status(409).json({ message: 'Product is already inactive.' });
    }

    const relatedRecords = [
      { table: 'salesdetail', label: 'active sales detail record' },
      { table: 'pricehist', label: 'active price history record' }
    ];
    const blockers = [];
    for (const relatedRecord of relatedRecords) {
      const { count, error } = await supabase
        .from(relatedRecord.table)
        .select('prodcode', { count: 'exact', head: true })
        .eq('prodcode', prodcode)
        .eq('is_deleted', false);
      if (error) throw error;
      if ((count || 0) > 0) {
        blockers.push(`${count} ${relatedRecord.label}${count === 1 ? '' : 's'}`);
      }
    }

    if (blockers.length) {
      return res.status(409).json({
        message: `Cannot delete this product because ${blockers.join(' and ')} still exist.`
      });
    }

    const { data, error } = await supabase
      .from('product')
      .update({ is_deleted: true })
      .eq('prodcode', prodcode)
      .eq('is_deleted', false)
      .select('prodcode, description, unit, is_deleted')
      .single();
    if (error) {
      if (error.message && error.message.toLowerCase().includes('active related record')) {
        return res.status(409).json({
          message: 'Cannot delete this product because active sales details or price history records still exist.'
        });
      }
      throw error;
    }

    return res.json({ product: data, message: 'Product deleted successfully.' });
  } catch (err) {
    console.error('Product soft delete error:', err);
    return res.status(500).json({ message: 'Failed to delete product.' });
  }
});

app.patch('/api/products/:prodcode/restore', requireAuth, checkPermission('Product', 'can_delete_product'), async (req, res) => {
  try {
    const prodcode = String(req.params.prodcode || '').trim().toUpperCase();
    if (!prodcode || prodcode.length > 6) {
      return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('product')
      .select('prodcode, is_deleted')
      .eq('prodcode', prodcode)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Product not found.' });
    if (!existing.is_deleted) {
      return res.status(409).json({ message: 'Product is already active.' });
    }

    const { data, error } = await supabase
      .from('product')
      .update({ is_deleted: false })
      .eq('prodcode', prodcode)
      .eq('is_deleted', true)
      .select('prodcode, description, unit, is_deleted')
      .single();
    if (error) throw error;

    return res.json({ product: data, message: 'Product restored successfully.' });
  } catch (err) {
    console.error('Product restore error:', err);
    return res.status(500).json({ message: 'Failed to restore product.' });
  }
});

app.get(
  '/api/products/:prodcode/prices',
  requireAuth,
  checkPermission('Product', 'can_view_product'),
  requirePriceHistoryAccess,
  async (req, res) => {
    try {
      const prodcode = normalizeProductCode(req.params.prodcode);
      if (!prodcode) return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
      if (!await findActiveProduct(prodcode)) return res.status(404).json({ message: 'Product not found.' });

      const { data, error } = await supabase
        .from('pricehist')
        .select('effdate, prodcode, unitprice')
        .eq('prodcode', prodcode)
        .eq('is_deleted', false)
        .order('effdate', { ascending: false });
      if (error) throw error;

      return res.json({ prices: data || [] });
    } catch (err) {
      console.error('Price history list error:', err);
      return res.status(500).json({ message: 'Failed to load price history.' });
    }
  }
);

app.post(
  '/api/products/:prodcode/prices',
  requireAuth,
  checkPermission('Product', 'can_view_product'),
  requireProductAction('can_add_price'),
  async (req, res) => {
    try {
      const prodcode = normalizeProductCode(req.params.prodcode);
      if (!prodcode) return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
      if (!await findActiveProduct(prodcode)) return res.status(404).json({ message: 'Product not found.' });

      const validated = validatePricePayload(req.body);
      if (validated.error) return res.status(400).json({ message: validated.error });

      const { data, error } = await supabase
        .from('pricehist')
        .insert({ prodcode, ...validated.value, is_deleted: false })
        .select('effdate, prodcode, unitprice')
        .single();
      if (error?.code === '23505') {
        return res.status(409).json({ message: 'A price already exists for this effective date.' });
      }
      if (error) throw error;

      return res.status(201).json({ price: data, message: 'Price added successfully.' });
    } catch (err) {
      console.error('Price create error:', err);
      return res.status(500).json({ message: 'Failed to add price.' });
    }
  }
);

app.put(
  '/api/products/:prodcode/prices/:effdate',
  requireAuth,
  checkPermission('Product', 'can_view_product'),
  requireProductAction('can_edit_price'),
  async (req, res) => {
    try {
      const prodcode = normalizeProductCode(req.params.prodcode);
      if (!prodcode) return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
      const originalDate = validatePricePayload({ effdate: req.params.effdate, unitprice: '1' });
      if (originalDate.error) return res.status(400).json({ message: originalDate.error });
      if (!await findActiveProduct(prodcode)) return res.status(404).json({ message: 'Product not found.' });

      const validated = validatePricePayload(req.body);
      if (validated.error) return res.status(400).json({ message: validated.error });

      const { data, error } = await supabase
        .from('pricehist')
        .update(validated.value)
        .eq('prodcode', prodcode)
        .eq('effdate', originalDate.value.effdate)
        .eq('is_deleted', false)
        .select('effdate, prodcode, unitprice')
        .maybeSingle();
      if (error?.code === '23505') {
        return res.status(409).json({ message: 'A price already exists for this effective date.' });
      }
      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Price history entry not found.' });

      return res.json({ price: data, message: 'Price updated successfully.' });
    } catch (err) {
      console.error('Price update error:', err);
      return res.status(500).json({ message: 'Failed to update price.' });
    }
  }
);

app.delete(
  '/api/products/:prodcode/prices/:effdate',
  requireAuth,
  checkPermission('Product', 'can_view_product'),
  requireProductAction('can_delete_price'),
  async (req, res) => {
    try {
      const prodcode = normalizeProductCode(req.params.prodcode);
      if (!prodcode) return res.status(400).json({ message: 'Product code must be between 1 and 6 characters.' });
      const validatedDate = validatePricePayload({ effdate: req.params.effdate, unitprice: '1' });
      if (validatedDate.error) return res.status(400).json({ message: validatedDate.error });
      if (!await findActiveProduct(prodcode)) return res.status(404).json({ message: 'Product not found.' });

      const { data, error } = await supabase
        .from('pricehist')
        .update({ is_deleted: true })
        .eq('prodcode', prodcode)
        .eq('effdate', validatedDate.value.effdate)
        .eq('is_deleted', false)
        .select('effdate, prodcode, unitprice')
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Price history entry not found.' });

      return res.json({ price: data, message: 'Price deleted successfully.' });
    } catch (err) {
      console.error('Price soft delete error:', err);
      return res.status(500).json({ message: 'Failed to delete price.' });
    }
  }
);

app.get('/api/customers', requireAuth, checkPermission('Customer', 'can_view_customer'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const payterm = typeof req.query.payterm === 'string' ? req.query.payterm.trim().toUpperCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'active';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'custname';
    const direction = String(req.query.direction || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));

    let roleName = req.authContext?.roleName;
    if (!roleName) {
      const { data: requester, error: requesterError } = await supabase
        .from('app_user')
        .select('role (role_name)')
        .eq('user_id', req.session.user.id)
        .maybeSingle();

      if (requesterError) throw requesterError;
      roleName = requester?.role?.role_name || 'User';
    }

    const hasFullBusinessAccess = isSuperadminRole(roleName) || isManagerRole(roleName);
    let canCreate = hasFullBusinessAccess;
    let canEdit = hasFullBusinessAccess;
    let canDelete = hasFullBusinessAccess;
    if (!canCreate || !canEdit || !canDelete) {
      const rightsMap = req.authContext?.rightsMap || await getUserRightsMap(req.session.user.id);
      const customerRights = rightsMap.Customer;
      const customerModuleEnabled = customerRights?.enabled === true || customerRights?.can_read === true;
      canCreate = canCreate || (customerModuleEnabled && Boolean(
        customerRights?.can_add_customer
        || customerRights?.granular_permission?.can_add_customer
        || customerRights?.can_create
      ));
      canEdit = canEdit || (customerModuleEnabled && Boolean(
        customerRights?.can_edit_customer
        || customerRights?.granular_permission?.can_edit_customer
        || customerRights?.can_update
      ));
      canDelete = canDelete || (customerModuleEnabled && Boolean(
        customerRights?.can_delete_customer
        || customerRights?.granular_permission?.can_delete_customer
      ));
    }
    const hasStatusControls = hasFullBusinessAccess || canDelete;
    const allowedSortColumns = new Set(['custno', 'custname', 'address', 'payterm']);
    const sortColumn = allowedSortColumns.has(sort) ? sort : 'custname';

    let query = supabase
      .from('customer')
      .select('custno, custname, address, payterm, is_deleted, stamp', { count: 'exact' });

    if (hasStatusControls) {
      if (status === 'active') query = query.eq('is_deleted', false);
      if (status === 'inactive') query = query.eq('is_deleted', true);
    } else {
      query = query.eq('is_deleted', false);
    }

    if (['COD', '30D', '45D'].includes(payterm)) {
      query = query.eq('payterm', payterm);
    }

    if (search) {
      const escapedSearch = search
        .replace(/\\/g, '\\\\')
        .replace(/,/g, '\\,')
        .replace(/%/g, '\\%')
        .replace(/_/g, '\\_');
      query = query.or(`custname.ilike.%${escapedSearch}%,custno.ilike.%${escapedSearch}%`);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query
      .order(sortColumn, { ascending: direction === 'asc', nullsFirst: false })
      .range(from, to);

    if (error) throw error;

    const customers = (data || []).map(customer => {
      if (hasFullBusinessAccess) return customer;
      if (canDelete) {
        const { stamp, ...customerWithStatus } = customer;
        return customerWithStatus;
      }
      const { is_deleted, stamp, ...activeCustomer } = customer;
      return activeCustomer;
    });

    res.json({
      customers,
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize))
      },
      canManageStatus: hasStatusControls,
      canCreate,
      canEdit,
      canDelete
    });
  } catch (err) {
    console.error('Customer list error:', err);
    res.status(500).json({ message: 'Failed to load customers.' });
  }
});

function validateCustomerPayload(payload) {
  const custname = typeof payload?.custname === 'string' ? payload.custname.trim() : '';
  const address = typeof payload?.address === 'string' ? payload.address.trim() : '';
  const payterm = typeof payload?.payterm === 'string' ? payload.payterm.trim().toUpperCase() : '';

  if (!custname) return { error: 'Customer name is required.' };
  if (custname.length > 20) return { error: 'Customer name must not exceed 20 characters.' };
  if (address.length > 50) return { error: 'Address must not exceed 50 characters.' };
  if (!['COD', '30D', '45D'].includes(payterm)) {
    return { error: 'Payment term must be COD, 30D, or 45D.' };
  }

  return { value: { custname, address, payterm } };
}

async function getNextCustomerId() {
  const usedIds = new Set();
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('customer')
      .select('custno')
      .order('custno', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw error;

    (data || []).forEach(customer => {
      const match = /^C(\d{4})$/.exec(String(customer.custno || '').toUpperCase());
      if (match) usedIds.add(Number(match[1]));
    });

    if (!data || data.length < pageSize) break;
  }

  for (let id = 1; id <= 9999; id++) {
    if (!usedIds.has(id)) return `C${String(id).padStart(4, '0')}`;
  }
  return null;
}

app.get('/api/customers/:custno', requireAuth, checkPermission('Customer', 'can_view_customer'), async (req, res) => {
  try {
    const custno = String(req.params.custno || '').trim().toUpperCase();
    const { data, error } = await supabase
      .from('customer')
      .select('custno, custname, address, payterm, is_deleted, stamp')
      .eq('custno', custno)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ message: 'Customer not found.' });

    res.json({ customer: data });
  } catch (err) {
    console.error('Customer detail error:', err);
    res.status(500).json({ message: 'Failed to load customer.' });
  }
});

app.post('/api/customers', requireAuth, checkPermission('Customer', 'can_add_customer'), async (req, res) => {
  try {
    const validated = validateCustomerPayload(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    for (let attempt = 0; attempt < 5; attempt++) {
      const custno = await getNextCustomerId();
      if (!custno) {
        return res.status(409).json({ message: 'No customer IDs are available.' });
      }

      const { data, error } = await supabase
        .from('customer')
        .insert({ ...validated.value, custno, is_deleted: false })
        .select('custno, custname, address, payterm, is_deleted, stamp')
        .single();

      if (!error) {
        return res.status(201).json({ customer: data, message: 'Customer created successfully.' });
      }
      if (error.code !== '23505') throw error;
    }

    return res.status(409).json({ message: 'Could not reserve a unique customer ID. Please try again.' });
  } catch (err) {
    console.error('Customer create error:', err);
    res.status(500).json({ message: 'Failed to create customer.' });
  }
});

app.put('/api/customers/:custno', requireAuth, checkPermission('Customer', 'can_edit_customer'), async (req, res) => {
  try {
    const custno = String(req.params.custno || '').trim().toUpperCase();
    const validated = validateCustomerPayload(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { data: existing, error: existingError } = await supabase
      .from('customer')
      .select('custno')
      .eq('custno', custno)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Customer not found.' });

    const { data, error } = await supabase
      .from('customer')
      .update(validated.value)
      .eq('custno', custno)
      .select('custno, custname, address, payterm, is_deleted, stamp')
      .single();
    if (error) throw error;

    res.json({ customer: data, message: 'Customer updated successfully.' });
  } catch (err) {
    console.error('Customer update error:', err);
    res.status(500).json({ message: 'Failed to update customer.' });
  }
});

app.delete('/api/customers/:custno', requireAuth, checkPermission('Customer', 'can_delete_customer'), async (req, res) => {
  try {
    const custno = String(req.params.custno || '').trim().toUpperCase();
    const { data: existing, error: existingError } = await supabase
      .from('customer')
      .select('custno, is_deleted')
      .eq('custno', custno)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Customer not found.' });
    if (existing.is_deleted) {
      return res.status(409).json({ message: 'Customer is already inactive.' });
    }

    const { count, error: salesError } = await supabase
      .from('sales')
      .select('transno', { count: 'exact', head: true })
      .eq('custno', custno)
      .eq('is_deleted', false);
    if (salesError) throw salesError;
    if ((count || 0) > 0) {
      return res.status(409).json({
        message: `Cannot delete this customer because ${count} active sales record${count === 1 ? '' : 's'} still exist.`
      });
    }

    const { data, error } = await supabase
      .from('customer')
      .update({ is_deleted: true })
      .eq('custno', custno)
      .select('custno, custname, address, payterm, is_deleted, stamp')
      .single();
    if (error) {
      if (error.message && error.message.includes('active related record')) {
        return res.status(409).json({
          message: 'Cannot delete this customer because existing active sales records still exist.'
        });
      }
      throw error;
    }

    res.json({ customer: data, message: 'Customer deleted successfully.' });
  } catch (err) {
    console.error('Customer soft delete error:', err);
    res.status(500).json({ message: 'Failed to delete customer.' });
  }
});

app.patch('/api/customers/:custno/restore', requireAuth, checkPermission('Customer', 'can_delete_customer'), async (req, res) => {
  try {
    const custno = String(req.params.custno || '').trim().toUpperCase();
    const { data: existing, error: existingError } = await supabase
      .from('customer')
      .select('custno, is_deleted')
      .eq('custno', custno)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Customer not found.' });
    if (!existing.is_deleted) {
      return res.status(409).json({ message: 'Customer is already active.' });
    }

    const { data, error } = await supabase
      .from('customer')
      .update({ is_deleted: false })
      .eq('custno', custno)
      .select('custno, custname, address, payterm, is_deleted, stamp')
      .single();
    if (error) throw error;

    res.json({ customer: data, message: 'Customer restored successfully.' });
  } catch (err) {
    console.error('Customer restore error:', err);
    res.status(500).json({ message: 'Failed to restore customer.' });
  }
});

app.get('/api/public/stats', async (req, res) => {
  try {
    const [
      { count: customerCount, error: customerError },
      { count: employeeCount, error: employeeError },
      { count: salesCount, error: salesError }
    ] = await Promise.all([
      supabase
        .from('customer')
        .select('custno', { count: 'exact', head: true })
        .eq('is_deleted', false),
      supabase
        .from('employee')
        .select('empno', { count: 'exact', head: true })
        .eq('is_deleted', false)
        .is('sepdate', null),
      supabase
        .from('sales')
        .select('transno', { count: 'exact', head: true })
        .eq('is_deleted', false)
    ]);

    if (customerError) throw customerError;
    if (employeeError) throw employeeError;
    if (salesError) throw salesError;

    res.set('Cache-Control', 'no-store');
    res.json({
      customerCount: customerCount ?? 0,
      employeeCount: employeeCount ?? 0,
      salesCount: salesCount ?? 0
    });
  } catch (err) {
    console.error('Public stats error:', err);
    res.status(500).json({ message: 'Failed to load public statistics.' });
  }
});

async function getNextSalesTransNo() {
  const { data, error } = await supabase
    .from('sales')
    .select('transno')
    .order('transno', { ascending: false })
    .limit(1);

  if (error) throw error;

  let maxNum = 0;
  if (Array.isArray(data) && data.length > 0 && data[0]?.transno) {
    const match = String(data[0].transno).trim().match(/^TR(\d+)$/i);
    if (match) {
      maxNum = Number.parseInt(match[1], 10) || 0;
    }
  }
  return `TR${String(maxNum + 1).padStart(6, '0')}`;
}

app.get('/api/sales/form-options', requireAuth, checkPermission('Sales', 'can_add_sale'), async (req, res) => {
  try {
    const salesdate = typeof req.query.salesdate === 'string' ? req.query.salesdate.trim() : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(salesdate)) {
      return res.status(400).json({ message: 'Sale date must be in YYYY-MM-DD format.' });
    }
    const canAddSaleDetail = hasModuleActionPermission(req, 'Sales', 'can_add_sale_detail');

    const [nextTransNo, customersRes, employeesRes, products] = await Promise.all([
      getNextSalesTransNo(),
      supabase
        .from('customer')
        .select('custno, custname')
        .eq('is_deleted', false)
        .order('custname', { ascending: true }),
      supabase
        .from('employee')
        .select('empno, firstname, lastname')
        .eq('is_deleted', false)
        .is('sepdate', null)
        .order('lastname', { ascending: true }),
      canAddSaleDetail ? getActiveProductsPricedAsOf(salesdate) : []
    ]);

    if (customersRes.error) throw customersRes.error;
    if (employeesRes.error) throw employeesRes.error;

    const employees = (employeesRes.data || []).map((emp) => ({
      empno: emp.empno,
      name: `${emp.firstname || ''} ${emp.lastname || ''}`.trim() || emp.empno
    }));

    return res.json({
      nextTransNo,
      customers: customersRes.data || [],
      employees,
      products,
      permissions: { canAddDetail: canAddSaleDetail }
    });
  } catch (err) {
    console.error('Sales form options error:', err);
    return res.status(500).json({ message: 'Failed to load sales form options.' });
  }
});

app.get('/api/sales', requireAuth, checkPermission('Sales', 'can_view_sale_details'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'salesdate';
    const direction = String(req.query.direction || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));
    const includeDeleted = req.query.includeDeleted === 'true';

    let roleName = req.authContext?.roleName;
    if (!roleName) {
      const { data: requester, error: requesterError } = await supabase
        .from('app_user')
        .select('role (role_name)')
        .eq('user_id', req.session.user.id)
        .maybeSingle();

      if (requesterError) throw requesterError;
      roleName = requester?.role?.role_name || 'User';
    }

    const hasFullBusinessAccess = isSuperadminRole(roleName) || isManagerRole(roleName);
    let canCreate = hasFullBusinessAccess;
    let canEdit = hasFullBusinessAccess;
    let canDelete = hasFullBusinessAccess;
    if (!canCreate || !canEdit || !canDelete) {
      const rightsMap = req.authContext?.rightsMap || await getUserRightsMap(req.session.user.id);
      const salesRights = rightsMap.Sales;
      const salesModuleEnabled = salesRights?.enabled === true || salesRights?.can_read === true;
      canCreate = canCreate || (salesModuleEnabled && Boolean(
        salesRights?.can_add_sale
        || salesRights?.granular_permission?.can_add_sale
      ));
      canEdit = canEdit || (salesModuleEnabled && Boolean(
        salesRights?.can_edit_sale
        || salesRights?.granular_permission?.can_edit_sale
        || salesRights?.can_update
      ));
      canDelete = canDelete || (salesModuleEnabled && Boolean(
        salesRights?.can_delete_sale
        || salesRights?.granular_permission?.can_delete_sale
      ));
    }

    if (includeDeleted) {
      if (!canDelete) {
        return res.status(403).json({ message: 'Access denied: You do not have sale delete rights.' });
      }
      if (!['transno', 'salesdate'].includes(sort)) {
        return res.status(400).json({ message: 'Deleted sales can only be sorted by transaction number or sale date.' });
      }

      const archiveSortColumn = sort;
      let deletedQuery = supabase
        .from('sales')
        .select('transno, salesdate, custno, empno, is_deleted, stamp', { count: 'exact' })
        .eq('is_deleted', true);

      if (search) {
        const escaped = search.replace(/[%_]/g, '\\$&');
        const [{ data: matchingCustomers, error: matchingCustomersError }, { data: matchingEmployees, error: matchingEmployeesError }] = await Promise.all([
          supabase.from('customer').select('custno').ilike('custname', `%${escaped}%`),
          supabase.from('employee').select('empno').or(`firstname.ilike.%${escaped}%,lastname.ilike.%${escaped}%`)
        ]);
        if (matchingCustomersError) throw matchingCustomersError;
        if (matchingEmployeesError) throw matchingEmployeesError;

        const matchingCustNos = (matchingCustomers || [])
          .map(customer => String(customer.custno || '').trim())
          .filter(custno => /^[A-Za-z0-9]+$/.test(custno));
        const matchingEmpNos = (matchingEmployees || [])
          .map(employee => String(employee.empno || '').trim())
          .filter(empno => /^[A-Za-z0-9]+$/.test(empno));
        const searchConditions = [
          `transno.ilike.%${escaped}%`,
          `custno.ilike.%${escaped}%`,
          `empno.ilike.%${escaped}%`
        ];
        if (matchingCustNos.length > 0) searchConditions.push(`custno.in.(${matchingCustNos.join(',')})`);
        if (matchingEmpNos.length > 0) searchConditions.push(`empno.in.(${matchingEmpNos.join(',')})`);
        deletedQuery = deletedQuery.or(searchConditions.join(','));
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const { data: deletedRows, count: deletedCount, error: deletedError } = await deletedQuery
        .order(archiveSortColumn, { ascending: direction === 'asc', nullsFirst: false })
        .range(from, to);
      if (deletedError) throw deletedError;

      const rows = deletedRows || [];
      const custNos = [...new Set(rows.map(row => row.custno).filter(Boolean))];
      const empNos = [...new Set(rows.map(row => row.empno).filter(Boolean))];
      const [customersResult, employeesResult] = await Promise.all([
        custNos.length > 0
          ? supabase.from('customer').select('custno, custname').in('custno', custNos)
          : Promise.resolve({ data: [], error: null }),
        empNos.length > 0
          ? supabase.from('employee').select('empno, firstname, lastname').in('empno', empNos)
          : Promise.resolve({ data: [], error: null })
      ]);
      if (customersResult.error) throw customersResult.error;
      if (employeesResult.error) throw employeesResult.error;

      const customerMap = new Map((customersResult.data || []).map(customer => [customer.custno, customer.custname]));
      const employeeMap = new Map((employeesResult.data || []).map(employee => [
        employee.empno,
        `${employee.firstname || ''} ${employee.lastname || ''}`.trim() || employee.empno
      ]));
      const deletedSales = rows.map(row => ({
        ...row,
        custname: customerMap.get(row.custno) || row.custno,
        salesperson_name: employeeMap.get(row.empno) || row.empno || '—',
        line_count: null,
        total_amount: null
      }));
      const total = deletedCount || 0;
      return res.json({
        sales: deletedSales,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.max(1, Math.ceil(total / pageSize))
        },
        permissions: { canCreate, canEdit, canDelete }
      });
    }

    const allowedSortColumns = new Set(['transno', 'salesdate', 'custname', 'total_amount']);
    const sortColumn = allowedSortColumns.has(sort) ? sort : 'salesdate';

    let query = supabase
      .from('v_sales_transaction_totals')
      .select('transno, salesdate, custno, custname, empno, line_count, total_quantity, total_amount', { count: 'exact' });

    if (search) {
      const escaped = search.replace(/[%_]/g, '\\$&');
      const { data: matchingEmployees, error: matchingEmployeesError } = await supabase
        .from('employee')
        .select('empno')
        .or(`firstname.ilike.%${escaped}%,lastname.ilike.%${escaped}%`);
      if (matchingEmployeesError) throw matchingEmployeesError;

      const searchConditions = [
        `transno.ilike.%${escaped}%`,
        `custno.ilike.%${escaped}%`,
        `custname.ilike.%${escaped}%`,
        `empno.ilike.%${escaped}%`
      ];
      const matchingEmpNos = (matchingEmployees || [])
        .map((employee) => String(employee.empno || '').trim())
        .filter((empno) => /^[A-Za-z0-9]+$/.test(empno));
      if (matchingEmpNos.length > 0) {
        searchConditions.push(`empno.in.(${matchingEmpNos.join(',')})`);
      }
      query = query.or(searchConditions.join(','));
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query
      .order(sortColumn, { ascending: direction === 'asc', nullsFirst: false })
      .range(from, to);

    if (error) throw error;

    const rows = data || [];
    const salesMetadata = rows.length > 0
      ? await supabase
        .from('sales')
        .select('transno, is_deleted, stamp')
        .in('transno', rows.map(row => row.transno))
      : { data: [], error: null };
    if (salesMetadata.error) throw salesMetadata.error;
    if ((salesMetadata.data || []).length !== rows.length) {
      throw new Error('Failed to load audit status for each active sales transaction.');
    }
    const metadataByTransno = new Map((salesMetadata.data || []).map(row => [row.transno, row]));
    const empNos = [...new Set(rows.map((r) => r.empno).filter(Boolean))];
    const employeeMap = new Map();
    if (empNos.length > 0) {
      const { data: employees, error: empError } = await supabase
        .from('employee')
        .select('empno, firstname, lastname')
        .in('empno', empNos);
      if (empError) throw empError;
      if (Array.isArray(employees)) {
        for (const emp of employees) {
          employeeMap.set(
            emp.empno,
            `${emp.firstname || ''} ${emp.lastname || ''}`.trim() || emp.empno
          );
        }
      }
    }

    const sales = rows.map((row) => ({
      ...row,
      is_deleted: metadataByTransno.get(row.transno).is_deleted,
      stamp: metadataByTransno.get(row.transno).stamp,
      salesperson_name: employeeMap.get(row.empno) || row.empno || '—'
    }));

    const total = count || 0;
    return res.json({
      sales,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize))
      },
      permissions: {
        canCreate,
        canEdit,
        canDelete
      }
    });
  } catch (err) {
    console.error('Sales list error:', err);
    return res.status(500).json({ message: 'Failed to load sales transactions.' });
  }
});

app.post('/api/sales', requireAuth, checkPermission('Sales', 'can_add_sale'), async (req, res) => {
  try {
    const rawDate = typeof req.body?.salesdate === 'string' ? req.body.salesdate.trim() : '';
    const custno = typeof req.body?.custno === 'string' ? req.body.custno.trim() : '';
    const empno = typeof req.body?.empno === 'string' ? req.body.empno.trim() : '';

    const salesdate = rawDate || new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(salesdate)) {
      return res.status(400).json({ message: 'Sale date must be in YYYY-MM-DD format.' });
    }
    if (!custno) {
      return res.status(400).json({ message: 'Customer is required.' });
    }
    if (!empno) {
      return res.status(400).json({ message: 'Salesperson is required.' });
    }

    if (req.body?.details !== undefined && !Array.isArray(req.body.details)) {
      return res.status(400).json({ message: 'Sale details must be provided as a list.' });
    }
    const detailPayloads = Array.isArray(req.body?.details) ? req.body.details : [];
    if (detailPayloads.length > 0 && !hasModuleActionPermission(req, 'Sales', 'can_add_sale_detail')) {
      return res.status(403).json({ message: 'Access denied: You do not have sale detail add rights.' });
    }
    const details = [];
    const productCodes = new Set();
    for (const payload of detailPayloads) {
      const validatedDetail = validateSalesDetailPayload(payload);
      if (validatedDetail.error) return res.status(400).json({ message: validatedDetail.error });
      if (productCodes.has(validatedDetail.value.prodcode)) {
        return res.status(400).json({ message: 'Each product may only appear once on a sale.' });
      }

      const productPrice = await getSalesDetailProductPrice(validatedDetail.value.prodcode, salesdate);
      if (productPrice.error) return res.status(400).json({ message: productPrice.error });
      productCodes.add(validatedDetail.value.prodcode);
      details.push(validatedDetail.value);
    }

    const [{ data: customer, error: custErr }, { data: employee, error: empErr }] = await Promise.all([
      supabase.from('customer').select('custno').eq('custno', custno).eq('is_deleted', false).maybeSingle(),
      supabase.from('employee').select('empno').eq('empno', empno).eq('is_deleted', false).is('sepdate', null).maybeSingle()
    ]);

    if (custErr) throw custErr;
    if (empErr) throw empErr;
    if (!customer) {
      return res.status(400).json({ message: 'Selected customer was not found or is inactive.' });
    }
    if (!employee) {
      return res.status(400).json({ message: 'Selected salesperson was not found or is inactive.' });
    }

    const transno = await getNextSalesTransNo();

    const { data: created, error: insertError } = await supabase
      .from('sales')
      .insert({
        transno,
        salesdate,
        custno,
        empno,
        is_deleted: false
      })
      .select('transno, salesdate, custno, empno')
      .single();

    if (insertError) throw insertError;

    if (details.length > 0) {
      const { error: detailsError } = await supabase
        .from('salesdetail')
        .insert(details.map(detail => ({ transno, ...detail, is_deleted: false })));

      if (detailsError) {
        const { error: archiveError } = await supabase
          .from('sales')
          .update({ is_deleted: true })
          .eq('transno', transno)
          .eq('is_deleted', false);
        if (archiveError) {
          console.error('Create sale rollback error:', archiveError);
          return res.status(500).json({
            message: 'Sale items could not be saved and the incomplete transaction could not be archived.'
          });
        }
        throw detailsError;
      }
    }

    return res.status(201).json({
      message: `Sale ${created.transno} created with ${details.length} line item${details.length === 1 ? '' : 's'}.`,
      sale: created
    });
  } catch (err) {
    console.error('Create sale error:', err);
    return res.status(500).json({ message: 'Failed to create sale transaction.' });
  }
});

function validateSalesDetailPayload(payload) {
  const prodcode = typeof payload?.prodcode === 'string' ? payload.prodcode.trim().toUpperCase() : '';
  const rawQuantity = typeof payload?.quantity === 'string' || typeof payload?.quantity === 'number'
    ? String(payload.quantity).trim()
    : '';

  if (!prodcode || prodcode.length > 6 || !/^[A-Z0-9]+$/.test(prodcode)) {
    return { error: 'Select a valid product.' };
  }
  if (!/^\d{1,8}$/.test(rawQuantity) || Number(rawQuantity) <= 0) {
    return { error: 'Quantity must be a whole number greater than zero.' };
  }
  return { value: { prodcode, quantity: Number(rawQuantity) } };
}

async function getActiveSaleForDetails(transno) {
  const { data: sale, error } = await supabase
    .from('sales')
    .select('transno, salesdate')
    .eq('transno', transno)
    .eq('is_deleted', false)
    .maybeSingle();

  if (error) throw error;
  return sale;
}

async function getSalesDetailProductPrice(prodcode, salesdate) {
  const [{ data: product, error: productError }, { data: price, error: priceError }] = await Promise.all([
    supabase
      .from('product')
      .select('prodcode')
      .eq('prodcode', prodcode)
      .eq('is_deleted', false)
      .maybeSingle(),
    supabase
      .from('pricehist')
      .select('unitprice, effdate')
      .eq('prodcode', prodcode)
      .eq('is_deleted', false)
      .lte('effdate', salesdate)
      .order('effdate', { ascending: false })
      .limit(1)
      .maybeSingle()
  ]);

  if (productError) throw productError;
  if (priceError) throw priceError;
  if (!product) return { error: 'Selected product was not found or is inactive.' };
  if (!price) return { error: 'No active unit price is available for this product as of the sale date.' };
  return { price };
}

async function getActiveProductsPricedAsOf(salesdate) {
  const { data: products, error: productsError } = await supabase
    .from('product')
    .select('prodcode, description, unit')
    .eq('is_deleted', false)
    .order('description', { ascending: true });
  if (productsError) throw productsError;
  if (!products?.length) return [];

  const { data: prices, error: pricesError } = await supabase
    .from('pricehist')
    .select('prodcode, unitprice, effdate')
    .in('prodcode', products.map(product => product.prodcode))
    .eq('is_deleted', false)
    .lte('effdate', salesdate)
    .order('effdate', { ascending: false });
  if (pricesError) throw pricesError;

  const priceByProduct = new Map();
  (prices || []).forEach(price => {
    if (!priceByProduct.has(price.prodcode)) priceByProduct.set(price.prodcode, price);
  });
  return products.map(product => {
    const price = priceByProduct.get(product.prodcode);
    return {
      ...product,
      unit_price: price?.unitprice ?? null,
      price_effdate: price?.effdate ?? null
    };
  });
}

function salesDetailMutationError(res, err, fallbackMessage) {
  if (err?.code === '23503' || err?.code === '23505') {
    return res.status(409).json({ message: err.message || 'This sale detail conflicts with an existing record.' });
  }
  console.error(fallbackMessage, err);
  return res.status(500).json({ message: 'Failed to save sale detail changes.' });
}

app.get(
  '/api/sales/:transno/details',
  requireAuth,
  checkPermission('Sales', 'can_view_sale_details'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      const sale = await getActiveSaleForDetails(transno);
      if (!sale) return res.status(404).json({ message: 'Sale transaction was not found.' });

      const permissions = {
        canAdd: hasModuleActionPermission(req, 'Sales', 'can_add_sale_detail'),
        canEdit: hasModuleActionPermission(req, 'Sales', 'can_edit_sale_detail'),
        canDelete: hasModuleActionPermission(req, 'Sales', 'can_delete_sale_detail')
      };
      const [detailsRes, products] = await Promise.all([
        supabase
          .from('v_sales_line_amounts')
          .select('transno, prodcode, product_name, quantity, unit_price, line_amount')
          .eq('transno', transno)
          .order('prodcode', { ascending: true }),
        permissions.canAdd || permissions.canEdit ? getActiveProductsPricedAsOf(sale.salesdate) : []
      ]);

      if (detailsRes.error) throw detailsRes.error;

      return res.json({
        sale,
        items: detailsRes.data || [],
        products,
        permissions
      });
    } catch (err) {
      console.error('Sales detail list error:', err);
      return res.status(500).json({ message: 'Failed to load sale details.' });
    }
  }
);

app.post(
  '/api/sales/:transno/details',
  requireAuth,
  checkPermission('Sales', 'can_add_sale_detail'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      const validated = validateSalesDetailPayload(req.body);
      if (validated.error) return res.status(400).json({ message: validated.error });

      const sale = await getActiveSaleForDetails(transno);
      if (!sale) return res.status(404).json({ message: 'Sale transaction was not found.' });

      const productPrice = await getSalesDetailProductPrice(validated.value.prodcode, sale.salesdate);
      if (productPrice.error) return res.status(400).json({ message: productPrice.error });

      const { data: existing, error: existingError } = await supabase
        .from('salesdetail')
        .select('transno, prodcode, is_deleted')
        .eq('transno', transno)
        .eq('prodcode', validated.value.prodcode)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existing && !existing.is_deleted) {
        return res.status(409).json({ message: 'This product is already on the sale.' });
      }

      const mutation = existing
        ? supabase
          .from('salesdetail')
          .update({ quantity: validated.value.quantity, is_deleted: false })
          .eq('transno', transno)
          .eq('prodcode', validated.value.prodcode)
        : supabase
          .from('salesdetail')
          .insert({ transno, ...validated.value, is_deleted: false });
      const { error: saveError } = await mutation;
      if (saveError) throw saveError;

      return res.status(201).json({ message: 'Sale detail added.' });
    } catch (err) {
      return salesDetailMutationError(res, err, 'Create sale detail error:');
    }
  }
);

app.put(
  '/api/sales/:transno/details/:prodcode',
  requireAuth,
  checkPermission('Sales', 'can_edit_sale_detail'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      const oldProdcode = String(req.params.prodcode || '').trim().toUpperCase();
      const validated = validateSalesDetailPayload(req.body);
      if (validated.error) return res.status(400).json({ message: validated.error });

      const sale = await getActiveSaleForDetails(transno);
      if (!sale) return res.status(404).json({ message: 'Sale transaction was not found.' });

      const productPrice = await getSalesDetailProductPrice(validated.value.prodcode, sale.salesdate);
      if (productPrice.error) return res.status(400).json({ message: productPrice.error });

      const { data: current, error: currentError } = await supabase
        .from('salesdetail')
        .select('transno, prodcode')
        .eq('transno', transno)
        .eq('prodcode', oldProdcode)
        .eq('is_deleted', false)
        .maybeSingle();
      if (currentError) throw currentError;
      if (!current) return res.status(404).json({ message: 'Sale detail was not found.' });

      if (validated.value.prodcode !== oldProdcode) {
        const { data: target, error: targetError } = await supabase
          .from('salesdetail')
          .select('is_deleted')
          .eq('transno', transno)
          .eq('prodcode', validated.value.prodcode)
          .maybeSingle();
        if (targetError) throw targetError;
        if (target) {
          return res.status(409).json({
            message: target.is_deleted
              ? 'This product has a previously removed line in the sale. Remove this item before adding that product again.'
              : 'This product is already on the sale.'
          });
        }
      }

      const { error: saveError } = await supabase
        .from('salesdetail')
        .update({
          prodcode: validated.value.prodcode,
          quantity: validated.value.quantity
        })
        .eq('transno', transno)
        .eq('prodcode', oldProdcode)
        .eq('is_deleted', false);
      if (saveError) throw saveError;

      return res.json({ message: 'Sale detail updated.' });
    } catch (err) {
      return salesDetailMutationError(res, err, 'Update sale detail error:');
    }
  }
);

app.delete(
  '/api/sales/:transno/details/:prodcode',
  requireAuth,
  checkPermission('Sales', 'can_delete_sale_detail'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      const prodcode = String(req.params.prodcode || '').trim().toUpperCase();
      const sale = await getActiveSaleForDetails(transno);
      if (!sale) return res.status(404).json({ message: 'Sale transaction was not found.' });

      const { data: deleted, error } = await supabase
        .from('salesdetail')
        .update({ is_deleted: true })
        .eq('transno', transno)
        .eq('prodcode', prodcode)
        .eq('is_deleted', false)
        .select('transno, prodcode, is_deleted, stamp')
        .maybeSingle();
      if (error) throw error;
      if (!deleted) return res.status(404).json({ message: 'Sale detail was not found.' });

      return res.json({ detail: deleted, message: 'Sale detail removed.' });
    } catch (err) {
      return salesDetailMutationError(res, err, 'Delete sale detail error:');
    }
  }
);

async function getNextPaymentOrNo() {
  const { data, error } = await supabase
    .from('payment')
    .select('orno')
    .order('orno', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  const match = String(data?.orno || '').trim().match(/^OR(\d+)$/i);
  const maxNum = match ? Number.parseInt(match[1], 10) || 0 : 0;
  return `OR${String(maxNum + 1).padStart(6, '0')}`;
}

async function getPaymentBalance(transno) {
  const { data, error } = await supabase
    .from('v_payment_balance')
    .select('transno, gross_amount, payment_count, total_paid, balance_due, payment_status, last_payment_date')
    .eq('transno', transno)
    .maybeSingle();
  if (error) throw error;
  return data;
}

app.get(
  '/api/sales/balances',
  requireAuth,
  checkPermission('Sales', 'can_view_sale_details'),
  async (req, res) => {
    try {
      async function loadAllRows(createQuery) {
        const pageSize = 1000;
        const rows = [];

        for (let from = 0; ; from += pageSize) {
          const { data, error } = await createQuery().range(from, from + pageSize - 1);
          if (error) throw error;
          rows.push(...(data || []));
          if (!data || data.length < pageSize) break;
        }

        return rows;
      }

      const [transactions, customers] = await Promise.all([
        loadAllRows(() => supabase
          .from('v_payment_balance')
          .select('transno, salesdate, custno, custname, gross_amount, total_paid, balance_due, payment_status, last_payment_date')
          .gt('balance_due', 0)
          .order('salesdate', { ascending: false })
          .order('transno', { ascending: false })),
        loadAllRows(() => supabase
          .from('v_report_customer_master')
          .select('custno, custname, total_transactions, lifetime_sales, outstanding_balance')
          .gt('outstanding_balance', 0)
          .order('custname', { ascending: true })
          .order('custno', { ascending: true }))
      ]);
      const totalOutstandingCents = transactions.reduce(
        (total, transaction) => total + Math.round(Number(transaction.balance_due || 0) * 100),
        0
      );

      return res.json({
        transactions,
        customers,
        summary: {
          totalOutstanding: totalOutstandingCents / 100,
          openTransactionCount: transactions.length,
          customerCount: customers.length,
          partialCount: transactions.filter(transaction => transaction.payment_status === 'PARTIAL').length,
          unpaidCount: transactions.filter(transaction => transaction.payment_status === 'UNPAID').length
        }
      });
    } catch (err) {
      console.error('Sales balance view error:', err);
      return res.status(500).json({ message: 'Failed to load outstanding balances.' });
    }
  }
);

app.get(
  '/api/sales/:transno/payments',
  requireAuth,
  checkPermission('Sales', 'can_view_sale_details'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      const sale = await getActiveSaleForDetails(transno);
      if (!sale) return res.status(404).json({ message: 'Sale transaction was not found.' });

      const [balance, paymentsRes] = await Promise.all([
        getPaymentBalance(transno),
        supabase
          .from('payment')
          .select('orno, paydate, amount, payment_method')
          .eq('transno', transno)
          .eq('is_deleted', false)
          .order('paydate', { ascending: false })
          .order('orno', { ascending: false })
      ]);
      if (paymentsRes.error) throw paymentsRes.error;

      return res.json({
        payments: paymentsRes.data || [],
        balance,
        permissions: {
          canAdd: hasModuleActionPermission(req, 'Reports', 'can_add_payment')
        }
      });
    } catch (err) {
      console.error('List payments error:', err);
      return res.status(500).json({ message: 'Failed to load payment information.' });
    }
  }
);

app.post(
  '/api/sales/:transno/payments',
  requireAuth,
  checkPermission('Reports', 'can_add_payment'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      const paydate = typeof req.body?.paydate === 'string' ? req.body.paydate.trim() : '';
      const rawAmount = typeof req.body?.amount === 'string' || typeof req.body?.amount === 'number'
        ? String(req.body.amount).trim()
        : '';
      const paymentMethod = typeof req.body?.payment_method === 'string'
        ? req.body.payment_method.trim().toUpperCase()
        : '';
      const allowedMethods = new Set(['CASH', 'CHECK', 'GCASH', 'BANK_TRANSFER', 'CARD', 'OTHER']);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(paydate)
        || Number.isNaN(Date.parse(`${paydate}T00:00:00Z`))
        || new Date(`${paydate}T00:00:00Z`).toISOString().slice(0, 10) !== paydate) {
        return res.status(400).json({ message: 'Payment date must be a valid date in YYYY-MM-DD format.' });
      }
      if (!/^\d+(?:\.\d{1,2})?$/.test(rawAmount)
        || !Number.isFinite(Number(rawAmount))
        || Number(rawAmount) <= 0
        || Number(rawAmount) > 99999999.99) {
        return res.status(400).json({ message: 'Payment amount must be greater than zero and have at most two decimal places.' });
      }
      if (!allowedMethods.has(paymentMethod)) {
        return res.status(400).json({ message: 'Select a valid payment method.' });
      }

      const sale = await getActiveSaleForDetails(transno);
      if (!sale) return res.status(404).json({ message: 'Sale transaction was not found.' });

      const balance = await getPaymentBalance(transno);
      if (!balance) return res.status(404).json({ message: 'Transaction balance was not found.' });
      const amount = Math.round((Number(rawAmount) + Number.EPSILON) * 100) / 100;
      const balanceDue = Math.round((Number(balance.balance_due) + Number.EPSILON) * 100) / 100;
      if (amount > balanceDue) {
        return res.status(400).json({
          message: `Payment amount exceeds the outstanding balance of ₱${balanceDue.toFixed(2)}.`
        });
      }

      const orno = await getNextPaymentOrNo();
      const { data: payment, error } = await supabase
        .from('payment')
        .insert({
          orno,
          paydate,
          amount,
          transno,
          payment_method: paymentMethod,
          is_deleted: false
        })
        .select('orno, paydate, amount, transno, payment_method, stamp')
        .single();
      if (error) {
        if (error.code === '23505') {
          return res.status(409).json({ message: 'A payment with this receipt number already exists. Please try again.' });
        }
        if (error.code === '23503') {
          return res.status(404).json({ message: error.message || 'Sale transaction was not found.' });
        }
        if (error.code === 'P0001') {
          return res.status(400).json({ message: error.message || 'Payment amount exceeds the outstanding balance.' });
        }
        if (error.code === '22023') {
          return res.status(400).json({ message: error.message || 'Payment amount must be greater than zero.' });
        }
        throw error;
      }

      return res.status(201).json({
        message: `Payment ${payment.orno} recorded successfully.`,
        payment
      });
    } catch (err) {
      console.error('Record payment error:', err);
      return res.status(500).json({ message: 'Failed to record payment.' });
    }
  }
);

app.delete(
  '/api/sales/:transno',
  requireAuth,
  checkPermission('Sales', 'can_delete_sale'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{1,8}$/.test(transno)) {
        return res.status(400).json({ message: 'Transaction number is invalid.' });
      }

      const { data: existing, error: existingError } = await supabase
        .from('sales')
        .select('transno, is_deleted')
        .eq('transno', transno)
        .maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return res.status(404).json({ message: 'Sale transaction was not found.' });
      if (existing.is_deleted) {
        return res.status(409).json({ message: 'Sale transaction is already deleted.' });
      }

      const [{ count: detailCount, error: detailError }, { count: paymentCount, error: paymentError }] = await Promise.all([
        supabase
          .from('salesdetail')
          .select('prodcode', { count: 'exact', head: true })
          .eq('transno', transno)
          .eq('is_deleted', false),
        supabase
          .from('payment')
          .select('orno', { count: 'exact', head: true })
          .eq('transno', transno)
          .eq('is_deleted', false)
      ]);
      if (detailError) throw detailError;
      if (paymentError) throw paymentError;
      if ((detailCount || 0) > 0 || (paymentCount || 0) > 0) {
        const blockers = [];
        if ((detailCount || 0) > 0) blockers.push(`${detailCount} active sale detail${detailCount === 1 ? '' : 's'}`);
        if ((paymentCount || 0) > 0) blockers.push(`${paymentCount} active payment${paymentCount === 1 ? '' : 's'}`);
        return res.status(409).json({
          message: `Cannot delete this sale because ${blockers.join(' and ')} exist. Resolve them before deleting the transaction.`
        });
      }

      const { data, error } = await supabase
        .from('sales')
        .update({ is_deleted: true })
        .eq('transno', transno)
        .eq('is_deleted', false)
        .select('transno, is_deleted, stamp')
        .maybeSingle();
      if (error) {
        if (error.code === '23503' || error.code === 'P0001') {
          return res.status(409).json({ message: error.message || 'This sale cannot be deleted while active related records exist.' });
        }
        throw error;
      }
      if (!data) return res.status(404).json({ message: 'Sale transaction was not found.' });

      return res.json({ sale: data, message: 'Sale transaction deleted successfully.' });
    } catch (err) {
      console.error('Sales soft delete error:', err);
      return res.status(500).json({ message: 'Failed to delete sale transaction.' });
    }
  }
);

app.patch(
  '/api/sales/:transno/restore',
  requireAuth,
  checkPermission('Sales', 'can_delete_sale'),
  async (req, res) => {
    try {
      const transno = String(req.params.transno || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{1,8}$/.test(transno)) {
        return res.status(400).json({ message: 'Transaction number is invalid.' });
      }

      const { data: existing, error: existingError } = await supabase
        .from('sales')
        .select('transno, is_deleted')
        .eq('transno', transno)
        .maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return res.status(404).json({ message: 'Sale transaction was not found.' });
      if (!existing.is_deleted) {
        return res.status(409).json({ message: 'Sale transaction is already active.' });
      }

      const { data, error } = await supabase
        .from('sales')
        .update({ is_deleted: false })
        .eq('transno', transno)
        .eq('is_deleted', true)
        .select('transno, is_deleted, stamp')
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Sale transaction was not found.' });

      return res.json({ sale: data, message: 'Sale transaction restored successfully.' });
    } catch (err) {
      console.error('Sales restore error:', err);
      return res.status(500).json({ message: 'Failed to restore sale transaction.' });
    }
  }
);

function normalizeDepartmentCode(value) {
  const deptcode = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!deptcode || deptcode.length > 3 || !/^[A-Z0-9]{1,3}$/.test(deptcode)) {
    return null;
  }
  return deptcode;
}

function validateDepartmentDetails(payload) {
  const deptname = typeof payload?.deptname === 'string' ? payload.deptname.trim() : '';
  if (!deptname) return { error: 'Department name is required.' };
  if (deptname.length > 20) return { error: 'Department name must not exceed 20 characters.' };
  return { value: { deptname } };
}

function validateDepartmentPayload(payload) {
  const rawCode = typeof payload?.deptcode === 'string' ? payload.deptcode.trim().toUpperCase() : '';
  if (!rawCode) return { error: 'Department code is required.' };
  if (rawCode.length > 3 || !/^[A-Z0-9]{1,3}$/.test(rawCode)) {
    return { error: 'Department code must be 1 to 3 alphanumeric characters.' };
  }

  const details = validateDepartmentDetails(payload);
  if (details.error) return details;
  return { value: { deptcode: rawCode, ...details.value } };
}

function escapeIlikeFilter(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

app.get('/api/departments', requireAuth, checkPermission('Human Resources', 'can_view_department'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'active';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'deptname';
    const direction = String(req.query.direction || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));

    const canCreate = hasModuleActionPermission(req, 'Human Resources', 'can_add_department');
    const canEdit = hasModuleActionPermission(req, 'Human Resources', 'can_edit_department');
    const canDelete = hasModuleActionPermission(req, 'Human Resources', 'can_delete_department');
    const canShowActions = canEdit || canDelete;

    const allowedSortColumns = new Set(['deptcode', 'deptname']);
    const sortColumn = allowedSortColumns.has(sort) ? sort : 'deptname';

    let query = supabase
      .from('department')
      .select('deptcode, deptname, is_deleted, stamp', { count: 'exact' });

    if (!canDelete || status === 'active') query = query.eq('is_deleted', false);
    if (canDelete && status === 'inactive') query = query.eq('is_deleted', true);

    if (search) {
      const escapedSearch = escapeIlikeFilter(search);
      query = query.or(`deptname.ilike.%${escapedSearch}%,deptcode.ilike.%${escapedSearch}%`);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query
      .order(sortColumn, { ascending: direction === 'asc', nullsFirst: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      departments: (data || []).map(department => {
        if (canDelete) {
          const { stamp, ...departmentWithStatus } = department;
          return departmentWithStatus;
        }
        const { is_deleted, stamp, ...activeDepartment } = department;
        return activeDepartment;
      }),
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize))
      },
      canCreate,
      canEdit,
      canDelete,
      canShowActions
    });
  } catch (err) {
    console.error('Department list error:', err);
    res.status(500).json({ message: 'Failed to load departments.' });
  }
});

app.post('/api/departments', requireAuth, checkPermission('Human Resources', 'can_add_department'), async (req, res) => {
  try {
    const validated = validateDepartmentPayload(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { deptcode, deptname } = validated.value;

    const { data: existingCode, error: codeError } = await supabase
      .from('department')
      .select('deptcode, is_deleted')
      .ilike('deptcode', deptcode)
      .maybeSingle();
    if (codeError) throw codeError;
    if (existingCode) {
      return res.status(409).json({
        message: existingCode.is_deleted
          ? `Department code ${existingCode.deptcode} already exists as an inactive department.`
          : `Department code ${existingCode.deptcode} already exists.`
      });
    }

    const { data: existingName, error: nameError } = await supabase
      .from('department')
      .select('deptcode')
      .ilike('deptname', escapeIlikeFilter(deptname))
      .eq('is_deleted', false)
      .maybeSingle();
    if (nameError) throw nameError;
    if (existingName) {
      return res.status(409).json({ message: `Department name "${deptname}" already exists.` });
    }

    const { data, error } = await supabase
      .from('department')
      .insert({ deptcode, deptname, is_deleted: false })
      .select('deptcode, deptname, is_deleted, stamp')
      .single();

    if (error?.code === '23505') {
      return res.status(409).json({ message: `Department code ${deptcode} already exists.` });
    }
    if (error) throw error;

    return res.status(201).json({
      department: data,
      message: `Department ${deptcode} created successfully.`
    });
  } catch (err) {
    console.error('Department create error:', err);
    return res.status(500).json({ message: 'Failed to create department.' });
  }
});

app.put('/api/departments/:deptcode', requireAuth, checkPermission('Human Resources', 'can_edit_department'), async (req, res) => {
  try {
    const deptcode = normalizeDepartmentCode(req.params.deptcode);
    if (!deptcode) {
      return res.status(400).json({ message: 'Department code must be 1 to 3 alphanumeric characters.' });
    }

    const validated = validateDepartmentDetails(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { data: existing, error: existingError } = await supabase
      .from('department')
      .select('deptcode')
      .eq('deptcode', deptcode)
      .eq('is_deleted', false)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Department not found.' });

    const { data: duplicateName, error: nameError } = await supabase
      .from('department')
      .select('deptcode')
      .ilike('deptname', escapeIlikeFilter(validated.value.deptname))
      .neq('deptcode', deptcode)
      .eq('is_deleted', false)
      .maybeSingle();
    if (nameError) throw nameError;
    if (duplicateName) {
      return res.status(409).json({ message: `Department name "${validated.value.deptname}" already exists.` });
    }

    const { data, error } = await supabase
      .from('department')
      .update({ deptname: validated.value.deptname })
      .eq('deptcode', deptcode)
      .eq('is_deleted', false)
      .select('deptcode, deptname, is_deleted, stamp')
      .single();
    if (error) throw error;

    return res.json({ department: data, message: 'Department updated successfully.' });
  } catch (err) {
    console.error('Department update error:', err);
    return res.status(500).json({ message: 'Failed to update department.' });
  }
});

app.delete('/api/departments/:deptcode', requireAuth, checkPermission('Human Resources', 'can_delete_department'), async (req, res) => {
  try {
    const deptcode = normalizeDepartmentCode(req.params.deptcode);
    if (!deptcode) {
      return res.status(400).json({ message: 'Department code must be 1 to 3 alphanumeric characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('department')
      .select('deptcode, is_deleted')
      .eq('deptcode', deptcode)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Department not found.' });
    if (existing.is_deleted) {
      return res.status(409).json({ message: 'Department is already inactive.' });
    }

    const { count: jobHistoryCount, error: jobHistoryError } = await supabase
      .from('jobhistory')
      .select('empno', { count: 'exact', head: true })
      .eq('deptcode', deptcode)
      .eq('is_deleted', false);
    if (jobHistoryError) throw jobHistoryError;
    if ((jobHistoryCount || 0) > 0) {
      return res.status(409).json({
        message: `Cannot delete this department because ${jobHistoryCount} active job history record${jobHistoryCount === 1 ? '' : 's'} still exist.`
      });
    }

    const { data, error } = await supabase
      .from('department')
      .update({ is_deleted: true })
      .eq('deptcode', deptcode)
      .eq('is_deleted', false)
      .select('deptcode, deptname, is_deleted')
      .single();
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('active related record') || msg.includes('currently assigned')) {
        return res.status(409).json({
          message: 'Cannot delete this department because active employees or job history records still reference it.'
        });
      }
      throw error;
    }

    return res.json({ department: data, message: 'Department deleted successfully.' });
  } catch (err) {
    console.error('Department soft delete error:', err);
    return res.status(500).json({ message: 'Failed to delete department.' });
  }
});

app.patch('/api/departments/:deptcode/restore', requireAuth, checkPermission('Human Resources', 'can_delete_department'), async (req, res) => {
  try {
    const deptcode = normalizeDepartmentCode(req.params.deptcode);
    if (!deptcode) {
      return res.status(400).json({ message: 'Department code must be 1 to 3 alphanumeric characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('department')
      .select('deptcode, is_deleted')
      .eq('deptcode', deptcode)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Department not found.' });
    if (!existing.is_deleted) {
      return res.status(409).json({ message: 'Department is already active.' });
    }

    const { data, error } = await supabase
      .from('department')
      .update({ is_deleted: false })
      .eq('deptcode', deptcode)
      .eq('is_deleted', true)
      .select('deptcode, deptname, is_deleted')
      .single();
    if (error) throw error;

    return res.json({ department: data, message: 'Department restored successfully.' });
  } catch (err) {
    console.error('Department restore error:', err);
    return res.status(500).json({ message: 'Failed to restore department.' });
  }
});

function normalizeJobCode(value) {
  const jobcode = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!jobcode || jobcode.length > 4 || !/^[A-Z0-9]{1,4}$/.test(jobcode)) {
    return null;
  }
  return jobcode;
}

function validateJobDetails(payload) {
  const jobdesc = typeof payload?.jobdesc === 'string' ? payload.jobdesc.trim() : '';
  if (!jobdesc) return { error: 'Job description is required.' };
  if (jobdesc.length > 20) return { error: 'Job description must not exceed 20 characters.' };
  return { value: { jobdesc } };
}

function validateJobPayload(payload) {
  const rawCode = typeof payload?.jobcode === 'string' ? payload.jobcode.trim().toUpperCase() : '';
  if (!rawCode) return { error: 'Job code is required.' };
  if (rawCode.length > 4 || !/^[A-Z0-9]{1,4}$/.test(rawCode)) {
    return { error: 'Job code must be 1 to 4 alphanumeric characters.' };
  }

  const details = validateJobDetails(payload);
  if (details.error) return details;
  return { value: { jobcode: rawCode, ...details.value } };
}

app.get('/api/jobs', requireAuth, checkPermission('Human Resources', 'can_view_job'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'active';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'jobdesc';
    const direction = String(req.query.direction || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));

    const canCreate = hasModuleActionPermission(req, 'Human Resources', 'can_add_job');
    const canEdit = hasModuleActionPermission(req, 'Human Resources', 'can_edit_job');
    const canDelete = hasModuleActionPermission(req, 'Human Resources', 'can_delete_job');
    const canShowActions = canEdit || canDelete;

    const allowedSortColumns = new Set(['jobcode', 'jobdesc']);
    const sortColumn = allowedSortColumns.has(sort) ? sort : 'jobdesc';

    let query = supabase
      .from('job')
      .select('jobcode, jobdesc, is_deleted, stamp', { count: 'exact' });

    if (!canDelete || status === 'active') query = query.eq('is_deleted', false);
    if (canDelete && status === 'inactive') query = query.eq('is_deleted', true);

    if (search) {
      const escapedSearch = escapeIlikeFilter(search);
      query = query.or(`jobdesc.ilike.%${escapedSearch}%,jobcode.ilike.%${escapedSearch}%`);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query
      .order(sortColumn, { ascending: direction === 'asc', nullsFirst: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      jobs: (data || []).map(job => {
        if (canDelete) {
          const { stamp, ...jobWithStatus } = job;
          return jobWithStatus;
        }
        const { is_deleted, stamp, ...activeJob } = job;
        return activeJob;
      }),
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize))
      },
      canCreate,
      canEdit,
      canDelete,
      canShowActions
    });
  } catch (err) {
    console.error('Job list error:', err);
    res.status(500).json({ message: 'Failed to load jobs.' });
  }
});

app.post('/api/jobs', requireAuth, checkPermission('Human Resources', 'can_add_job'), async (req, res) => {
  try {
    const validated = validateJobPayload(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { jobcode, jobdesc } = validated.value;

    const { data: existingCode, error: codeError } = await supabase
      .from('job')
      .select('jobcode, is_deleted')
      .ilike('jobcode', jobcode)
      .maybeSingle();
    if (codeError) throw codeError;
    if (existingCode) {
      return res.status(409).json({
        message: existingCode.is_deleted
          ? `Job code ${existingCode.jobcode} already exists as an inactive job.`
          : `Job code ${existingCode.jobcode} already exists.`
      });
    }

    const { data: existingDesc, error: descError } = await supabase
      .from('job')
      .select('jobcode')
      .ilike('jobdesc', escapeIlikeFilter(jobdesc))
      .eq('is_deleted', false)
      .maybeSingle();
    if (descError) throw descError;
    if (existingDesc) {
      return res.status(409).json({ message: `Job description "${jobdesc}" already exists.` });
    }

    const { data, error } = await supabase
      .from('job')
      .insert({ jobcode, jobdesc, is_deleted: false })
      .select('jobcode, jobdesc, is_deleted, stamp')
      .single();

    if (error?.code === '23505') {
      return res.status(409).json({ message: `Job code ${jobcode} already exists.` });
    }
    if (error) throw error;

    return res.status(201).json({
      job: data,
      message: `Job ${jobcode} created successfully.`
    });
  } catch (err) {
    console.error('Job create error:', err);
    return res.status(500).json({ message: 'Failed to create job.' });
  }
});

app.put('/api/jobs/:jobcode', requireAuth, checkPermission('Human Resources', 'can_edit_job'), async (req, res) => {
  try {
    const jobcode = normalizeJobCode(req.params.jobcode);
    if (!jobcode) {
      return res.status(400).json({ message: 'Job code must be 1 to 4 alphanumeric characters.' });
    }

    const validated = validateJobDetails(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { data: existing, error: existingError } = await supabase
      .from('job')
      .select('jobcode')
      .eq('jobcode', jobcode)
      .eq('is_deleted', false)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Job not found.' });

    const { data: duplicateDesc, error: descError } = await supabase
      .from('job')
      .select('jobcode')
      .ilike('jobdesc', escapeIlikeFilter(validated.value.jobdesc))
      .neq('jobcode', jobcode)
      .eq('is_deleted', false)
      .maybeSingle();
    if (descError) throw descError;
    if (duplicateDesc) {
      return res.status(409).json({ message: `Job description "${validated.value.jobdesc}" already exists.` });
    }

    const { data, error } = await supabase
      .from('job')
      .update({ jobdesc: validated.value.jobdesc })
      .eq('jobcode', jobcode)
      .eq('is_deleted', false)
      .select('jobcode, jobdesc, is_deleted, stamp')
      .single();
    if (error) throw error;

    return res.json({ job: data, message: 'Job updated successfully.' });
  } catch (err) {
    console.error('Job update error:', err);
    return res.status(500).json({ message: 'Failed to update job.' });
  }
});

app.delete('/api/jobs/:jobcode', requireAuth, checkPermission('Human Resources', 'can_delete_job'), async (req, res) => {
  try {
    const jobcode = normalizeJobCode(req.params.jobcode);
    if (!jobcode) {
      return res.status(400).json({ message: 'Job code must be 1 to 4 alphanumeric characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('job')
      .select('jobcode, is_deleted')
      .eq('jobcode', jobcode)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Job not found.' });
    if (existing.is_deleted) {
      return res.status(409).json({ message: 'Job is already inactive.' });
    }

    const { count: jobHistoryCount, error: jobHistoryError } = await supabase
      .from('jobhistory')
      .select('empno', { count: 'exact', head: true })
      .eq('jobcode', jobcode)
      .eq('is_deleted', false);
    if (jobHistoryError) throw jobHistoryError;
    if ((jobHistoryCount || 0) > 0) {
      return res.status(409).json({
        message: `Cannot delete this job because ${jobHistoryCount} active job history record${jobHistoryCount === 1 ? '' : 's'} still exist.`
      });
    }

    const { data, error } = await supabase
      .from('job')
      .update({ is_deleted: true })
      .eq('jobcode', jobcode)
      .eq('is_deleted', false)
      .select('jobcode, jobdesc, is_deleted')
      .single();
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('active related record') || msg.includes('currently hold')) {
        return res.status(409).json({
          message: 'Cannot delete this job because active employees or job history records still reference it.'
        });
      }
      throw error;
    }

    return res.json({ job: data, message: 'Job deleted successfully.' });
  } catch (err) {
    console.error('Job soft delete error:', err);
    return res.status(500).json({ message: 'Failed to delete job.' });
  }
});

app.patch('/api/jobs/:jobcode/restore', requireAuth, checkPermission('Human Resources', 'can_delete_job'), async (req, res) => {
  try {
    const jobcode = normalizeJobCode(req.params.jobcode);
    if (!jobcode) {
      return res.status(400).json({ message: 'Job code must be 1 to 4 alphanumeric characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('job')
      .select('jobcode, is_deleted')
      .eq('jobcode', jobcode)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Job not found.' });
    if (!existing.is_deleted) {
      return res.status(409).json({ message: 'Job is already active.' });
    }

    const { data, error } = await supabase
      .from('job')
      .update({ is_deleted: false })
      .eq('jobcode', jobcode)
      .eq('is_deleted', true)
      .select('jobcode, jobdesc, is_deleted')
      .single();
    if (error) throw error;

    return res.json({ job: data, message: 'Job restored successfully.' });
  } catch (err) {
    console.error('Job restore error:', err);
    return res.status(500).json({ message: 'Failed to restore job.' });
  }
});

app.get('/api/employees', requireAuth, checkPermission('Human Resources', 'can_view_employee'), async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const deptcode = normalizeDepartmentCode(req.query.deptcode);
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'active';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'lastname';
    const direction = String(req.query.direction || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));

    const canCreate = hasModuleActionPermission(req, 'Human Resources', 'can_add_employee')
      && hasModuleActionPermission(req, 'Human Resources', 'can_add_job_history');
    const canEdit = hasModuleActionPermission(req, 'Human Resources', 'can_edit_employee');
    const canDelete = hasModuleActionPermission(req, 'Human Resources', 'can_delete_employee');
    const canViewSalary = canViewJobHistorySalary(req);
    const canViewJobHistory = [
      'can_view_job_history',
      'can_add_job_history',
      'can_edit_job_history',
      'can_delete_job_history'
    ].some(permissionKey => hasModuleActionPermission(req, 'Human Resources', permissionKey));
    const canAddJobHistory = hasModuleActionPermission(req, 'Human Resources', 'can_add_job_history');
    const canEditJobHistory = hasModuleActionPermission(req, 'Human Resources', 'can_edit_job_history');
    const canDeleteJobHistory = hasModuleActionPermission(req, 'Human Resources', 'can_delete_job_history');
    const canShowActions = canEdit || canDelete || canViewJobHistory;

    const allowedSortColumns = new Set(['empno', 'lastname', 'firstname', 'full_name', 'deptname', 'jobdesc', 'hiredate']);
    const sortColumn = allowedSortColumns.has(sort) ? sort : 'lastname';

    if (status === 'inactive' && canDelete) {
      let delQuery = supabase
        .from('employee')
        .select('empno, lastname, firstname, gender, birthdate, hiredate, sepdate, is_deleted', { count: 'exact' })
        .eq('is_deleted', true);

      if (search) {
        const escapedSearch = escapeIlikeFilter(search);
        delQuery = delQuery.or(`empno.ilike.%${escapedSearch}%,lastname.ilike.%${escapedSearch}%,firstname.ilike.%${escapedSearch}%`);
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const delSort = ['empno', 'lastname', 'firstname', 'hiredate'].includes(sortColumn) ? sortColumn : 'lastname';

      const [
        { data: delData, count: delCount, error: delError },
        { data: departments, error: departmentsError },
        { data: jobs, error: jobsError }
      ] = await Promise.all([
        delQuery.order(delSort, { ascending: direction === 'asc', nullsFirst: false }).range(from, to),
        supabase.from('department').select('deptcode, deptname').eq('is_deleted', false).order('deptname', { ascending: true }),
        supabase.from('job').select('jobcode, jobdesc').eq('is_deleted', false).order('jobdesc', { ascending: true })
      ]);

      if (delError) throw delError;
      if (departmentsError) throw departmentsError;
      if (jobsError) throw jobsError;

      return res.json({
        employees: (delData || []).map(emp => ({
          ...emp,
          full_name: `${emp.firstname || ''} ${emp.lastname || ''}`.trim(),
          is_active: false
        })),
        departments: departments || [],
        jobs: jobs || [],
        pagination: {
          page,
          pageSize,
          total: delCount || 0,
          totalPages: Math.max(1, Math.ceil((delCount || 0) / pageSize))
        },
        canCreate,
        canEdit,
        canDelete,
        canViewJobHistorySalary: canViewSalary,
        canShowActions
      });
    }

    let query = supabase
      .from('vw_employee_current_assignment')
      .select('empno, lastname, firstname, full_name, gender, birthdate, hiredate, sepdate, is_active, jobcode, jobdesc, deptcode, deptname, current_job_effdate', { count: 'exact' });

    if (status === 'active') {
      query = query.eq('is_active', true);
    } else if (status === 'separated') {
      query = query.eq('is_active', false);
    }

    if (deptcode) {
      query = query.eq('deptcode', deptcode);
    }

    if (search) {
      const escapedSearch = escapeIlikeFilter(search);
      query = query.or(`empno.ilike.%${escapedSearch}%,lastname.ilike.%${escapedSearch}%,firstname.ilike.%${escapedSearch}%,full_name.ilike.%${escapedSearch}%`);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const [
      { data, count, error },
      { data: departments, error: departmentsError },
      { data: jobs, error: jobsError }
    ] = await Promise.all([
      query
        .order(sortColumn, { ascending: direction === 'asc', nullsFirst: false })
        .range(from, to),
      supabase
        .from('department')
        .select('deptcode, deptname')
        .eq('is_deleted', false)
        .order('deptname', { ascending: true }),
      supabase
        .from('job')
        .select('jobcode, jobdesc')
        .eq('is_deleted', false)
        .order('jobdesc', { ascending: true })
    ]);

    if (error) throw error;
    if (departmentsError) throw departmentsError;
    if (jobsError) throw jobsError;

    res.json({
      employees: data || [],
      departments: departments || [],
      jobs: jobs || [],
      pagination: {
        page,
        pageSize,
        total: count || 0,
        totalPages: Math.max(1, Math.ceil((count || 0) / pageSize))
      },
      canCreate,
      canEdit,
      canDelete,
      canViewJobHistory,
      canAddJobHistory,
      canEditJobHistory,
      canDeleteJobHistory,
      canViewJobHistorySalary: canViewSalary,
      canShowActions
    });
  } catch (err) {
    console.error('Employee list error:', err);
    res.status(500).json({ message: 'Failed to load employees.' });
  }
});

app.get('/api/reports/permissions', requireAuth, async (req, res) => {
  try {
    const reportPermissions = await getReportPermissions(req);
    res.json({
      permissions: {
        productMasterList: reportPermissions.can_view_product_master_list,
        activeEmployees: reportPermissions.can_view_active_employees,
        allEmployees: reportPermissions.can_view_all_employees,
        employeeJobHistory: reportPermissions.can_view_employee_job_history,
        topCustomers: reportPermissions.can_view_top_customers,
        topProducts: reportPermissions.can_view_top_products,
        topSales: reportPermissions.can_view_top_sales
      },
      canViewSalary: canViewJobHistorySalary(req)
    });
  } catch (err) {
    console.error('Report permissions error:', err);
    res.status(500).json({ message: 'Failed to load report permissions.' });
  }
});

app.get(
  '/api/reports/product-master-list',
  requireAuth,
  checkPermission('Reports', 'can_view_product_master_list'),
  async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('v_report_product_master')
        .select('prodcode, description, unit, current_unit_price, price_effective_date')
        .order('prodcode', { ascending: true });
      if (error) throw error;
      res.json({ records: data || [] });
    } catch (err) {
      console.error('Product master report error:', err);
      res.status(500).json({ message: 'Failed to load Product Master List.' });
    }
  }
);

function employeeReportRoute(activeOnly, permissionKey, errorLabel) {
  return [
    requireAuth,
    checkPermission('Reports', permissionKey),
    async (req, res) => {
      try {
        const { data, error } = await supabase.rpc('rpt_employees', {
          p_active_only: activeOnly
        });
        if (error) throw error;
        const records = (data || []).map(record => {
          if (canViewJobHistorySalary(req)) return record;
          const { current_salary, ...safeRecord } = record;
          return safeRecord;
        });
        res.json({ records });
      } catch (err) {
        console.error(`${errorLabel} report error:`, err);
        res.status(500).json({ message: `Failed to load ${errorLabel}.` });
      }
    }
  ];
}

app.get(
  '/api/reports/active-employees',
  ...employeeReportRoute(true, 'can_view_active_employees', 'Active Employees')
);

app.get(
  '/api/reports/all-employees',
  ...employeeReportRoute(false, 'can_view_all_employees', 'All Employees')
);

app.get(
  '/api/reports/employee-job-history',
  requireAuth,
  checkPermission('Reports', 'can_view_employee_job_history'),
  async (req, res) => {
    try {
      const requestedEmpno = typeof req.query.empno === 'string' ? req.query.empno.trim() : '';
      const empno = requestedEmpno ? normalizeEmployeeNo(requestedEmpno) : null;
      if (requestedEmpno && !empno) {
        return res.status(400).json({ message: 'Employee number is invalid.' });
      }

      const { data, error } = await supabase.rpc('rpt_employee_job_history', {
        p_empno: empno
      });
      if (error) throw error;
      const records = (data || []).map(record => {
        if (canViewJobHistorySalary(req)) return record;
        const { salary, ...safeRecord } = record;
        return safeRecord;
      });
      res.json({ records });
    } catch (err) {
      console.error('Employee job history report error:', err);
      res.status(500).json({ message: 'Failed to load Employee Job History.' });
    }
  }
);

function normalizeReportDate(value) {
  const date = typeof value === 'string' ? value.trim() : '';
  if (!date) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date
    ? undefined
    : date;
}

function getTopReportParams(req, res) {
  const startDate = normalizeReportDate(req.query.startDate);
  const endDate = normalizeReportDate(req.query.endDate);
  const rawTopN = typeof req.query.topN === 'string' ? req.query.topN.trim() : '';
  const topN = rawTopN ? Number(rawTopN) : 10;

  if (startDate === undefined || endDate === undefined) {
    res.status(400).json({ message: 'Date filters must use a valid YYYY-MM-DD format.' });
    return null;
  }
  if (startDate && endDate && startDate > endDate) {
    res.status(400).json({ message: 'Start date cannot be after end date.' });
    return null;
  }
  if (!Number.isInteger(topN) || topN < 1 || topN > 100) {
    res.status(400).json({ message: 'Top N must be a whole number from 1 to 100.' });
    return null;
  }
  return { p_start_date: startDate, p_end_date: endDate, p_top_n: topN };
}

function topReportRoute(rpcName, permissionKey, reportLabel) {
  return [
    requireAuth,
    checkPermission('Reports', permissionKey),
    async (req, res) => {
      try {
        const params = getTopReportParams(req, res);
        if (!params) return;
        const { data, error } = await supabase.rpc(rpcName, params);
        if (error) throw error;
        res.json({ records: data || [] });
      } catch (err) {
        console.error(`${reportLabel} report error:`, err);
        res.status(500).json({ message: `Failed to load ${reportLabel}.` });
      }
    }
  ];
}

app.get(
  '/api/reports/top-customers',
  ...topReportRoute('rpt_top_customers', 'can_view_top_customers', 'Top Customers')
);

app.get(
  '/api/reports/top-products',
  ...topReportRoute('rpt_top_products', 'can_view_top_products', 'Top Products')
);

app.get(
  '/api/reports/top-sales',
  ...topReportRoute('rpt_top_sales', 'can_view_top_sales', 'Top Sales')
);

function normalizeEmployeeNo(value) {
  const empno = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!empno || empno.length > 5 || !/^[A-Z0-9]{1,5}$/.test(empno)) {
    return null;
  }
  return empno;
}

function isValidIsoDate(value) {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
  if (!dateParts) return false;
  const year = Number(dateParts[1]);
  const date = new Date(`${value}T00:00:00.000Z`);
  return year >= 1900 && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateEmployeeDetails(payload) {
  const firstname = typeof payload?.firstname === 'string' ? payload.firstname.trim() : '';
  const lastname = typeof payload?.lastname === 'string' ? payload.lastname.trim() : '';
  const gender = typeof payload?.gender === 'string' ? payload.gender.trim().toUpperCase() : '';
  const birthdate = typeof payload?.birthdate === 'string' ? payload.birthdate.trim() : '';
  const hiredate = typeof payload?.hiredate === 'string' ? payload.hiredate.trim() : '';

  if (!firstname) return { error: 'First name is required.' };
  if (firstname.length > 15) return { error: 'First name must not exceed 15 characters.' };
  if (!lastname) return { error: 'Last name is required.' };
  if (lastname.length > 15) return { error: 'Last name must not exceed 15 characters.' };
  if (!['M', 'F'].includes(gender)) return { error: 'Gender must be M or F.' };
  if (birthdate && !isValidIsoDate(birthdate)) {
    return { error: 'Birthdate must be a valid date in YYYY-MM-DD format.' };
  }
  if (!hiredate || !isValidIsoDate(hiredate)) {
    return { error: 'Hire date must be a valid date in YYYY-MM-DD format.' };
  }
  if (birthdate && birthdate >= hiredate) {
    return { error: 'Birthdate must be earlier than hire date.' };
  }

  return {
    value: {
      firstname,
      lastname,
      gender,
      birthdate: birthdate || null,
      hiredate
    }
  };
}

function validateEmployeeCreatePayload(payload) {
  const details = validateEmployeeDetails(payload);
  if (details.error) return details;

  const deptcode = normalizeDepartmentCode(payload?.deptcode);
  if (!deptcode) return { error: 'Initial department is required.' };

  const jobcode = normalizeJobCode(payload?.jobcode);
  if (!jobcode) return { error: 'Initial job assignment is required.' };

  const rawSalary = payload?.salary === undefined || payload?.salary === null || payload?.salary === ''
    ? '0'
    : String(payload.salary).trim();
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(rawSalary) || Number(rawSalary) < 0 || Number(rawSalary) > 10000000) {
    return { error: 'Initial salary must be between 0 and 10,000,000.00 with up to 2 decimal places.' };
  }

  return {
    value: {
      ...details.value,
      deptcode,
      jobcode,
      salary: Number(rawSalary)
    }
  };
}

async function generateEmployeeNo() {
  const { data, error } = await supabase
    .from('employee')
    .select('empno');
  if (error) throw error;

  const usedNumbers = new Set();
  let highest = 0;
  (data || []).forEach(emp => {
    const code = String(emp.empno || '').trim();
    usedNumbers.add(code);
    if (/^\d{1,5}$/.test(code)) {
      highest = Math.max(highest, Number(code));
    }
  });

  for (let offset = 1; offset <= 99999; offset++) {
    const candidate = ((highest + offset - 1) % 99999) + 1;
    const empno = String(candidate).padStart(5, '0');
    if (!usedNumbers.has(empno)) return empno;
  }
  return null;
}

app.post('/api/employees', requireAuth, checkPermission('Human Resources', 'can_add_employee'), requireHrAction('can_add_job_history'), async (req, res) => {
  try {
    const validated = validateEmployeeCreatePayload(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { firstname, lastname, gender, birthdate, hiredate, deptcode, jobcode, salary } = validated.value;

    const [
      { data: activeDept, error: deptError },
      { data: activeJob, error: jobError }
    ] = await Promise.all([
      supabase.from('department').select('deptcode').eq('deptcode', deptcode).eq('is_deleted', false).maybeSingle(),
      supabase.from('job').select('jobcode').eq('jobcode', jobcode).eq('is_deleted', false).maybeSingle()
    ]);

    if (deptError) throw deptError;
    if (jobError) throw jobError;

    if (!activeDept) return res.status(400).json({ message: 'Selected department is invalid or inactive.' });
    if (!activeJob) return res.status(400).json({ message: 'Selected job is invalid or inactive.' });

    for (let attempt = 0; attempt < 5; attempt++) {
      const empno = await generateEmployeeNo();
      if (!empno) {
        return res.status(409).json({ message: 'No automatic employee numbers are available.' });
      }

      const { data: createdEmployee, error: insertEmpError } = await supabase
        .from('employee')
        .insert({
          empno,
          firstname,
          lastname,
          gender,
          birthdate,
          hiredate,
          sepdate: null,
          is_deleted: false
        })
        .select('empno, firstname, lastname, gender, birthdate, hiredate, sepdate, is_deleted')
        .single();

      if (insertEmpError?.code === '23505') continue;
      if (insertEmpError) throw insertEmpError;

      const { error: insertJobHistError } = await supabase
        .from('jobhistory')
        .insert({
          empno,
          jobcode,
          deptcode,
          effdate: hiredate,
          salary,
          change_type: 'Hire',
          is_deleted: false
        });

      if (insertJobHistError) throw insertJobHistError;

      return res.status(201).json({
        employee: createdEmployee,
        message: `Employee ${empno} created successfully.`
      });
    }

    return res.status(409).json({ message: 'Could not generate a unique employee number. Please try again.' });
  } catch (err) {
    console.error('Employee create error:', err);
    return res.status(500).json({ message: 'Failed to create employee.' });
  }
});

app.put('/api/employees/:empno', requireAuth, checkPermission('Human Resources', 'can_edit_employee'), async (req, res) => {
  try {
    const empno = normalizeEmployeeNo(req.params.empno);
    if (!empno) {
      return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });
    }

    const validated = validateEmployeeDetails(req.body);
    if (validated.error) return res.status(400).json({ message: validated.error });

    const { data: existing, error: existingError } = await supabase
      .from('employee')
      .select('empno')
      .eq('empno', empno)
      .eq('is_deleted', false)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Employee not found.' });

    const { data, error } = await supabase
      .from('employee')
      .update(validated.value)
      .eq('empno', empno)
      .eq('is_deleted', false)
      .select('empno, firstname, lastname, gender, birthdate, hiredate, sepdate, is_deleted')
      .single();
    if (error) throw error;

    return res.json({
      employee: data,
      message: `Employee ${empno} updated successfully.`
    });
  } catch (err) {
    console.error('Employee update error:', err);
    return res.status(500).json({ message: 'Failed to update employee.' });
  }
});

app.delete('/api/employees/:empno', requireAuth, checkPermission('Human Resources', 'can_delete_employee'), async (req, res) => {
  try {
    const empno = normalizeEmployeeNo(req.params.empno);
    if (!empno) {
      return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('employee')
      .select('empno, hiredate, is_deleted')
      .eq('empno', empno)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Employee not found.' });
    if (existing.is_deleted) {
      return res.status(409).json({ message: 'Employee is already inactive.' });
    }

    const rawSepdate = typeof req.body?.sepdate === 'string' ? req.body.sepdate.trim() : '';
    const sepdate = rawSepdate || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
    if (!isValidIsoDate(sepdate)) {
      return res.status(400).json({ message: 'Separation date must be a valid date in YYYY-MM-DD format.' });
    }
    if (existing.hiredate && sepdate < String(existing.hiredate).slice(0, 10)) {
      return res.status(400).json({ message: 'Separation date cannot be earlier than hire date.' });
    }

    const relatedChecks = [
      { table: 'jobhistory', col: 'empno', label: 'active job history record' },
      { table: 'sales', col: 'empno', label: 'active sales record' },
      { table: 'app_user', col: 'empno', label: 'active user account' }
    ];
    const blockers = [];
    for (const check of relatedChecks) {
      const { count, error } = await supabase
        .from(check.table)
        .select(check.col, { count: 'exact', head: true })
        .eq(check.col, empno)
        .eq('is_deleted', false);
      if (error) throw error;
      if ((count || 0) > 0) {
        blockers.push(`${count} ${check.label}${count === 1 ? '' : 's'}`);
      }
    }
    if (blockers.length) {
      return res.status(409).json({
        message: `Cannot delete this employee because ${blockers.join(', ')} still exist.`
      });
    }

    const { data, error } = await supabase
      .from('employee')
      .update({ is_deleted: true, sepdate })
      .eq('empno', empno)
      .eq('is_deleted', false)
      .select('empno, firstname, lastname, sepdate, is_deleted')
      .single();
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('active') || msg.includes('cannot soft-delete')) {
        return res.status(409).json({ message: error.message });
      }
      throw error;
    }

    return res.json({
      employee: data,
      message: `Employee ${empno} deleted with separation date ${sepdate}.`
    });
  } catch (err) {
    console.error('Employee soft delete error:', err);
    return res.status(500).json({ message: 'Failed to delete employee.' });
  }
});

app.patch('/api/employees/:empno/restore', requireAuth, checkPermission('Human Resources', 'can_delete_employee'), async (req, res) => {
  try {
    const empno = normalizeEmployeeNo(req.params.empno);
    if (!empno) {
      return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('employee')
      .select('empno, is_deleted, sepdate')
      .eq('empno', empno)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) return res.status(404).json({ message: 'Employee not found.' });
    if (!existing.is_deleted && !existing.sepdate) {
      return res.status(409).json({ message: 'Employee is already active.' });
    }

    const { data, error } = await supabase
      .from('employee')
      .update({ is_deleted: false, sepdate: null })
      .eq('empno', empno)
      .select('empno, firstname, lastname, sepdate, is_deleted')
      .single();
    if (error) throw error;

    return res.json({
      employee: data,
      message: `Employee ${empno} restored successfully.`
    });
  } catch (err) {
    console.error('Employee restore error:', err);
    return res.status(500).json({ message: 'Failed to restore employee.' });
  }
});

function requireHrAction(permissionKey) {
  return (req, res, next) => {
    if (hasModuleActionPermission(req, 'Human Resources', permissionKey)) return next();
    return sendAccessDenied(req, res, `Access denied: You do not have '${permissionKey}' rights for the Human Resources module.`);
  };
}

function requireJobHistoryAccess(req, res, next) {
  const permissions = ['can_view_job_history', 'can_add_job_history', 'can_edit_job_history', 'can_delete_job_history'];
  if (permissions.some(permissionKey => hasModuleActionPermission(req, 'Human Resources', permissionKey))) {
    return next();
  }
  return res.status(403).json({
    message: 'Access denied: You do not have job history rights for the Human Resources module.'
  });
}

function validateJobHistoryPayload(payload, employee) {
  const changeType = typeof payload?.change_type === 'string' ? payload.change_type.trim() : '';
  const allowedChangeTypes = ['Hire', 'Promotion', 'Transfer', 'Salary Adjustment', 'Demotion', 'Reinstatement', 'Other'];
  if (!allowedChangeTypes.includes(changeType)) {
    return { error: 'Select a valid job history change type.' };
  }

  const effdate = typeof payload?.effdate === 'string' ? payload.effdate.trim() : '';
  if (!isValidIsoDate(effdate)) {
    return { error: 'Effective date must be a valid date in YYYY-MM-DD format.' };
  }
  if (employee?.hiredate && effdate < String(employee.hiredate).slice(0, 10)) {
    return { error: `Effective date cannot be earlier than hire date (${String(employee.hiredate).slice(0, 10)}).` };
  }
  if (employee?.sepdate && effdate > String(employee.sepdate).slice(0, 10)) {
    return { error: `Effective date cannot be later than separation date (${String(employee.sepdate).slice(0, 10)}).` };
  }

  const deptcode = normalizeDepartmentCode(payload?.deptcode);
  if (!deptcode) return { error: 'Department is required.' };

  const jobcode = normalizeJobCode(payload?.jobcode);
  if (!jobcode) return { error: 'Job title is required.' };

  const rawSalary = typeof payload?.salary === 'string' || typeof payload?.salary === 'number'
    ? String(payload.salary).trim()
    : '';
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(rawSalary) || Number(rawSalary) <= 0 || Number(rawSalary) > 10000000) {
    return { error: 'Salary must be greater than zero and no more than 10,000,000.00.' };
  }

  return {
    value: {
      change_type: changeType,
      effdate,
      deptcode,
      jobcode,
      salary: Number(rawSalary)
    }
  };
}

app.get(
  '/api/employees/:empno/job-history',
  requireAuth,
  checkPermission('Human Resources', 'can_view_employee'),
  requireJobHistoryAccess,
  async (req, res) => {
    try {
      const empno = normalizeEmployeeNo(req.params.empno);
      if (!empno) return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });

      const { data: employee, error: empError } = await supabase
        .from('employee')
        .select('empno, firstname, lastname, gender, birthdate, hiredate, sepdate')
        .eq('empno', empno)
        .eq('is_deleted', false)
        .maybeSingle();
      if (empError) throw empError;
      if (!employee) return res.status(404).json({ message: 'Employee not found.' });

      const historyColumns = [
        'empno',
        'effdate',
        'change_type',
        'deptcode',
        'jobcode',
        ...(canViewJobHistorySalary(req) ? ['salary'] : []),
        'is_deleted',
        'department (deptname)',
        'job (jobdesc)'
      ].join(', ');
      const { data, error } = await supabase
        .from('jobhistory')
        .select(historyColumns)
        .eq('empno', empno)
        .order('effdate', { ascending: false });
      if (error) throw error;

      return res.json({
        employee,
        history: (data || []).map(row => ({
          empno: row.empno,
          effdate: row.effdate,
          change_type: row.change_type,
          deptcode: row.deptcode,
          deptname: row.department?.deptname || row.deptcode,
          jobcode: row.jobcode,
          jobdesc: row.job?.jobdesc || row.jobcode,
          ...(canViewJobHistorySalary(req) ? { salary: row.salary } : {}),
          is_deleted: row.is_deleted
        }))
      });
    } catch (err) {
      console.error('Job history list error:', err);
      return res.status(500).json({ message: 'Failed to load job history.' });
    }
  }
);

app.post(
  '/api/employees/:empno/job-history',
  requireAuth,
  checkPermission('Human Resources', 'can_view_employee'),
  requireHrAction('can_add_job_history'),
  async (req, res) => {
    try {
      const empno = normalizeEmployeeNo(req.params.empno);
      if (!empno) return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });

      const { data: employee, error: empError } = await supabase
        .from('employee')
        .select('empno, hiredate, sepdate')
        .eq('empno', empno)
        .eq('is_deleted', false)
        .maybeSingle();
      if (empError) throw empError;
      if (!employee) return res.status(404).json({ message: 'Employee not found.' });

      const validated = validateJobHistoryPayload(req.body, employee);
      if (validated.error) return res.status(400).json({ message: validated.error });

      const [
        { data: activeDept, error: deptError },
        { data: activeJob, error: jobError }
      ] = await Promise.all([
        supabase.from('department').select('deptcode').eq('deptcode', validated.value.deptcode).eq('is_deleted', false).maybeSingle(),
        supabase.from('job').select('jobcode').eq('jobcode', validated.value.jobcode).eq('is_deleted', false).maybeSingle()
      ]);
      if (deptError) throw deptError;
      if (jobError) throw jobError;
      if (!activeDept) return res.status(400).json({ message: 'Selected department is invalid or inactive.' });
      if (!activeJob) return res.status(400).json({ message: 'Selected job is invalid or inactive.' });

      const { data, error } = await supabase
        .from('jobhistory')
        .insert({ empno, ...validated.value, is_deleted: false })
        .select('empno, effdate, change_type, deptcode, jobcode')
        .single();
      if (error?.code === '23505') {
        return res.status(409).json({ message: 'A job history entry already exists for this effective date.' });
      }
      if (error) {
        if (error.message && error.message.toLowerCase().includes('effective date')) {
          return res.status(400).json({ message: error.message });
        }
        throw error;
      }

      return res.status(201).json({ entry: data, message: 'Job history entry added successfully.' });
    } catch (err) {
      console.error('Job history create error:', err);
      return res.status(500).json({ message: 'Failed to add job history entry.' });
    }
  }
);

app.put(
  '/api/employees/:empno/job-history/:effdate',
  requireAuth,
  checkPermission('Human Resources', 'can_view_employee'),
  requireHrAction('can_edit_job_history'),
  async (req, res) => {
    try {
      const empno = normalizeEmployeeNo(req.params.empno);
      if (!empno) return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });
      const originalEffdate = String(req.params.effdate || '').trim();
      if (!isValidIsoDate(originalEffdate)) {
        return res.status(400).json({ message: 'Original effective date must be in YYYY-MM-DD format.' });
      }

      const { data: employee, error: empError } = await supabase
        .from('employee')
        .select('empno, hiredate, sepdate')
        .eq('empno', empno)
        .eq('is_deleted', false)
        .maybeSingle();
      if (empError) throw empError;
      if (!employee) return res.status(404).json({ message: 'Employee not found.' });

      const validated = validateJobHistoryPayload(req.body, employee);
      if (validated.error) return res.status(400).json({ message: validated.error });

      const [
        { data: activeDept, error: deptError },
        { data: activeJob, error: jobError }
      ] = await Promise.all([
        supabase.from('department').select('deptcode').eq('deptcode', validated.value.deptcode).eq('is_deleted', false).maybeSingle(),
        supabase.from('job').select('jobcode').eq('jobcode', validated.value.jobcode).eq('is_deleted', false).maybeSingle()
      ]);
      if (deptError) throw deptError;
      if (jobError) throw jobError;
      if (!activeDept) return res.status(400).json({ message: 'Selected department is invalid or inactive.' });
      if (!activeJob) return res.status(400).json({ message: 'Selected job is invalid or inactive.' });

      const { data, error } = await supabase
        .from('jobhistory')
        .update(validated.value)
        .eq('empno', empno)
        .eq('effdate', originalEffdate)
        .eq('is_deleted', false)
        .select('empno, effdate, change_type, deptcode, jobcode')
        .maybeSingle();
      if (error?.code === '23505') {
        return res.status(409).json({ message: 'A job history entry already exists for this effective date.' });
      }
      if (error) {
        if (error.message && error.message.toLowerCase().includes('effective date')) {
          return res.status(400).json({ message: error.message });
        }
        throw error;
      }
      if (!data) return res.status(404).json({ message: 'Job history entry not found.' });

      return res.json({ entry: data, message: 'Job history entry updated successfully.' });
    } catch (err) {
      console.error('Job history update error:', err);
      return res.status(500).json({ message: 'Failed to update job history entry.' });
    }
  }
);

app.delete(
  '/api/employees/:empno/job-history/:effdate',
  requireAuth,
  checkPermission('Human Resources', 'can_view_employee'),
  requireHrAction('can_delete_job_history'),
  async (req, res) => {
    try {
      const empno = normalizeEmployeeNo(req.params.empno);
      if (!empno) return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });
      const effdate = String(req.params.effdate || '').trim();
      if (!isValidIsoDate(effdate)) {
        return res.status(400).json({ message: 'Effective date must be in YYYY-MM-DD format.' });
      }

      const { data, error } = await supabase
        .from('jobhistory')
        .update({ is_deleted: true })
        .eq('empno', empno)
        .eq('effdate', effdate)
        .eq('is_deleted', false)
        .select('empno, effdate, deptcode, jobcode')
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Job history entry not found.' });

      return res.json({ entry: data, message: 'Job history entry deleted successfully.' });
    } catch (err) {
      console.error('Job history soft delete error:', err);
      return res.status(500).json({ message: 'Failed to delete job history entry.' });
    }
  }
);


app.patch(
  '/api/employees/:empno/job-history/:effdate/restore',
  requireAuth,
  checkPermission('Human Resources', 'can_view_employee'),
  requireHrAction('can_delete_job_history'),
  async (req, res) => {
    try {
      const empno = normalizeEmployeeNo(req.params.empno);
      if (!empno) return res.status(400).json({ message: 'Employee number must be 1 to 5 alphanumeric characters.' });
      const effdate = String(req.params.effdate || '').trim();
      if (!isValidIsoDate(effdate)) {
        return res.status(400).json({ message: 'Effective date must be in YYYY-MM-DD format.' });
      }

      const { data, error } = await supabase
        .from('jobhistory')
        .update({ is_deleted: false })
        .eq('empno', empno)
        .eq('effdate', effdate)
        .eq('is_deleted', true)
        .select('empno, effdate, change_type, deptcode, jobcode, is_deleted')
        .maybeSingle();
      if (error?.code === '23505') {
        return res.status(409).json({ message: 'A job history entry already exists for this effective date.' });
      }
      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Inactive job history entry not found.' });

      return res.json({ entry: data, message: 'Job history entry restored successfully.' });
    } catch (err) {
      console.error('Job history restore error:', err);
      return res.status(500).json({ message: 'Failed to restore job history entry.' });
    }
  }
);

// Role-Based Access Control (RBAC) Helper Functions
function isSuperadminRole(roleName) {
  if (!roleName) return false;
  const name = String(roleName).toLowerCase().trim();
  return name.includes('super') || name.includes('system admin') || name.includes('sysadmin');
}

function isAuditLogSuperadminRole(roleName) {
  const name = String(roleName || '').toLowerCase().replace(/[\s_-]+/g, ' ').trim();
  return ['superadmin', 'super admin', 'system admin', 'system administrator', 'sysadmin'].includes(name);
}

function isManagerRole(roleName) {
  if (!roleName) return false;
  const name = String(roleName).toLowerCase().trim();
  return name.includes('manager') || (name.includes('admin') && !name.includes('super'));
}

async function requireSuperadmin(req, res, next) {
  try {
    const { data: requester, error } = await supabase
      .from('app_user')
      .select('is_deleted, is_blocked, status, role (role_name, is_deleted)')
      .eq('user_id', req.session.user.id)
      .maybeSingle();

    if (error) throw error;

    const status = String(requester?.status || '').toLowerCase();
    if (
      !requester
      || requester.is_deleted === true
      || requester.is_blocked === true
      || ['pending', 'rejected', 'blocked'].includes(status)
      || requester.role?.is_deleted === true
      || !isAuditLogSuperadminRole(requester.role?.role_name)
    ) {
      return res.status(403).json({ message: 'Forbidden: Superadmin access is required.' });
    }

    return next();
  } catch (err) {
    console.error('Superadmin access check error:', err);
    return res.status(500).json({ message: 'Failed to verify Superadmin access.' });
  }
}

async function requireUserManagementAccess(req, res, next) {
  try {
    const { data: requester, error } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', req.session.user.id)
      .maybeSingle();

    if (error) throw error;

    const roleName = requester?.role?.role_name;
    if (!isSuperadminRole(roleName) && !isManagerRole(roleName)) {
      return res.status(403).json({ message: 'Access denied: Only Admins or Superadmins can access User Management.' });
    }

    return next();
  } catch (err) {
    console.error('User management access check error:', err);
    return res.status(500).json({ message: 'Server error checking user management access.' });
  }
}

function isStaffRole(roleName, roleId) {
  if (roleId && (Number(roleId) === 6 || Number(roleId) === 14)) {
    return true;
  }
  if (!roleName) return false;
  const name = String(roleName).toLowerCase().trim();
  return name.includes('staff') || name.includes('user') || name.includes('standard');
}

async function getRoleConfig() {
  const dbClient = supabaseAdmin || supabase;
  let roles = null;

  try {
    const { data, error } = await dbClient
      .from('role')
      .select('role_id, role_name');

    if (error) {
      console.error('getRoleConfig query error:', error);
    } else if (Array.isArray(data) && data.length > 0) {
      roles = data;
    }
  } catch (err) {
    console.error('getRoleConfig error:', err);
  }

  // Fallback to standard seeded roles if database fetch encounters an issue
  if (!roles || roles.length === 0) {
    console.warn('[getRoleConfig] Using static fallback roles.');
    return {
      superadminRoleId: '4',
      adminRoleId: '5',
      defaultUserRoleId: '14',
      rolesMap: new Map([
        ['4', 'Superadmin'],
        ['5', 'Administrator'],
        ['6', 'Staff'],
        ['13', 'System Administrator'],
        ['14', 'User']
      ])
    };
  }

  const superadmin = roles.find(r => isSuperadminRole(r.role_name));
  const adminRole = roles.find(r => isManagerRole(r.role_name));
  const defaultUserRole = roles.find(r => String(r.role_name).trim().toLowerCase() === 'standard user')
    || roles.find(r => String(r.role_name).trim().toLowerCase() === 'user')
    || roles.find(r => isStandardUserRole(r.role_name, r.role_id));

  return {
    superadminRoleId: superadmin ? String(superadmin.role_id) : '4',
    adminRoleId: adminRole ? String(adminRole.role_id) : '5',
    defaultUserRoleId: defaultUserRole ? String(defaultUserRole.role_id) : '14',
    rolesMap: new Map(roles.map(r => [String(r.role_id), r.role_name]))
  };
}

// Helper to count active (non-blocked, non-deleted) Superadmins
async function countActiveSuperadmins(superadminRoleId) {
  if (!superadminRoleId) return 0;
  const { data: superadmins, error } = await supabase
    .from('app_user')
    .select('user_id, status, is_blocked, is_deleted')
    .eq('role_id', superadminRoleId);

  if (error || !superadmins) return 0;

  return superadmins.filter(u => {
    const status = (u.status || '').toLowerCase();
    const isBlocked = u.is_blocked === true || status === 'rejected' || status === 'blocked';
    return !u.is_deleted && !isBlocked;
  }).length;
}

// Static File Routes
app.get('/', (req, res) => res.sendFile(path.join(__dirname, "public", "splashindex.html")));
app.get('/splashindex', (req, res) => res.sendFile(path.join(__dirname, "public", "splashindex.html")));
app.get('/dashboard', requireAuth, (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));
app.get('/users', requireAuth, requireUserManagementAccess, (req, res) => res.sendFile(path.join(__dirname, 'public', 'users.html')));
app.get('/customers', requireAuth, checkPermission('Customer', 'can_view_customer'), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'customers.html'))
);

app.get('/products', requireAuth, checkPermission('Product', 'can_view_product'), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'products.html'))
);

app.get('/departments', requireAuth, checkPermission('Human Resources', 'can_view_department'), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'departments.html'))
);

app.get('/jobs', requireAuth, checkPermission('Human Resources', 'can_view_job'), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'jobs.html'))
);

app.get('/employees', requireAuth, checkPermission('Human Resources', 'can_view_employee'), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'employees.html'))
);

app.get('/sales', requireAuth, checkPermission('Sales', 'can_view_sale_details'), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'sales.html'))
);

app.get('/reports', requireAuth, checkAnyReportPermission(), (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'reports.html'))
);

app.get('/audit-log', requireAuth, requireSuperadmin, (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'audit-log.html'))
);

app.get('/api/audit-log', requireAuth, requireSuperadmin, async (req, res) => {
  const queryNames = ['tableName', 'action', 'actor', 'startDate', 'endDate', 'page'];
  if (queryNames.some(name => req.query[name] !== undefined && typeof req.query[name] !== 'string')) {
    return res.status(400).json({ message: 'Audit log filters must be single text values.' });
  }

  const tableName = (req.query.tableName || '').trim();
  const action = (req.query.action || '').trim().toUpperCase();
  const actor = (req.query.actor || '').trim();
  const startDate = (req.query.startDate || '').trim();
  const endDate = (req.query.endDate || '').trim();
  const pageText = req.query.page || '1';

  if (tableName.length > 100 || actor.length > 100) {
    return res.status(400).json({ message: 'Table name and user filters must be 100 characters or fewer.' });
  }

  const allowedActions = new Set(['ADD', 'EDIT', 'DELETE', 'RESTORE']);
  if (action && !allowedActions.has(action)) {
    return res.status(400).json({ message: 'Action must be ADD, EDIT, DELETE, or RESTORE.' });
  }

  const parseDate = value => {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
      ? parsed
      : false;
  };
  const parsedStart = parseDate(startDate);
  const parsedEnd = parseDate(endDate);
  if (parsedStart === false || parsedEnd === false) {
    return res.status(400).json({ message: 'Dates must be valid calendar dates in YYYY-MM-DD format.' });
  }
  if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
    return res.status(400).json({ message: 'Start date must not be later than end date.' });
  }

  const page = Number(pageText);
  const pageSize = 50;
  if (!/^\d+$/.test(pageText) || !Number.isSafeInteger(page) || page < 1 || page > 100000) {
    return res.status(400).json({ message: 'Page must be a whole number between 1 and 100000.' });
  }

  if (!supabaseAdmin) {
    return res.status(503).json({ message: 'Audit log service is unavailable.' });
  }

  try {
    const { data, error } = await supabaseAdmin.rpc('query_audit_log', {
      p_caller_user_id: req.session.user.id,
      p_table_name: tableName || null,
      p_action: action || null,
      p_action_by: actor || null,
      p_start_at: parsedStart ? parsedStart.toISOString() : null,
      p_end_at: parsedEnd ? `${endDate}T23:59:59.999Z` : null,
      p_limit: pageSize + 1,
      p_offset: (page - 1) * pageSize
    });

    if (error?.code === '42501') {
      return res.status(403).json({ message: 'Forbidden: Superadmin access is required.' });
    }
    if (error) throw error;

    const records = data || [];
    res.json({
      records: records.slice(0, pageSize),
      page,
      pageSize,
      hasMore: records.length > pageSize
    });
  } catch (err) {
    console.error('Audit log query error:', err);
    res.status(500).json({ message: 'Failed to load the audit log.' });
  }
});

// Auth API Endpoints
app.post('/api/auth/resetPassword', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!email || !token || !newPassword) {
      return res.status(400).json({ message: 'Invalid or missing reset token/email.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }
    if (!supabaseAdmin) {
      return res.status(503).json({ message: 'Password reset is not configured on this server.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const { data: resetToken, error: tokenError } = await supabaseAdmin
      .from('password_reset_token')
      .select('token_id, user_id, expires_at, is_used, is_deleted')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (tokenError) throw tokenError;
    if (!resetToken || resetToken.is_used || resetToken.is_deleted
      || new Date(resetToken.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Invalid or expired password reset link.' });
    }

    const { data: user, error: userError } = await supabaseAdmin
      .from('app_user')
      .select('user_id, email, is_blocked, is_deleted')
      .eq('user_id', resetToken.user_id)
      .limit(1)
      .maybeSingle();

    if (userError) throw userError;
    if (!user || user.is_deleted || user.email?.toLowerCase() !== email) {
      return res.status(400).json({ message: 'Invalid or expired password reset link.' });
    }
    if (user.is_blocked) {
      return res.status(403).json({ message: 'This account is blocked.' });
    }

    const { data: consumedToken, error: consumeError } = await supabaseAdmin
      .from('password_reset_token')
      .update({ is_used: true })
      .eq('token_id', resetToken.token_id)
      .eq('is_used', false)
      .select('token_id')
      .maybeSingle();
    if (consumeError) throw consumeError;
    if (!consumedToken) {
      return res.status(400).json({ message: 'Invalid or expired password reset link.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const { error: updateError } = await supabaseAdmin
      .from('app_user')
      .update({ password_hash: passwordHash })
      .eq('user_id', user.user_id);
    if (updateError) throw updateError;

    return res.status(200).json({ message: 'Password reset successful! Redirecting to login...' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ message: 'Internal server error while resetting password.' });
  }
});

app.post('/api/auth/forgotPassword', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (!supabaseAdmin) {
      return res.status(503).json({ message: 'Password reset is not configured on this server.' });
    }
    if (!hasEmailVerificationConfiguration()) {
      return res.status(503).json({ message: 'Password reset email delivery is not configured.' });
    }

    const { data: user, error: userError } = await supabaseAdmin
      .from('app_user')
      .select('user_id, email, is_blocked, is_deleted')
      .eq('email', email)
      .limit(1)
      .order('is_deleted', { ascending: true })
      .order('is_blocked', { ascending: true })
      .maybeSingle();
    if (userError) throw userError;

    const response = {
      message: 'If an account exists with that email, a password reset link has been generated.'
    };
    if (!user || user.is_blocked || user.is_deleted) {
      return res.status(200).json(response);
    }

    const { error: invalidateError } = await supabaseAdmin
      .from('password_reset_token')
      .update({ is_used: true })
      .eq('user_id', user.user_id)
      .eq('is_used', false)
      .eq('is_deleted', false);
    if (invalidateError) throw invalidateError;

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const { error: insertError } = await supabaseAdmin
      .from('password_reset_token')
      .insert({ user_id: user.user_id, token_hash: tokenHash, expires_at: expiresAt });
    if (insertError) throw insertError;

    const baseUrl = (process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const resetLink = `${baseUrl}/?view=reset&token=${token}&email=${encodeURIComponent(user.email)}`;
    await sendPasswordResetEmail(user.email, resetLink);
    return res.status(200).json(response);
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ message: 'Could not process the password reset request.' });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const body = req.body || {};
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (!fullName || !email || !password || !confirmPassword) {
      return res.status(400).json({ message: "Full name, email, and password are required." });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }

    if (email.length > 50) return res.status(400).json({ message: "Email must be 50 characters or fewer." });
    if (fullName.length > 100) return res.status(400).json({ message: "Name is too long." });
    if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters long." });
    if (!/[A-Z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ message: "Password must contain an uppercase letter and a number." });
    }
    if (password !== confirmPassword) return res.status(400).json({ message: "Passwords do not match." });

    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts.shift();
    const lastName = nameParts.join(" ");
    if (!lastName) return res.status(400).json({ message: "Enter your first and last name." });
    if (firstName.length > 50 || lastName.length > 50) {
      return res.status(400).json({ message: "First and last names must be 50 characters or fewer." });
    }

    const { defaultUserRoleId } = await getRoleConfig();
    if (!defaultUserRoleId) {
      return res.status(500).json({ message: "The default User role is not configured." });
    }

    // Check if an active user already exists with this email
    const dbClient = supabaseAdmin || supabase;
    const { data: existingUser, error: checkError } = await dbClient
      .from("app_user")
      .select("user_id")
      .eq("email", email)
      .eq("is_deleted", false)
      .maybeSingle();

    if (checkError) {
      console.error("User existence check error:", checkError);
    }
    if (existingUser) {
      return res.status(409).json({ message: "This email is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const code = String(crypto.randomInt(100000, 1000000));
    const tokenHash = hashEmailVerificationCode(email, code);
    const expiresAt = Date.now() + 10 * 60 * 1000;

    const pendingData = {
      fullName,
      firstName,
      lastName,
      email,
      passwordHash,
      defaultUserRoleId,
      tokenHash,
      expiresAt,
      attempts: 0
    };

    pendingRegistrations.set(email, pendingData);
    if (req.session) {
      req.session.pendingRegistration = pendingData;
    }

    let emailSent = false;
    let emailWarning = null;
    if (hasEmailVerificationConfiguration()) {
      try {
        await sendEmailVerificationCode(email, code);
        emailSent = true;
      } catch (emailErr) {
        console.error('SMTP email delivery error:', emailErr.message);
        emailWarning = emailErr.message;
      }
    } else {
      console.warn(`[AUTH] SMTP is not fully configured. Code generated for terminal verification.`);
    }

    console.log(`\n======================================================`);
    console.log(`[VERIFICATION CODE] For: ${email}`);
    console.log(`[VERIFICATION CODE] Code: ${code}`);
    console.log(`======================================================\n`);

    res.status(201).json({
      message: emailSent
        ? 'A 6-digit verification code has been sent to your email.'
        : (emailWarning
          ? `Code generated! (Email delivery failed: ${emailWarning})`
          : 'A 6-digit verification code has been generated. Check your email or terminal.'),
      verificationRequired: true
    });
  } catch (err) {
    console.error("Registration error:", err);
    return res.status(500).json({ message: err?.message || "Something went wrong. Please try again." });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(token)) {
      return res.status(400).json({ message: 'Enter a valid email address and 6-digit code.' });
    }

    // Check pending registration
    const pending = pendingRegistrations.get(email)
      || (req.session?.pendingRegistration?.email === email ? req.session.pendingRegistration : null);

    if (pending) {
      if (Date.now() > pending.expiresAt) {
        pendingRegistrations.delete(email);
        if (req.session) delete req.session.pendingRegistration;
        return res.status(400).json({ message: 'The verification code has expired. Please register again.' });
      }

      if ((pending.attempts || 0) >= 5) {
        pendingRegistrations.delete(email);
        if (req.session) delete req.session.pendingRegistration;
        return res.status(400).json({ message: 'Too many failed attempts. Please register again.' });
      }

      const inputHash = hashEmailVerificationCode(email, token);
      if (inputHash !== pending.tokenHash) {
        pending.attempts = (pending.attempts || 0) + 1;
        return res.status(400).json({ message: 'The verification code is invalid.' });
      }

      // Code is verified! NOW create the account in app_user
      const dbClient = supabaseAdmin || supabase;
      const { data: newUser, error: insertError } = await dbClient.from("app_user").insert({
        username: pending.email,
        password_hash: pending.passwordHash,
        first_name: pending.firstName,
        last_name: pending.lastName,
        full_name: pending.fullName,
        email: pending.email,
        role_id: pending.defaultUserRoleId,
        status: 'pending',
        email_verified_at: new Date().toISOString()
      }).select('user_id').single();

      if (insertError) {
        if (insertError.code === "23505") {
          return res.status(409).json({ message: "This email is already registered." });
        }
        console.error("Account creation insert error:", insertError);
        return res.status(500).json({ message: insertError.message || "Failed to create user record." });
      }

      pendingRegistrations.delete(email);
      if (req.session) delete req.session.pendingRegistration;

      return res.status(200).json({
        message: 'Email verified and account created! Your account is awaiting administrator approval.'
      });
    }

    // Fallback for pre-existing unverified users in database
    if (!supabaseAdmin || !hasOtpHashSecret()) {
      return res.status(400).json({ message: 'No pending registration was found for this email. Please register first.' });
    }

    const { data: appUser, error: appUserError } = await supabaseAdmin
      .from('app_user')
      .select('user_id, is_deleted, status, email_verified_at')
      .eq('email', email)
      .eq('is_deleted', false)
      .maybeSingle();
    if (appUserError) throw appUserError;
    if (!appUser || appUser.is_deleted) {
      return res.status(400).json({ message: 'No active registration was found for this email. Please register first.' });
    }
    if (appUser.email_verified_at) {
      return res.status(200).json({ message: 'Email verified. You can now continue.' });
    }

    const { data: verified, error } = await supabaseAdmin.rpc('verify_email_verification_otp', {
      p_user_id: appUser.user_id,
      p_token_hash: hashEmailVerificationCode(email, token)
    });
    if (error) throw error;
    if (!verified) {
      return res.status(400).json({ message: 'The verification code is invalid or expired.' });
    }

    return res.status(200).json({
      message: String(appUser.status || '').toLowerCase() === 'pending'
        ? 'Email verified. Your account is awaiting administrator approval.'
        : 'Email verified. You can now sign in.'
    });
  } catch (err) {
    console.error('Email verification error:', err);
    return res.status(500).json({ message: 'Could not verify the email address.' });
  }
});

app.post('/api/auth/resend-verification', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const pending = pendingRegistrations.get(email)
      || (req.session?.pendingRegistration?.email === email ? req.session.pendingRegistration : null);

    if (pending) {
      const code = String(crypto.randomInt(100000, 1000000));
      pending.tokenHash = hashEmailVerificationCode(email, code);
      pending.expiresAt = Date.now() + 10 * 60 * 1000;
      pending.attempts = 0;

      if (hasEmailVerificationConfiguration()) {
        try {
          await sendEmailVerificationCode(email, code);
        } catch (e) {
          console.error('SMTP resend failed:', e.message);
        }
      }

      console.log(`\n======================================================`);
      console.log(`[RESEND VERIFICATION CODE] For: ${email}`);
      console.log(`[RESEND VERIFICATION CODE] Code: ${code}`);
      console.log(`======================================================\n`);

      return res.status(200).json({ message: 'A new verification code has been sent.' });
    }

    if (!hasEmailVerificationConfiguration()) {
      return res.status(200).json({ message: 'If an unverified registration exists for that email, a new code has been sent.' });
    }

    const { data: appUser, error } = await supabaseAdmin
      .from('app_user')
      .select('user_id, status, is_deleted, email_verified_at')
      .eq('email', email)
      .eq('is_deleted', false)
      .maybeSingle();
    if (error) throw error;

    const response = { message: 'If an unverified registration exists for that email, a new code has been sent.' };
    if (!appUser || appUser.is_deleted || String(appUser.status).toLowerCase() !== 'pending' || appUser.email_verified_at) {
      return res.status(200).json(response);
    }

    const sent = await issueAndSendEmailVerificationCode(appUser.user_id, email);
    if (!sent) {
      return res.status(429).json({ message: 'Please wait before requesting another verification code.' });
    }
    return res.status(200).json(response);
  } catch (err) {
    console.error('Resend verification error:', err);
    return res.status(500).json({ message: 'Could not send verification code: ' + (err.message || 'Please check SMTP settings.') });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const { data: user, error: fetchError } = await supabase
      .from('app_user')
      .select('user_id, username, password_hash, is_blocked, status, email_verified_at')
      .eq('username', email.toLowerCase())
      .eq('is_deleted', false)
      .maybeSingle();

    if (fetchError || !user) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    if (user.is_blocked || user.status === 'rejected') {
      return res.status(403).json({ message: 'This account is blocked. Please contact support.' });
    }

    const isPendingSetup = !user.password_hash || user.password_hash === '!pending-no-password' || !user.password_hash.startsWith('$2b$');
    if (isPendingSetup) {
      return res.status(403).json({
        message: 'This account has no password set. Please contact an administrator.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    if (String(user.status || '').toLowerCase() === 'pending' && !user.email_verified_at) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Verify your email address before continuing.'
      });
    }

    if (String(user.status || '').toLowerCase() === 'pending') {
      return res.status(403).json({ message: 'Your account is pending approval. Please wait for an administrator to approve it.' });
    }

    req.session.user = { id: user.user_id, email: user.username };
    return res.status(200).json({ message: 'Login successful!', user: { email: user.username } });
  } catch (err) {
    console.error('Login server error:', err);
    return res.status(500).json({ message: 'Internal server error while logging in.' });
  }
});

app.post("/api/auth/logout", (req, res) => {
  req.session = null;
  res.clearCookie("hope_session", { path: "/" });
  res.status(200).json({ message: "Logged out successfully." });
});

app.get("/api/auth/me", async (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { data: user, error } = await supabase
    .from('app_user')
    .select('user_id, username, email, first_name, last_name, status, is_blocked, role (role_name)')
    .eq('user_id', req.session.user.id)
    .maybeSingle();

  if (error || !user || user.is_blocked || user.status === 'rejected') {
    req.session = null;
    res.clearCookie("hope_session", { path: '/' });
    return res.status(401).json({ message: "Account is blocked or rejected." });
  }

  const userPayload = {
    id: user.user_id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    roleName: user.role?.role_name || 'User'
  };

  req.session.user = { ...req.session.user, ...userPayload };
  return res.json({ user: userPayload });
});

app.get('/api/auth/me/rights', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user.id;

    const { data: userRecord, error: userError } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', userId)
      .maybeSingle();

    if (userError) throw userError;

    const roleName = userRecord?.role?.role_name;
    const isSuperadmin = isSuperadminRole(roleName);
    const isAdmin = isManagerRole(roleName);
    const isVisitorUser = String(roleName || '').trim().toLowerCase() === 'user';
    const rightsMap = isVisitorUser ? {} : await getUserRightsMap(userId);
    const humanResourcesRights = rightsMap['Human Resources'];
    const humanResourcesEnabled = isSuperadmin || isAdmin
      || humanResourcesRights?.enabled === true
      || humanResourcesRights?.can_read === true;

    res.json({
      isSuperadmin,
      isAdmin,
      moduleAccess: {
        humanResources: humanResourcesEnabled
      },
      rights: rightsMap
    });
  } catch (err) {
    console.error('Fetch me/rights error:', err);
    res.status(500).json({ message: 'Failed to fetch user permissions.' });
  }
});

// Roles Endpoint for Frontend Select Options
app.use('/api/admin', requireAuth, requireUserManagementAccess);

app.get('/api/admin/roles', requireAuth, async (req, res) => {
  try {
    const { data: roles, error } = await supabase
      .from('role')
      .select('role_id, role_name')
      .order('role_id', { ascending: true });

    if (error) throw error;
    res.json(roles);
  } catch (err) {
    console.error('Fetch roles error:', err);
    res.status(500).json({ message: `Database error: ${err.message}` });
  }
});

// User Management Endpoints
// 1. Get All Users
app.get('/api/admin/users', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.session.user?.id;
    if (!currentUserId) return res.status(401).json({ message: 'Unauthorized session.' });

    const { data: roles } = await supabase.from('role').select('role_id, role_name');
    const superadminRoleIdSet = new Set(
      (roles || []).filter(r => isSuperadminRole(r.role_name)).map(r => String(r.role_id))
    );

    const { data: currentUser } = await supabase
      .from('app_user')
      .select('user_id, role_id, role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    const currentRoleName = currentUser?.role?.role_name;
    const isCurrentSuperadmin = Boolean(
      isSuperadminRole(currentRoleName) ||
      (currentUser?.role_id && superadminRoleIdSet.has(String(currentUser.role_id)))
    );
    const isCurrentManager = isManagerRole(currentRoleName);

    const { data: users, error: fetchErr } = await supabase
      .from('app_user')
      .select('user_id, username, email, first_name, last_name, status, is_blocked, password_hash, is_deleted, role_id, role (role_name)')
      .order('user_id', { ascending: true });

    if (fetchErr) throw fetchErr;

    const formattedUsers = (users || [])
      .filter(u => u.is_deleted !== true)
      .filter(u => {
        const targetRoleName = u.role?.role_name;
        const targetIsSuperadmin = Boolean(
          isSuperadminRole(targetRoleName) ||
          (u.role_id && superadminRoleIdSet.has(String(u.role_id)))
        );

        if (!isCurrentSuperadmin && targetIsSuperadmin) return false;
        return true;
      })
      .map(u => {
        const targetRoleName = u.role?.role_name;
        const targetIsStaffOrUser = isStaffRole(targetRoleName, u.role_id);
        const userStatus = (u.status || '').toLowerCase();
        const isBlocked = u.is_blocked === true || userStatus === 'rejected' || userStatus === 'blocked';
        const isSelf = String(u.user_id) === String(currentUserId);

        const canManage = isCurrentSuperadmin || (isCurrentManager && targetIsStaffOrUser);

        return {
          id: u.user_id,
          email: u.email || u.username,
          firstName: u.first_name || '',
          lastName: u.last_name || '',
          roleId: u.role_id,
          roleName: targetRoleName || 'Staff',
          status: isBlocked ? 'rejected' : (u.status || 'active'),
          isPending: userStatus === 'pending',
          isBlocked: isBlocked,
          isPendingSetup: u.status === 'pending' || u.password_hash === '!pending-no-password',
          isSelf: isSelf,
          canEdit: isCurrentSuperadmin || (canManage && !isSelf),
          canBlock: canManage && !isSelf,
          canDelete: isCurrentSuperadmin && !isSelf,
          canChangeRole: isCurrentSuperadmin
        };
      });

    res.json(formattedUsers);
  } catch (err) {
    console.error('Fetch users error:', err);
    res.status(500).json({ message: `Database error: ${err.message}` });
  }
});

// 2. Add New User
app.post('/api/admin/users', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.session.user?.id;
    const { data: requester } = await supabase
      .from('app_user')
      .select('role(role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    if (isStaffRole(requester?.role?.role_name)) {
      return res.status(403).json({ message: 'Action denied: Staff members cannot create users.' });
    }

    const { email, firstName, lastName } = req.body;
    if (!email || !firstName || !lastName) {
      return res.status(400).json({ message: 'First name, last name, and email are required.' });
    }

    const cleanedEmail = email.trim().toLowerCase();
    const { data: existingUser } = await supabase
      .from('app_user')
      .select('username')
      .or(`email.eq.${cleanedEmail},username.eq.${cleanedEmail}`)
      .maybeSingle();

    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }

    const { defaultUserRoleId } = await getRoleConfig();
    if (!defaultUserRoleId) {
      return res.status(500).json({ message: 'The default User role is not configured.' });
    }

    const { data: newUser, error: insertError } = await supabase
      .from('app_user')
      .insert([{
        username: cleanedEmail,
        email: cleanedEmail,
        password_hash: '!pending-no-password',
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        role_id: defaultUserRoleId,
        status: 'pending',
        is_blocked: false,
        is_deleted: false
      }])
      .select()
      .single();

    if (insertError) throw insertError;
    res.status(201).json({ message: 'User created successfully!', user: newUser });
  } catch (err) {
    console.error('Add user error:', err);
    res.status(500).json({ message: err.message || 'Failed to add user.' });
  }
});

// 3. Edit User Details
app.put('/api/admin/users/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.session.user?.id;
    const { email, firstName, lastName, roleId } = req.body;

    const { data: requester } = await supabase
      .from('app_user')
      .select('role(role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    const requesterRole = requester?.role?.role_name;

    if (isStaffRole(requesterRole)) {
      return res.status(403).json({ message: 'Action denied: Staff members cannot edit accounts.' });
    }

    const { data: targetUser } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', id)
      .maybeSingle();

    if (isManagerRole(requesterRole) && !isStaffRole(targetUser?.role?.role_name)) {
      return res.status(403).json({ message: 'Action denied: Managers can only edit Staff accounts.' });
    }

    const cleanedEmail = email.trim().toLowerCase();
    const updateData = {
      username: cleanedEmail,
      email: cleanedEmail,
      first_name: firstName.trim(),
      last_name: lastName.trim()
    };

    if (roleId) {
      if (!isSuperadminRole(requesterRole) && String(roleId) === '4') {
        return res.status(403).json({ message: 'Action denied: Only Superadmins can assign the Superadmin role.' });
      }
      updateData.role_id = roleId;
    }

    const { error: updateError } = await supabase
      .from('app_user')
      .update(updateData)
      .eq('user_id', id);

    if (updateError) throw updateError;
    res.json({ message: 'User updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update user.' });
  }
});

// 4. Approve Pending User
app.patch('/api/admin/users/:id/approve', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.session.user?.id;
    const { data: requester } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    const requesterRole = requester?.role?.role_name;
    if (isStaffRole(requesterRole)) {
      return res.status(403).json({ message: 'Action denied: Staff members cannot approve users.' });
    }

    const { data: targetUser } = await supabase
      .from('app_user')
      .select('status, email_verified_at, role_id, role (role_name)')
      .eq('user_id', id)
      .maybeSingle();

    if (!targetUser) return res.status(404).json({ message: 'User not found.' });
    if (String(targetUser.status || '').toLowerCase() !== 'pending') {
      return res.status(409).json({ message: 'Only pending users can be approved.' });
    }
    if (!targetUser.email_verified_at) {
      return res.status(409).json({ message: 'This user must verify their email before approval.' });
    }

    if (isManagerRole(requesterRole) && !isStaffRole(targetUser?.role?.role_name, targetUser?.role_id)) {
      return res.status(403).json({ message: 'Action denied: Managers can only approve Staff accounts.' });
    }

    const { error: updateError } = await supabase
      .from('app_user')
      .update({ status: 'active', is_blocked: false })
      .eq('user_id', id);

    if (updateError) throw updateError;
    res.json({ message: 'User account has been approved and activated.' });
  } catch (err) {
    console.error('Approve user error:', err);
    res.status(500).json({ message: err.message || 'Failed to approve user.' });
  }
});

// Reject a pending user
app.patch('/api/admin/users/:id/reject', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.session.user?.id;
    const { data: requester, error: requesterError } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    if (requesterError) throw requesterError;
    const requesterRole = requester?.role?.role_name;
    if (isStaffRole(requesterRole)) {
      return res.status(403).json({ message: 'Action denied: Staff members cannot reject users.' });
    }

    const { data: targetUser, error: targetError } = await supabase
      .from('app_user')
      .select('status, role_id, role (role_name)')
      .eq('user_id', id)
      .maybeSingle();

    if (targetError) throw targetError;
    if (!targetUser) return res.status(404).json({ message: 'User not found.' });
    if (String(targetUser.status || '').toLowerCase() !== 'pending') {
      return res.status(409).json({ message: 'Only pending users can be rejected.' });
    }
    if (isManagerRole(requesterRole) && !isStaffRole(targetUser.role?.role_name, targetUser.role_id)) {
      return res.status(403).json({ message: 'Action denied: Managers can only reject Staff accounts.' });
    }

    const { error: updateError } = await supabase
      .from('app_user')
      .update({ status: 'rejected', is_blocked: true })
      .eq('user_id', id);

    if (updateError) throw updateError;
    res.json({ message: 'User account has been rejected.' });
  } catch (err) {
    console.error('Reject user error:', err);
    res.status(500).json({ message: err.message || 'Failed to reject user.' });
  }
});

// 5. Update User Role
app.patch('/api/admin/users/:id/role', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.session.user?.id;
    const { data: requester } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    if (!isSuperadminRole(requester?.role?.role_name)) {
      return res.status(403).json({ message: 'Action denied: Only Superadmins can change user roles.' });
    }

    const { id } = req.params;
    const { roleId } = req.body;
    const { superadminRoleId } = await getRoleConfig();
    const { data: targetUser } = await supabase.from('app_user').select('role_id').eq('user_id', id).maybeSingle();

    const isCurrentlySuperadmin = String(targetUser?.role_id) === String(superadminRoleId);
    if (isCurrentlySuperadmin && String(roleId) !== String(superadminRoleId)) {
      const activeSuperadmins = await countActiveSuperadmins(superadminRoleId);
      if (activeSuperadmins <= 1) {
        return res.status(400).json({ message: 'Action denied: Cannot demote the last remaining Superadmin.' });
      }
    }

    const { error: updateError } = await supabase.from('app_user').update({ role_id: roleId }).eq('user_id', id);
    if (updateError) throw updateError;
    res.json({ message: 'User role updated successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update role.' });
  }
});

// 6. Block / Unblock User
app.patch('/api/admin/users/:id/block', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { isBlocked } = req.body;
    const currentUserId = req.session.user?.id;
    const { data: requester } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    const requesterRole = requester?.role?.role_name;
    if (isStaffRole(requesterRole)) {
      return res.status(403).json({ message: 'Action denied: Staff members cannot block accounts.' });
    }

    const { data: targetUser } = await supabase
      .from('app_user')
      .select('user_id, role_id, role (role_name)')
      .eq('user_id', id)
      .maybeSingle();

    if (!targetUser) return res.status(404).json({ message: 'User not found.' });

    if (isManagerRole(requesterRole) && !isStaffRole(targetUser?.role?.role_name)) {
      return res.status(403).json({ message: 'Action denied: Managers can only block Staff accounts.' });
    }

    const { superadminRoleId } = await getRoleConfig();
    if (isBlocked && String(targetUser.role_id) === String(superadminRoleId)) {
      const activeSuperadmins = await countActiveSuperadmins(superadminRoleId);
      if (activeSuperadmins <= 1) {
        return res.status(400).json({ message: 'Action denied: Cannot block the last active Superadmin.' });
      }
    }

    const newStatus = isBlocked ? 'rejected' : 'active';
    const { error: updateError } = await supabase
      .from('app_user')
      .update({ status: newStatus, is_blocked: isBlocked })
      .eq('user_id', id);

    if (updateError) throw updateError;
    res.json({ message: `User status changed to ${newStatus}.` });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update block status.' });
  }
});

// 7. Soft-Delete User
app.delete('/api/admin/users/:id', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.session.user?.id;
    const { data: requester } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    if (!isSuperadminRole(requester?.role?.role_name)) {
      return res.status(403).json({ message: 'Action denied: Only Superadmins can delete user accounts.' });
    }

    const { id } = req.params;
    const { superadminRoleId } = await getRoleConfig();
    const { data: targetUser } = await supabase.from('app_user').select('role_id').eq('user_id', id).maybeSingle();

    if (String(targetUser?.role_id) === String(superadminRoleId)) {
      const activeSuperadmins = await countActiveSuperadmins(superadminRoleId);
      if (activeSuperadmins <= 1) {
        return res.status(400).json({ message: 'Action denied: Cannot delete the last remaining Superadmin.' });
      }
    }

    const { error: deleteError } = await supabase.from('app_user').update({ is_deleted: true }).eq('user_id', id);
    if (deleteError) throw deleteError;
    res.json({ message: 'User account deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete user.' });
  }
});

// 8. User Rights Endpoint 
app.get('/api/admin/users/:id/rights', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { data: requester, error: requesterError } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', req.session.user.id)
      .maybeSingle();
    if (requesterError) throw requesterError;

    const { data: targetUser, error: targetError } = await supabase
      .from('app_user')
      .select('role_id, role (role_name)')
      .eq('user_id', id)
      .maybeSingle();
    if (targetError) throw targetError;
    if (!targetUser) return res.status(404).json({ message: 'User not found.' });

    const requesterRole = requester?.role?.role_name;
    if (
      !isSuperadminRole(requesterRole)
      && isManagerRole(requesterRole)
      && !isStaffRole(targetUser.role?.role_name, targetUser.role_id)
    ) {
      return res.status(403).json({ message: 'Managers can only view rights for Staff accounts.' });
    }

    const { data: rights, error } = await supabase
      .from('user_rights')
      .select('*')
      .eq('user_id', id);

    if (error) throw error;

    const rightsMap = {};
    (rights || []).forEach(r => {
      const granular = parseGranularPermissions(r.granular_permission);

      const modKey = r.module_name;
      rightsMap[modKey] = {
        module_name: modKey,
        enabled: typeof r.enabled === 'boolean' ? r.enabled : Boolean(r.can_read),
        can_create: Boolean(r.can_create),
        can_read: Boolean(r.can_read),
        can_update: Boolean(r.can_update),
        can_delete: Boolean(r.can_delete),
        granular_permission: granular,
        ...granular
      };
    });

    res.json({ userId: id, rights: rightsMap });
  } catch (err) {
    console.error('Fetch user rights error:', err);
    res.status(500).json({ message: err.message || 'Failed to fetch user rights.' });
  }
});

// 9. Update User Rights Endpoint
app.post('/api/admin/users/:id/rights', requireAuth, async (req, res) => {
  try {
    const currentUserId = req.session.user?.id;
    const targetUserId = req.params.id;

    // Handle payload whether array or wrapped in updatedRights
    const updatedRights = Array.isArray(req.body) ? req.body : req.body.updatedRights;

    if (!Array.isArray(updatedRights)) {
      return res.status(400).json({ message: 'Invalid payload.' });
    }

    const { data: requester } = await supabase
      .from('app_user')
      .select('role (role_name)')
      .eq('user_id', currentUserId)
      .maybeSingle();

    const requesterRole = requester?.role?.role_name;
    const isAuthorized = isSuperadminRole(requesterRole) || isManagerRole(requesterRole);

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Action denied: Only Admins or Superadmins can assign user rights.' });
    }

    const { data: targetUser, error: targetError } = await supabase
      .from('app_user')
      .select('role_id, role (role_name)')
      .eq('user_id', targetUserId)
      .maybeSingle();
    if (targetError) throw targetError;
    if (!targetUser) return res.status(404).json({ message: 'User not found.' });
    if (
      !isSuperadminRole(requesterRole)
      && isManagerRole(requesterRole)
      && !isStaffRole(targetUser.role?.role_name, targetUser.role_id)
    ) {
      return res.status(403).json({ message: 'Managers can only assign rights to Staff accounts.' });
    }

    const { data: previousRights, error: previousRightsError } = await supabase
      .from('user_rights')
      .select('*')
      .eq('user_id', targetUserId);

    if (previousRightsError) throw previousRightsError;

    const upsertPayload = updatedRights.map(r => {
      const isEnabled = Boolean(r.enabled);
      const permissions = Object.entries(r).filter(([key, value]) => key.startsWith('can_') && value === true);
      const hasPermission = pattern => permissions.some(([key]) => pattern.test(key));

      return {
        user_id: targetUserId,
        module_name: r.module_name,
        granular_permission: Object.fromEntries(
          Object.entries(r)
            .filter(([key]) => key.startsWith('can_') && !['can_create', 'can_read', 'can_update', 'can_delete'].includes(key))
            .map(([key, value]) => [key, isEnabled && value === true])
        ),
        can_create: isEnabled && (Boolean(r.can_create) || hasPermission(/^can_(add|create)_/)),
        can_read: isEnabled,
        can_update: isEnabled && (Boolean(r.can_update) || hasPermission(/^can_(edit|update)_/)),
        can_delete: isEnabled && (Boolean(r.can_delete) || hasPermission(/^can_delete_/)),
        updated_at: new Date().toISOString()
      };
    });

    const { error: upsertError } = await supabase
      .from('user_rights')
      .upsert(upsertPayload, { onConflict: 'user_id, module_name' });

    if (upsertError) throw upsertError;

    const { data: auditEntry, error: auditError } = await supabase
      .from('audit_log')
      .insert({
        table_name: 'user_rights',
        action: 'EDIT',
        record_key: String(targetUserId),
        old_values: { user_id: targetUserId, rights: previousRights || [] },
        new_values: { user_id: targetUserId, rights: updatedRights },
        action_by: String(currentUserId)
      })
      .select('audit_id')
      .single();

    if (auditError) {
      console.error('User rights were updated, but audit logging failed:', auditError);
      return res.status(500).json({
        message: 'User rights were saved, but the audit log could not be recorded. Contact an administrator.'
      });
    }
    if (!auditEntry) {
      console.error('User rights were updated, but the audit insert returned no audit row.');
      return res.status(500).json({
        message: 'User rights were saved, but the audit log did not confirm a recorded row.'
      });
    }

    res.json({ message: 'User rights updated and audit entry recorded.', auditId: auditEntry.audit_id });
  } catch (err) {
    console.error('Update user rights error:', err);
    res.status(500).json({ message: err.message || 'Failed to update user rights.' });
  }
});

// Server Initialization
async function verifyConnection() {
  console.log("Checking connection...");
  const { error } = await supabase.from("test").select("*").limit(1);
  if (!error || error.code === "PGRST205") {
    console.log("Supabase connection OK");
  } else {
    console.error("Connection failed:", error.message);
    process.exit(1);
  }
}

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  verifyConnection().then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  });
}

module.exports = app;