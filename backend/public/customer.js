const API = window.MGM_API_BASE;
const user = JSON.parse(sessionStorage.getItem('mgmUser') || 'null');

if (!user || user.role !== 'Customer') {
  window.location.replace('login.html?role=customer');
}

async function api(path, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` };
  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);
  const response = await fetch(API + path, options);
  const result = await response.json();
  if (response.status === 401) {
    sessionStorage.removeItem('mgmUser');
    window.location.replace('login.html?role=customer');
  }
  if (!result.success) throw new Error(result.message || 'Unable to load data');
  return result.data;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char])
  );
}

function badge(value) {
  const text = String(value || '').toLowerCase();
  const type = /active|paid|completed|resolved|connected/.test(text) ? 'green'
    : /pending|scheduled|progress/.test(text) ? 'orange'
    : /expired|overdue|inactive|suspended|failed|cancel/.test(text) ? 'red'
    : 'gray';
  return `<span class="badge ${type}">${esc(value)}</span>`;
}

function table(headers, rows) {
  return `<div class="card table-card"><div class="table-wrap"><table class="table"><thead><tr>${headers.map(header => `<th>${header}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

async function loadSection(section) {
  document.querySelectorAll('.nav-item').forEach(item =>
    item.classList.toggle('active', item.dataset.section === section)
  );
  document.getElementById('customerPageTitle').textContent =
    section.charAt(0).toUpperCase() + section.slice(1);

  try {
    if (section === 'overview') {
      const dashboard = await api('/dashboard');
      document.getElementById('customerContent').innerHTML = `
        <div class="page-head"><div><h1>Welcome, ${esc(user.customer_name || 'Customer')}</h1><p>Your MGM ISP account overview</p></div></div>
        <div class="grid grid-4">
          <div class="card stat"><div class="label">Active Services</div><div class="value">${dashboard.activeSubscriptions}</div></div>
          <div class="card stat"><div class="label">Open Support Cases</div><div class="value">${dashboard.openCases}</div></div>
          <div class="card stat"><div class="label">Paid Invoices</div><div class="value">${dashboard.paidInvoices || 0}</div></div>
          <div class="card stat"><div class="label">Total Invoices</div><div class="value">${dashboard.totalInvoices || 0}</div></div>
        </div>`;
    }

    if (section === 'profile') {
      const customer = await api('/customers/' + user.customer_id);
      document.getElementById('customerContent').innerHTML = `
        <div class="page-head"><div><h1>My Profile</h1><p>Customer account information</p></div></div>
        <div class="card"><div class="form-grid">
          <div class="field"><label>Customer Code</label><input value="${esc(customer.code)}" disabled></div>
          <div class="field"><label>Name</label><input value="${esc(customer.name)}" disabled></div>
          <div class="field"><label>Phone</label><input value="${esc(customer.phone)}" disabled></div>
          <div class="field"><label>Email</label><input value="${esc(customer.email)}" disabled></div>
          <div class="field"><label>Address</label><input value="${esc(customer.address)}" disabled></div>
          <div class="field"><label>Status</label><input value="${esc(customer.status)}" disabled></div>
        </div></div>`;
    }

    if (section === 'subscriptions') {
      const records = await api('/subscriptions');
      const rows = records.map(record => `<tr><td>${esc(record.code)}</td><td>${esc(record.package || '—')}</td><td>${esc(record.start_date)}</td><td>${esc(record.end_date)}</td><td>${badge(record.status)}</td></tr>`).join('');
      document.getElementById('customerContent').innerHTML =
        `<div class="page-head"><div><h1>My Subscription</h1><p>Your internet service subscription</p></div></div>` +
        table(['Code', 'Package', 'Start', 'End', 'Status'], rows || '<tr><td colspan="5">No subscriptions found.</td></tr>');
    }

    if (section === 'payments') {
      const records = await api('/payments');
      const rows = records.map(record => `<tr><td>${esc(record.code)}</td><td>${esc(record.payment_date)}</td><td>$${Number(record.amount || 0).toFixed(2)}</td><td>${esc(record.method)}</td><td>${badge(record.status)}</td></tr>`).join('');
      document.getElementById('customerContent').innerHTML =
        `<div class="page-head"><div><h1>Payments</h1><p>Your payment history</p></div></div>` +
        table(['Code', 'Date', 'Amount', 'Method', 'Status'], rows || '<tr><td colspan="5">No payments found.</td></tr>');
    }

    if (section === 'invoices') {
      const records = await api('/invoices');
      const rows = records.map(record => `<tr><td>${esc(record.number)}</td><td>${esc(record.invoice_date)}</td><td>${esc(record.due_date)}</td><td>$${Number(record.total || 0).toFixed(2)}</td><td>${badge(record.status)}</td></tr>`).join('');
      document.getElementById('customerContent').innerHTML =
        `<div class="page-head"><div><h1>Invoices</h1><p>Your invoice history</p></div></div>` +
        table(['Invoice', 'Date', 'Due Date', 'Total', 'Status'], rows || '<tr><td colspan="5">No invoices found.</td></tr>');
    }

    if (section === 'support') {
      const records = await api('/complaints');
      const rows = records.map(record => `<tr><td>${esc(record.code)}</td><td>${esc(record.type)}</td><td>${esc(record.description)}</td><td>${badge(record.status)}</td></tr>`).join('');
      document.getElementById('customerContent').innerHTML = `
        <div class="page-head"><div><h1>Support</h1><p>Create or review support requests</p></div>
          <div><button class="btn primary" id="newSupport">+ New Request</button></div></div>
        ${table(['Code', 'Type', 'Description', 'Status'], rows || '<tr><td colspan="4">No support requests found.</td></tr>')}`;
      document.getElementById('newSupport').addEventListener('click', async () => {
        const type = prompt('Support request type (for example: Slow Internet)');
        const description = prompt('Describe the problem');
        if (!type || !description) return;
        await api('/complaints', 'POST', {
          code: '',
          type,
          complaint_date: new Date().toISOString().slice(0, 10),
          description,
          status: 'Open'
        });
        loadSection('support');
      });
    }
  } catch (error) {
    document.getElementById('customerContent').innerHTML =
      `<div class="card"><p style="color:red">${esc(error.message)}</p></div>`;
  }
}

document.querySelectorAll('.nav-item').forEach(item =>
  item.addEventListener('click', () => loadSection(item.dataset.section))
);

document.getElementById('customerLogout').addEventListener('click', async () => {
  try { await api('/logout', 'POST'); } catch (_) {}
  sessionStorage.removeItem('mgmUser');
  window.location.replace('login.html?role=customer');
});

loadSection('overview');
