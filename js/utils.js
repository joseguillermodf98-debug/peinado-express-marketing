/* ===== UTILITIES ===== */
const Utils = {

  /* --- Toast Notifications --- */
  toast(message, type = 'info', title = null, duration = 4000) {
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
    const titles = { success: 'Éxito', error: 'Error', warning: 'Advertencia', info: 'Información' };
    const container = document.getElementById('toast-container');
    const id = `toast-${Date.now()}`;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.id = id;
    el.innerHTML = `
      <i class="toast-icon fas ${icons[type] || icons.info}"></i>
      <div class="toast-body">
        <div class="toast-title">${title || titles[type]}</div>
        <div class="toast-message">${message}</div>
      </div>
      <span class="toast-dismiss" onclick="Utils.dismissToast('${id}')">&times;</span>
    `;
    container.appendChild(el);
    if (duration > 0) setTimeout(() => Utils.dismissToast(id), duration);
    return id;
  },

  dismissToast(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('removing');
    setTimeout(() => el.remove(), 300);
  },

  /* --- Modal --- */
  modal: {
    _stack: [],
    open(content, options = {}) {
      const overlay = document.getElementById('modal-overlay');
      const id = `modal-${Date.now()}`;
      const sizeClass = options.size ? `modal-${options.size}` : '';
      overlay.innerHTML = `
        <div class="modal ${sizeClass}" id="${id}" role="dialog">
          <div class="modal-header">
            <h2 class="modal-title">${options.title || ''}</h2>
            <button class="modal-close" onclick="Utils.modal.close()" title="Cerrar">&times;</button>
          </div>
          <div class="modal-body">${content}</div>
          ${options.footer ? `<div class="modal-footer">${options.footer}</div>` : ''}
        </div>
      `;
      overlay.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
      overlay.onclick = (e) => { if (e.target === overlay && !options.noBackdropClose) Utils.modal.close(); };
      this._stack.push(id);
      return id;
    },
    close() {
      const overlay = document.getElementById('modal-overlay');
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
      document.body.style.overflow = '';
      this._stack = [];
    },
    setContent(html) {
      const body = document.querySelector('.modal-body');
      if (body) body.innerHTML = html;
    }
  },

  /* --- Confirm Dialog --- */
  async confirm(message, options = {}) {
    return new Promise(resolve => {
      const title = options.title || 'Confirmar acción';
      const confirmText = options.confirmText || 'Confirmar';
      const cancelText = options.cancelText || 'Cancelar';
      const type = options.type || 'danger';
      Utils.modal.open(`
        <div style="text-align:center; padding: 8px 0 16px;">
          <div style="font-size:48px; margin-bottom:16px;">${options.icon || '⚠️'}</div>
          <p style="font-size:14px; color: var(--text);">${message}</p>
        </div>
      `, {
        title,
        footer: `
          <button class="btn btn-secondary" onclick="Utils.modal.close(); document._confirmResolve(false);">${cancelText}</button>
          <button class="btn btn-${type}" onclick="Utils.modal.close(); document._confirmResolve(true);">${confirmText}</button>
        `,
        noBackdropClose: true
      });
      document._confirmResolve = resolve;
    });
  },

  /* --- Loading --- */
  loading: {
    show(text = 'Cargando...') {
      let overlay = document.getElementById('global-loading');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'global-loading';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:9998;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;';
        overlay.innerHTML = `<div class="spinner" style="width:40px;height:40px;border-width:4px;"></div><span style="color:white;font-size:14px;font-weight:600;">${text}</span>`;
        document.body.appendChild(overlay);
      }
    },
    hide() {
      const overlay = document.getElementById('global-loading');
      if (overlay) overlay.remove();
    }
  },

  /* --- Date Formatting --- */
  formatDate(dateStr, includeTime = false) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    const opts = { day: '2-digit', month: '2-digit', year: 'numeric' };
    if (includeTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
    return d.toLocaleDateString('es-MX', opts);
  },

  timeAgo(dateStr) {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'ahora';
    if (mins < 60) return `hace ${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `hace ${hrs}h`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `hace ${days}d`;
    return Utils.formatDate(dateStr);
  },

  /* --- Phone Formatting --- */
  formatPhone(phone) {
    if (!phone) return '';
    const p = String(phone).replace(/\D/g, '');
    if (p.length === 10) return `(${p.slice(0,3)}) ${p.slice(3,6)}-${p.slice(6)}`;
    if (p.length === 12) return `+${p.slice(0,2)} (${p.slice(2,5)}) ${p.slice(5,8)}-${p.slice(8)}`;
    return `+${p}`;
  },

  normalizePhone(phone) {
    return String(phone).replace(/\D/g, '');
  },

  /* --- Generate ID --- */
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  },

  /* --- HTML Escape --- */
  esc(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  },

  /* --- Number Formatting --- */
  formatNum(n) {
    if (n === null || n === undefined) return '0';
    return Number(n).toLocaleString('es-MX');
  },

  formatPercent(value, total) {
    if (!total) return '0%';
    return `${Math.round((value / total) * 100)}%`;
  },

  /* --- Local Storage --- */
  store: {
    get(key, defaultVal = null) {
      try {
        const v = localStorage.getItem(`pe_${key}`);
        return v !== null ? JSON.parse(v) : defaultVal;
      } catch { return defaultVal; }
    },
    set(key, value) {
      try { localStorage.setItem(`pe_${key}`, JSON.stringify(value)); } catch {}
    },
    remove(key) {
      localStorage.removeItem(`pe_${key}`);
    }
  },

  /* --- Debounce --- */
  debounce(fn, delay = 300) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  },

  /* --- Copy to Clipboard --- */
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      Utils.toast('Copiado al portapapeles', 'success');
    } catch {
      Utils.toast('No se pudo copiar', 'error');
    }
  },

  /* --- Export CSV --- */
  exportCSV(data, filename = 'export.csv') {
    if (!data || !data.length) return;
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(h => `"${String(row[h] || '').replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  },

  /* --- Badge HTML --- */
  badge(text, type = 'gray') {
    return `<span class="badge badge-${type}">${Utils.esc(text)}</span>`;
  },

  campaignStatusBadge(status) {
    const map = {
      draft: ['gray', 'Borrador'],
      queued: ['purple', 'En Cola'],
      sending: ['info', 'Enviando'],
      paused: ['warning', 'Pausada'],
      completed: ['success', 'Completada'],
      stopped: ['danger', 'Detenida'],
      failed: ['danger', 'Fallida']
    };
    const [type, label] = map[status] || ['gray', status];
    return Utils.badge(label, type);
  },

  contactStatusBadge(isSubscribed) {
    return isSubscribed
      ? `<span class="badge badge-success"><i class="fas fa-check-circle"></i> Activo</span>`
      : `<span class="badge badge-danger"><i class="fas fa-ban"></i> Baja</span>`;
  },

  /* --- Pagination --- */
  paginate(items, page, pageSize = 50) {
    const total = items.length;
    const totalPages = Math.ceil(total / pageSize);
    const start = (page - 1) * pageSize;
    return {
      items: items.slice(start, start + pageSize),
      page, pageSize, total, totalPages,
      start: start + 1,
      end: Math.min(start + pageSize, total)
    };
  },

  renderPagination(paged, onPage) {
    if (paged.total <= paged.pageSize) return '';
    const { page, totalPages, total, start, end } = paged;
    let pages = '';
    const range = this._pageRange(page, totalPages);
    range.forEach(p => {
      if (p === '...') pages += `<span style="padding:0 4px;color:var(--text-muted)">…</span>`;
      else pages += `<button class="page-btn ${p === page ? 'active' : ''}" onclick="${onPage}(${p})">${p}</button>`;
    });
    return `
      <div class="pagination">
        <span class="pagination-info">Mostrando ${start}–${end} de ${Utils.formatNum(total)}</span>
        <div class="pagination-controls">
          <button class="page-btn" onclick="${onPage}(${page - 1})" ${page <= 1 ? 'disabled' : ''}><i class="fas fa-chevron-left"></i></button>
          ${pages}
          <button class="page-btn" onclick="${onPage}(${page + 1})" ${page >= totalPages ? 'disabled' : ''}><i class="fas fa-chevron-right"></i></button>
        </div>
      </div>
    `;
  },

  _pageRange(current, total) {
    if (total <= 7) return Array.from({length: total}, (_, i) => i + 1);
    if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
    if (current >= total - 3) return [1, '...', total-4, total-3, total-2, total-1, total];
    return [1, '...', current-1, current, current+1, '...', total];
  },

  /* --- Render tags --- */
  renderTags(tags) {
    if (!tags || !tags.length) return '';
    return (Array.isArray(tags) ? tags : String(tags).split(','))
      .filter(t => t.trim())
      .map(t => `<span class="tag">${Utils.esc(t.trim())}</span>`)
      .join('');
  }
};
