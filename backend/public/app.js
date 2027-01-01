/* MGM ISP Frontend - Connected to Backend API */
const API = window.MGM_API_BASE;

let currentPage = 'dashboard';
let cache = {}; // simple cache for dropdowns

const rolePermissions = {
  Customer: {
    dashboard: ['read'], customers: ['read', 'update'], packages: ['read'],
    subscriptions: ['read'], payments: ['read'], invoices: ['read'],
    complaints: ['read', 'create', 'update']
  }
};
let currentUser = null;
function can(resource, action) {
  if (currentUser?.role === 'Admin') return true;
  if (resource === 'dashboard' && action === 'read') return true;
  if (resource === 'customers' && ['read', 'create'].includes(action)) return true;
  return Boolean(rolePermissions[currentUser?.role]?.[resource]?.includes(action));
}
function endpointForPage(page) {
  if (page === 'dashboard' || page === 'reports') return page;
  if (page === 'customers') return 'customers';
  return pageConfig[page]?.endpoint || null;
}
function canOpenPage(page) {
  const resource = endpointForPage(page);
  return resource && can(resource, 'read');
}

// ===================== API HELPERS =====================
async function api(path, method = 'GET', body = null) {
  const user = JSON.parse(sessionStorage.getItem('mgmUser') || 'null');
  const headers = { 'Content-Type': 'application/json' };
  if (user?.token) headers.Authorization = `Bearer ${user.token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${API}${path}`, opts);
  const json = await res.json();
  if (res.status === 401 && path !== '/login') {
    sessionStorage.removeItem('mgmUser');
    window.location.replace('login.html');
  }
  if (!json.success) throw new Error(json.message || 'API error');
  return json.data;
}

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, m =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])
  );
}
function money(n) { return '$' + Number(n || 0).toFixed(2); }
function badge(v) {
  const x = String(v || '').toLowerCase();
  const c =
    x.includes('active') || x.includes('paid') || x.includes('completed') || x.includes('online') || x.includes('resolved') || x.includes('connected') ? 'green' :
    x.includes('pending') || x.includes('scheduled') || x.includes('promotion') || x.includes('progress') || x.includes('maintenance') ? 'orange' :
    x.includes('expired') || x.includes('overdue') || x.includes('inactive') || x.includes('suspended') || x.includes('offline') || x.includes('disconnected') || x.includes('cancel') || x.includes('failed') ? 'red' : 'gray';
  return `<span class="badge ${c}">${esc(v)}</span>`;
}
function toast(msg, type = 'ok') {
  const d = document.createElement('div');
  d.className = 'toast ' + (type === 'err' ? 'err' : 'ok');
  d.textContent = msg;
  document.getElementById('toastWrap').appendChild(d);
  setTimeout(() => d.remove(), 2600);
}
function table(headers, rows) {
  return `<div class="table-card"><div class="table-wrap"><table class="table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td colspan="${headers.length}" class="empty">No data found.</td></tr>`}</tbody></table></div></div>`;
}
function pageHead(title, desc, button = '') {
  return `<div class="page-head"><div><h1>${title}</h1><p>${desc}</p></div><div class="actions">${button}</div></div>`;
}
function btn(label, fn, cls = '') {
  return `<button class="btn ${cls}" onclick="${fn}">${label}</button>`;
}
function openModal(title, body, saveFn) {
  document.getElementById('modal').innerHTML = `
    <div class="modal-head"><h2>${title}</h2><button class="close" onclick="closeModal()">✕</button></div>
    ${body}
    <div class="modal-foot">
      <button class="btn" onclick="closeModal()">Cancel</button>
      <button class="btn primary" onclick="${saveFn}">Save</button>
    </div>`;
  document.getElementById('modalBackdrop').classList.remove('hidden');
}
function closeModal() {
  document.getElementById('modalBackdrop').classList.add('hidden');
}
function field(label, name, value = '', type = 'text', extra = '') {
  return `<div class="field"><label>${label}</label><input id="f_${name}" type="${type}" value="${esc(value)}" ${extra}></div>`;
}
function selectField(label, name, options, value = '') {
  return `<div class="field"><label>${label}</label><select id="f_${name}">${options.map(o => {
    const val = typeof o === 'object' ? o.value : o;
    const lab = typeof o === 'object' ? o.label : o;
    return `<option value="${esc(val)}" ${String(val) === String(value) ? 'selected' : ''}>${esc(lab)}</option>`;
  }).join('')}</select></div>`;
}
function v(n) { return document.getElementById('f_' + n)?.value || ''; }

// ===================== DASHBOARD =====================
async function dashboard() {
  try {
    const d = await api('/dashboard');
    const stats = [
      `<div class="card stat"><div class="label">Total Customers</div><div class="value">${d.totalCustomers}</div><div class="trend">↗ Customer records</div><div class="stat-icon">♙</div></div>`,
      `<div class="card stat"><div class="label">Active Subscriptions</div><div class="value">${d.activeSubscriptions}</div><div class="trend">↗ Active services</div><div class="stat-icon">↻</div></div>`,
      can('payments', 'read') ? `<div class="card stat"><div class="label">Paid This Month</div><div class="value">${money(d.paidThisMonth)}</div><div class="trend">↗ Payment records</div><div class="stat-icon">$</div></div>` : '',
      `<div class="card stat"><div class="label">Online Networks</div><div class="value">${d.onlineNetworks}/${d.totalNetworks}</div><div class="trend">${d.openCases} open support cases</div><div class="stat-icon">⌁</div></div>`
    ].filter(Boolean).join('');
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const revenue = d.monthlyRevenue || Array(12).fill(0);
    const maxRevenue = Math.max(...revenue, 1);
    const revenuePanel = can('payments', 'read') ? `<div class="card chart-card"><div class="card-title"><h3>Monthly Revenue</h3><span class="muted">${d.year}</span></div>
          <div class="chart">${revenue.map(n => `<div class="bar" style="height:${n ? Math.max(n / maxRevenue * 100, 2) : 0}%"><span>${money(n)}</span></div>`).join('')}</div>
          <div class="bar-labels">${months.map(x => `<span>${x}</span>`).join('')}</div>
        </div>` : '';
    const invoiceSummary = can('invoices', 'read') ? `<div class="progress-row"><div class="progress-head"><span>Invoices Paid</span><b>${d.paidInvoices}/${d.totalInvoices}</b></div><div class="progress"><i style="width:${d.totalInvoices ? d.paidInvoices / d.totalInvoices * 100 : 0}%"></i></div></div>` : '';
    return pageHead('Dashboard', 'Overview of MGM ISP operations') +
      `<div class="grid grid-4">${stats}</div>
      <div class="grid ${can('payments', 'read') ? 'grid-2' : ''}" style="margin-top:16px">
        ${revenuePanel}
        <div class="card chart-card"><div class="card-title"><h3>System Summary</h3><span class="muted">Live from database</span></div>
          <div class="progress-row"><div class="progress-head"><span>Customers Active</span><b>${d.activeCustomers}/${d.totalCustomers}</b></div><div class="progress"><i style="width:${d.totalCustomers ? d.activeCustomers / d.totalCustomers * 100 : 0}%"></i></div></div>
          <div class="progress-row"><div class="progress-head"><span>Network Online</span><b>${d.onlineNetworks}/${d.totalNetworks}</b></div><div class="progress"><i style="width:${d.totalNetworks ? d.onlineNetworks / d.totalNetworks * 100 : 0}%"></i></div></div>
          ${invoiceSummary}
          <div class="notice">Connected to MongoDB via API. Changes are saved in the database.</div>
        </div>
      </div>
      ${can('customers', 'read') ? `<div class="card" style="margin-top:16px"><div class="card-title"><h3>Recent Activity</h3>${btn('View Customers', "go('customers')")}</div>
        ${table(['Customer', 'Package', 'Status', 'Register Date'],
          (d.recentCustomers || []).map(c => `<tr>
            <td><b>${esc(c.name)}</b><br><span class="muted">${esc(c.code)}</span></td>
            <td>${esc(c.package_name || '—')}</td>
            <td>${badge(c.status)}</td>
            <td>${esc(c.register_date ? String(c.register_date).slice(0,10) : '—')}</td>
          </tr>`).join('')
        )}
      </div>` : ''}`;
  } catch (e) {
    return pageHead('Dashboard', 'Error loading data') + `<div class="card"><p style="color:red">${esc(e.message)}. Is the backend running on port 3000?</p></div>`;
  }
}

// ===================== CUSTOMERS =====================
async function customers() {
  try {
    const arr = await api('/customers');
    const actionsAllowed = can('customers', 'update') || can('customers', 'delete');
    const q = (document.getElementById('globalSearch')?.value || '').toLowerCase();
    const filtered = arr.filter(x => Object.values(x).join(' ').toLowerCase().includes(q));
    const rows = filtered.map(c => `<tr>
      <td>${esc(c.code)}</td>
      <td><b>${esc(c.name)}</b><br><span class="muted">${esc(c.email)}</span></td>
      <td>${esc(c.phone)}</td>
      <td>${esc(c.type)}</td>
      <td>${badge(c.status)}</td>
      <td>${esc(c.register_date ? String(c.register_date).slice(0,10) : '')}</td>
      ${actionsAllowed ? `<td class="action-cell">${can('customers', 'update') ? btn('Edit', `editCustomer(${c.id})`, 'small') : ''}${can('customers', 'delete') ? btn('Delete', `deleteItem('customers',${c.id})`, 'small danger') : ''}</td>` : ''}
    </tr>`).join('');
    const headers = ['Code', 'Customer', 'Phone', 'Type', 'Status', 'Register Date'];
    if (actionsAllowed) headers.push('Actions');
    return pageHead('Customer Management', 'Manage customer registration, contacts, addresses and status', can('customers', 'create') ? btn('+ Add Customer', 'addCustomer()', 'primary') : '') +
      `<div class="card table-card"><div class="table-tools">
        <input id="globalSearch" class="search" placeholder="Search customer..." value="${esc(q)}" oninput="render()">
        <select class="filter" onchange="filterTable(this)"><option>All Status</option><option>Active</option><option>Inactive</option><option>Suspended</option><option>Pending</option></select>
      </div>${table(headers, rows)}</div>`;
  } catch (e) {
    return pageHead('Customers', '') + `<div class="card"><p style="color:red">${esc(e.message)}</p></div>`;
  }
}
function customerForm(c = {}) {
  const types = ['Individual', 'Business', 'Organization'];
  const statuses = ['Active', 'Inactive', 'Suspended', 'Pending'];
  const accountFields = c.id ? '' : `
    ${field('Login Username', 'account_username', '', 'text', 'autocomplete="username" minlength="3"')}
    ${field('Login Password', 'account_password', '', 'password', 'autocomplete="new-password" minlength="12"')}
  `;
  return `<div class="form-grid">
    ${field('Customer Code (optional)', 'code', c.code || '')}
    ${field('Customer Name', 'name', c.name || '')}
    ${selectField('Gender', 'gender', ['Male', 'Female', 'Other'], c.gender || 'Male')}
    ${selectField('Customer Type', 'type', types, c.type || 'Individual')}
    ${field('Phone', 'phone', c.phone || '')}
    ${field('Email', 'email', c.email || '', 'email')}
    ${selectField('Status', 'status', statuses, c.status || 'Active')}
    ${field('Register Date', 'register_date', c.register_date ? String(c.register_date).slice(0,10) : new Date().toISOString().slice(0,10), 'date')}
    ${accountFields}
    ${field('Address', 'address', c.address || '', 'text', "class='full'")}
  </div>`;
}
async function addCustomer() {
  if (!can('customers', 'create')) { toast('You do not have permission to add customers', 'err'); return; }
  openModal('Add Customer', customerForm(), 'saveCustomer(null)');
}
async function editCustomer(id) {
  if (!can('customers', 'update')) { toast('You do not have permission to edit customers', 'err'); return; }
  try {
    const c = await api('/customers/' + id);
    openModal('Edit Customer', customerForm(c), `saveCustomer(${id})`);
  } catch (e) { toast(e.message, 'err'); }
}
async function saveCustomer(id) {
  if (!can('customers', id ? 'update' : 'create')) { toast('You do not have permission to save customers', 'err'); return; }
  const o = {
    code: v('code'), name: v('name'), gender: v('gender'), phone: v('phone'),
    email: v('email'), address: v('address'), type: v('type'), status: v('status'),
    register_date: v('register_date')
  };
  if (!o.name) { toast('Customer name is required', 'err'); return; }
  if (!id) {
    o.account_username = v('account_username');
    o.account_password = v('account_password');
    if (o.account_username.trim().length < 3) { toast('Login username must be at least 3 characters', 'err'); return; }
    if (o.account_password.length < 12) { toast('Login password must be at least 12 characters', 'err'); return; }
  }
  try {
    if (id) await api('/customers/' + id, 'PUT', o);
    else await api('/customers', 'POST', o);
    closeModal(); render(); toast(id ? 'Customer updated' : 'Customer added');
  } catch (e) { toast(e.message, 'err'); }
}

// ===================== GENERIC PAGES =====================
const pageConfig = {
  packages: {
    title: 'Internet Package Management', desc: 'Manage packages, types, speeds, durations and benefits',
    endpoint: 'packages',
    fields: [
      { key: 'code', label: 'Code' }, { key: 'name', label: 'Package Name' },
      { key: 'type', label: 'Type' }, { key: 'speed', label: 'Speed' },
      { key: 'price', label: 'Price' }, { key: 'duration', label: 'Duration' },
      { key: 'status', label: 'Status' }
    ]
  },
  subscriptions: {
    title: 'Subscription Management', desc: 'Manage customer subscriptions, changes and renewals',
    endpoint: 'subscriptions',
    fields: [
      { key: 'code', label: 'Code' },
      { key: 'customer', inputKey: 'customer_id', optionsEndpoint: 'customers', optionLabel: 'name', label: 'Customer' },
      { key: 'package', inputKey: 'package_id', optionsEndpoint: 'packages', optionLabel: 'name', label: 'Package' },
      { key: 'start_date', label: 'Start Date', type: 'date' },
      { key: 'end_date', label: 'End Date', type: 'date' }, { key: 'status', label: 'Status' }
    ]
  },
  installations: {
    title: 'Installation Management', desc: 'Schedule installations and assign technicians',
    endpoint: 'installations',
    fields: [
      { key: 'code', label: 'Code' },
      { key: 'customer', inputKey: 'customer_id', optionsEndpoint: 'customers', optionLabel: 'name', label: 'Customer' },
      { key: 'install_date', label: 'Date', type: 'date' }, { key: 'address', label: 'Address' },
      { key: 'technician', label: 'Technician' }, { key: 'status', label: 'Status' }
    ]
  },
  network: {
    title: 'Network Management', desc: 'Manage networks, locations and network status',
    endpoint: 'networks',
    fields: [
      { key: 'code', label: 'Code' }, { key: 'name', label: 'Network' },
      { key: 'type', label: 'Type' }, { key: 'location', label: 'Location' },
      { key: 'status', label: 'Status' }
    ]
  },
  routers: {
    title: 'Router Management', desc: 'Manage routers, models, IP addresses and network links',
    endpoint: 'routers',
    fields: [
      { key: 'code', label: 'Code' },
      { key: 'name', label: 'Router Name' },
      { key: 'model', label: 'Model' },
      { key: 'ip', label: 'IP Address' },
      { key: 'network', inputKey: 'network_id', optionsEndpoint: 'networks', optionLabel: 'name', label: 'Network' },
      { key: 'status', label: 'Status' }
    ]
  },
  monitoring: {
    title: 'Internet Service Monitoring', desc: 'Monitor download, upload, signal, latency and packet loss',
    endpoint: 'monitoring',
    fields: [
      { key: 'recorded_at', label: 'Date / Time', type: 'datetime-local' },
      { key: 'network', inputKey: 'network_id', optionsEndpoint: 'networks', optionLabel: 'name', label: 'Network' },
      { key: 'download', label: 'Download' }, { key: 'upload', label: 'Upload' },
      { key: 'connection_status', label: 'Connection' }, { key: 'latency', label: 'Latency' },
      { key: 'packet_loss', label: 'Packet Loss' }
    ]
  },
  support: {
    title: 'Call Center & Customer Support', desc: 'Manage complaints, support requests and resolutions',
    endpoint: 'complaints',
    fields: [
      { key: 'code', label: 'Code' },
      { key: 'customer', inputKey: 'customer_id', optionsEndpoint: 'customers', optionLabel: 'name', label: 'Customer' },
      { key: 'type', label: 'Type' }, { key: 'complaint_date', label: 'Date', type: 'date' },
      { key: 'description', label: 'Description' },
      { key: 'status', label: 'Status' }, { key: 'staff_assigned', label: 'Assigned Staff' }
    ]
  },
  payments: {
    title: 'Payment Management', desc: 'Manage customer payments, methods and payment status',
    endpoint: 'payments',
    fields: [
      { key: 'code', label: 'Code' },
      { key: 'customer', inputKey: 'customer_id', optionsEndpoint: 'customers', optionLabel: 'name', label: 'Customer' },
      { key: 'subscription', inputKey: 'subscription_id', optionsEndpoint: 'subscriptions', optionLabel: 'code', label: 'Subscription' },
      { key: 'payment_date', label: 'Date', type: 'date' },
      { key: 'amount', label: 'Amount', type: 'number' }, { key: 'method', label: 'Method' },
      { key: 'status', label: 'Status' }
    ]
  },
  invoices: {
    title: 'Invoice Management', desc: 'Manage invoices, invoice details, due dates and status',
    endpoint: 'invoices',
    fields: [
      { key: 'number', label: 'Invoice No.' },
      { key: 'customer', inputKey: 'customer_id', optionsEndpoint: 'customers', optionLabel: 'name', label: 'Customer' },
      { key: 'invoice_date', label: 'Date', type: 'date' }, { key: 'due_date', label: 'Due Date', type: 'date' },
      { key: 'total', label: 'Total', type: 'number' }, { key: 'status', label: 'Status' }
    ]
  },
  staff: {
    title: 'Staff Management', desc: 'Manage staff, departments, positions and status',
    endpoint: 'staff',
    fields: [
      { key: 'code', label: 'Code' }, { key: 'name', label: 'Staff Name' },
      { key: 'department', label: 'Department' }, { key: 'position', label: 'Position' },
      { key: 'level', label: 'Level' }, { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status' }
    ]
  },
  security: {
    title: 'Security & Access Control', desc: 'Manage users, roles and login history',
    endpoint: 'users',
    fields: [
      { key: 'username', label: 'Username' },
      { key: 'customer', inputKey: 'customer_id', optionsEndpoint: 'customers', optionLabel: 'name', label: 'Customer' },
      { key: 'role', label: 'Role (Admin or Customer)' },
      { key: 'status', label: 'Status' },
      { key: 'last_login', label: 'Last Login', form: false }
    ]
  },
  promotions: {
    title: 'Promotion & Customer Benefits', desc: 'Manage promotions and customer benefits',
    endpoint: 'promotions',
    fields: [
      { key: 'code', label: 'Code' }, { key: 'name', label: 'Promotion' },
      { key: 'type', label: 'Type' }, { key: 'value', label: 'Value' },
      { key: 'start_date', label: 'Start' }, { key: 'end_date', label: 'End' },
      { key: 'status', label: 'Status' }
    ]
  }
};

async function genericPage(pageKey) {
  const cfg = pageConfig[pageKey];
  if (!cfg) return pageHead('MGM ISP', 'Module not found');
  try {
    const arr = await api('/' + cfg.endpoint);
    const headers = cfg.fields.map(f => f.label);
    const hasActions = can(cfg.endpoint, 'create') || can(cfg.endpoint, 'update') || can(cfg.endpoint, 'delete');
    const rows = arr.map(x => {
      const cells = cfg.fields.map(f => {
        let val = x[f.key];
        if (f.key === 'status' || f.key.toLowerCase().includes('status')) return `<td>${badge(val)}</td>`;
        if (val && (f.key.includes('date') || f.key === 'recorded_at' || f.key === 'last_login')) {
          val = String(val).replace('T', ' ').slice(0, 19);
        }
        return `<td>${esc(val ?? '—')}</td>`;
      }).join('');
      const actions = `${can(cfg.endpoint, 'update') ? btn('Edit', `editGeneric('${pageKey}',${x.id})`, 'small') : ''}${can(cfg.endpoint, 'delete') ? btn('Delete', `deleteItem('${cfg.endpoint}',${x.id})`, 'small danger') : ''}`;
      return `<tr>${cells}${hasActions ? `<td class="action-cell">${actions}</td>` : ''}</tr>`;
    }).join('');
    const headersWithActions = hasActions ? [...headers, 'Actions'] : headers;
    return pageHead(cfg.title, cfg.desc, can(cfg.endpoint, 'create') ? btn('+ Add Record', `addGeneric('${pageKey}')`, 'primary') : '') +
      `<div class="card table-card"><div class="table-tools">
        <input class="search" placeholder="Search..." oninput="tableSearch(this)">
        <span class="muted">${arr.length} records</span>
      </div>${table(headersWithActions, rows)}</div>`;
  } catch (e) {
    return pageHead(cfg.title, '') + `<div class="card"><p style="color:red">${esc(e.message)}</p></div>`;
  }
}

async function genericForm(cfg, record = {}) {
  const fields = await Promise.all(cfg.fields.filter(f => f.form !== false).map(async f => {
    const inputKey = f.inputKey || f.key;
    let value = record[inputKey] ?? '';
    if (f.type === 'datetime-local' && value) value = String(value).replace(' ', 'T').slice(0, 16);
    if (f.optionsEndpoint) {
      const options = await api('/' + f.optionsEndpoint);
      return selectField(f.label, inputKey, [
        { value: '', label: `Select ${f.label.toLowerCase()}` },
        ...options.map(option => ({
          value: option.id,
          label: option[f.optionLabel] || `Record ${option.id}`
        }))
      ], value);
    }
    return field(f.label, inputKey, value, f.type || 'text');
  }));
  const passwordField = cfg.endpoint === 'users'
    ? field(
      record.id ? 'New Password (leave blank to keep current)' : 'Initial Password',
      'password',
      '',
      'password',
      record.id ? 'autocomplete="new-password"' : 'autocomplete="new-password" minlength="12" required'
    )
    : '';
  return `<div class="form-grid">${fields.join('')}${passwordField}</div>`;
}

async function addGeneric(pageKey) {
  const cfg = pageConfig[pageKey];
  if (!can(cfg.endpoint, 'create')) { toast('You do not have permission to add this record', 'err'); return; }
  const body = await genericForm(cfg);
  openModal('Add ' + cfg.title.replace(' Management', ''), body, `saveGeneric('${pageKey}',null)`);
}
async function editGeneric(pageKey, id) {
  const cfg = pageConfig[pageKey];
  if (!can(cfg.endpoint, 'update')) { toast('You do not have permission to edit this record', 'err'); return; }
  try {
    const x = await api('/' + cfg.endpoint + '/' + id);
    const body = await genericForm(cfg, x);
    openModal('Edit Record', body, `saveGeneric('${pageKey}',${id})`);
  } catch (e) { toast(e.message, 'err'); }
}
async function saveGeneric(pageKey, id) {
  const cfg = pageConfig[pageKey];
  if (!can(cfg.endpoint, id ? 'update' : 'create')) { toast('You do not have permission to save this record', 'err'); return; }
  const o = {};
  cfg.fields.filter(f => f.form !== false).forEach(f => {
    const inputKey = f.inputKey || f.key;
    o[inputKey] = v(inputKey);
  });
  if (cfg.endpoint === 'users' && v('password')) o.password = v('password');
  if (pageKey === 'payments') {
    o.amount = Number(o.amount) || 0;
  }
  if (pageKey === 'invoices') {
    o.total = Number(o.total) || 0;
  }
  try {
    if (id) await api('/' + cfg.endpoint + '/' + id, 'PUT', o);
    else await api('/' + cfg.endpoint, 'POST', o);
    closeModal(); render(); toast(id ? 'Record updated' : 'Record added');
  } catch (e) { toast(e.message, 'err'); }
}

async function deleteItem(endpoint, id) {
  if (!can(endpoint, 'delete')) { toast('You do not have permission to delete this record', 'err'); return; }
  if (!confirm('Delete this record?')) return;
  try {
    await api('/' + endpoint + '/' + id, 'DELETE');
    render(); toast('Record deleted');
  } catch (e) { toast(e.message, 'err'); }
}

function tableSearch(input) {
  const q = input.value.toLowerCase();
  const table = input.closest('.table-card').querySelector('tbody');
  [...table.rows].forEach(r => r.style.display = r.innerText.toLowerCase().includes(q) ? '' : 'none');
}
function filterTable(select) {
  const q = select.value;
  document.querySelectorAll('.table tbody tr').forEach(r => {
    r.style.display = q === 'All Status' || r.innerText.includes(q) ? '' : 'none';
  });
}

// ===================== REPORTS =====================
async function reports() {
  try {
    const r = await api('/reports');
    const cnt = (arr, status) => (arr.find(x => x.status === status) || {}).cnt || 0;
    const sum = (arr, status) => Number((arr.find(x => x.status === status) || {}).total || 0);
    const totalPaid = (r.payments || []).reduce((a, x) => a + Number(x.total || 0), 0);
    const totalCust = (r.customers || []).reduce((a, x) => a + Number(x.cnt || 0), 0);
    const totalSub = (r.subscriptions || []).reduce((a, x) => a + Number(x.cnt || 0), 0);

    return pageHead('Reports & Dashboard', 'Summary reports for customers, subscriptions, payments, network, complaints and staff') +
      `<div class="grid grid-3">
        <div class="card"><div class="muted">Customer Report</div><div class="metric">${totalCust}</div>
          <div class="kpi-list">
            <div class="kpi"><span>Active</span><b>${cnt(r.customers, 'Active')}</b></div>
            <div class="kpi"><span>Inactive</span><b>${cnt(r.customers, 'Inactive')}</b></div>
            <div class="kpi"><span>Suspended</span><b>${cnt(r.customers, 'Suspended')}</b></div>
          </div>
        </div>
        <div class="card"><div class="muted">Subscription Report</div><div class="metric">${totalSub}</div>
          <div class="kpi-list">
            <div class="kpi"><span>Active</span><b>${cnt(r.subscriptions, 'Active')}</b></div>
            <div class="kpi"><span>Expired</span><b>${cnt(r.subscriptions, 'Expired')}</b></div>
            <div class="kpi"><span>Cancelled</span><b>${cnt(r.subscriptions, 'Cancelled')}</b></div>
          </div>
        </div>
        <div class="card"><div class="muted">Payment Report</div><div class="metric">${money(sum(r.payments, 'Paid'))}</div>
          <div class="kpi-list">
            <div class="kpi"><span>Paid</span><b>${cnt(r.payments, 'Paid')}</b></div>
            <div class="kpi"><span>Pending</span><b>${cnt(r.payments, 'Pending')}</b></div>
            <div class="kpi"><span>Failed</span><b>${cnt(r.payments, 'Failed')}</b></div>
          </div>
        </div>
      </div>
      <div class="grid grid-2" style="margin-top:16px">
        <div class="card"><div class="card-title"><h3>Network Report</h3></div>
          <div class="mini-cards">
            <div class="mini-card">Total<div class="num">${(r.networks || []).reduce((a, x) => a + Number(x.cnt || 0), 0)}</div></div>
            <div class="mini-card">Online<div class="num">${cnt(r.networks, 'Online')}</div></div>
            <div class="mini-card">Offline / Maint.<div class="num">${cnt(r.networks, 'Offline') + cnt(r.networks, 'Maintenance')}</div></div>
          </div>
        </div>
        <div class="card"><div class="card-title"><h3>Complaint Report</h3></div>
          <div class="mini-cards">
            <div class="mini-card">Total<div class="num">${(r.complaints || []).reduce((a, x) => a + Number(x.cnt || 0), 0)}</div></div>
            <div class="mini-card">Open<div class="num">${cnt(r.complaints, 'Open')}</div></div>
            <div class="mini-card">Resolved<div class="num">${cnt(r.complaints, 'Resolved')}</div></div>
          </div>
        </div>
      </div>`;
  } catch (e) {
    return pageHead('Reports', '') + `<div class="card"><p style="color:red">${esc(e.message)}</p></div>`;
  }
}

// ===================== ROUTING =====================
async function go(page) {
  if (!canOpenPage(page)) {
    toast('You do not have permission to open this feature', 'err');
    return;
  }
  currentPage = page;
  document.querySelectorAll('.nav-item[data-page]').forEach(x => x.classList.toggle('active', x.dataset.page === page));
  document.getElementById('pageTitle').textContent = page.replaceAll('-', ' ');
  await render();
  if (innerWidth < 760) document.getElementById('sidebar').classList.remove('open');
}

async function render() {
  if (!canOpenPage(currentPage)) currentPage = 'dashboard';
  const el = document.getElementById('page');
  el.innerHTML = '<div class="card" style="text-align:center;padding:40px">Loading...</div>';
  let html = '';
  if (currentPage === 'dashboard') html = await dashboard();
  else if (currentPage === 'customers') html = await customers();
  else if (currentPage === 'reports') html = await reports();
  else if (pageConfig[currentPage]) html = await genericPage(currentPage);
  else html = pageHead('MGM ISP', 'Module');
  el.innerHTML = html;
  document.getElementById('pageTitle').textContent =
    currentPage === 'dashboard' ? 'Dashboard' :
    (pageConfig[currentPage]?.title || currentPage.replaceAll('-', ' '));
}

// ===================== INIT =====================
currentUser = JSON.parse(sessionStorage.getItem('mgmUser') || 'null');
if (!currentUser) {
  window.location.replace('login.html');
} else {
  const displayName = currentUser.staff_name || currentUser.username || 'User';
  const initials = displayName.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
  document.getElementById('sidebarUserName').textContent = displayName;
  document.getElementById('sidebarUserRole').textContent = currentUser.role || 'User';
  document.getElementById('sidebarAvatar').textContent = initials;
  document.getElementById('profileName').textContent = displayName.split(' ')[0];
  document.getElementById('profileAvatar').textContent = initials;

  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    if (!canOpenPage(item.dataset.page)) item.remove();
  });
}

document.querySelectorAll('.nav-item[data-page]').forEach(b =>
  b.addEventListener('click', () => go(b.dataset.page))
);
document.getElementById('mobileMenu').onclick = () =>
  document.getElementById('sidebar').classList.toggle('open');
document.getElementById('profileBtn').onclick = () => {
  if (confirm('Log out of MGM ISP?')) {
    api('/logout', 'POST').then(() => {
      sessionStorage.removeItem('mgmUser');
      window.location.replace('login.html');
    }).catch(error => toast(error.message, 'err'));
  }
};
document.getElementById('modalBackdrop').addEventListener('click', e => {
  if (e.target.id === 'modalBackdrop') closeModal();
});

render();
