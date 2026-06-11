/* ===== CONTACTS PAGE ===== */
const Contacts = {
  _data: [],
  _filtered: [],
  _page: 1,
  _pageSize: 50,
  _search: '',
  _filter: 'all',
  _selected: new Set(),

  async init() {
    const body = document.getElementById('pageBody');
    body.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-box">
            <i class="fas fa-search"></i>
            <input type="text" class="form-input search-box" id="contactSearch" placeholder="Buscar por nombre o teléfono..." oninput="Contacts.onSearch(this.value)" style="height:36px">
          </div>
          <select class="form-select filter-select" id="contactFilter" onchange="Contacts.onFilter(this.value)">
            <option value="all">Todos</option>
            <option value="active">Activos</option>
            <option value="unsubscribed">Con Baja</option>
          </select>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-secondary btn-sm" onclick="Contacts.exportSelected()"><i class="fas fa-download"></i> Exportar</button>
          <button class="btn btn-primary btn-sm" onclick="Contacts.showAddModal()"><i class="fas fa-plus"></i> Agregar</button>
        </div>
      </div>
      <div id="contactsSelection" class="hidden" style="display:none;background:var(--info-bg);padding:10px 16px;border-radius:var(--r-md);margin-bottom:12px;font-size:13px;align-items:center;gap:12px">
        <span id="selectionCount"></span>
        <button class="btn btn-sm btn-danger" onclick="Contacts.deleteSelected()"><i class="fas fa-trash"></i> Eliminar seleccionados</button>
        <button class="btn btn-sm btn-ghost" onclick="Contacts.clearSelection()">Cancelar</button>
      </div>
      <div id="contactsTable"></div>
    `;
    await this.load();
  },

  async load() {
    document.getElementById('contactsTable').innerHTML = `<div class="page-loading"><div class="spinner"></div><span>Cargando contactos...</span></div>`;
    try {
      const res = await API.getContacts();
      this._data = res.contacts || [];
      this._page = 1;
      this.applyFilters();
    } catch (e) {
      document.getElementById('contactsTable').innerHTML = `<div class="alert alert-danger"><i class="fas fa-circle-xmark"></i> ${Utils.esc(e.message)}</div>`;
    }
  },

  onSearch: Utils.debounce(function(v) { Contacts._search = v; Contacts._page = 1; Contacts.applyFilters(); }, 250),

  onFilter(v) { this._filter = v; this._page = 1; this.applyFilters(); },

  applyFilters() {
    let data = [...this._data];
    if (this._search) {
      const q = this._search.toLowerCase();
      data = data.filter(c => (c.name || '').toLowerCase().includes(q) || String(c.phone || '').includes(q));
    }
    if (this._filter === 'active') data = data.filter(c => c.isSubscribed);
    if (this._filter === 'unsubscribed') data = data.filter(c => !c.isSubscribed);
    this._filtered = data;
    this.renderTable();
  },

  renderTable() {
    const paged = Utils.paginate(this._filtered, this._page, this._pageSize);
    if (!this._filtered.length) {
      document.getElementById('contactsTable').innerHTML = `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon">👥</div>
            <h3>Sin contactos</h3>
            <p>${this._search || this._filter !== 'all' ? 'No se encontraron contactos con esos filtros.' : 'Agrega tu primer contacto o importa desde Excel.'}</p>
            <div style="display:flex;gap:10px;justify-content:center">
              <button class="btn btn-primary btn-sm" onclick="Contacts.showAddModal()"><i class="fas fa-plus"></i> Agregar</button>
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('import')"><i class="fas fa-file-import"></i> Importar</button>
            </div>
          </div>
        </div>`;
      return;
    }

    const rows = paged.items.map(c => `
      <tr>
        <td class="checkbox-cell"><input type="checkbox" ${this._selected.has(c.id) ? 'checked' : ''} onchange="Contacts.toggleSelect('${c.id}', this.checked)"></td>
        <td>
          <div style="font-weight:600">${Utils.esc(c.name || '—')}</div>
          <div style="font-size:11px;color:var(--text-muted)">${Utils.formatPhone(c.phone)}</div>
        </td>
        <td>${Utils.contactStatusBadge(c.isSubscribed)}</td>
        <td>${Utils.renderTags(c.tags)}</td>
        <td class="muted">${Utils.formatDate(c.createdAt)}</td>
        <td>
          ${!c.isSubscribed ? `<button class="btn-icon success" onclick="Contacts.reactivate('${c.id}')" title="Reactivar"><i class="fas fa-rotate-right"></i></button>` : ''}
          <button class="btn-icon" onclick="Contacts.showEditModal(${JSON.stringify(c).replace(/"/g, '&quot;')})" title="Editar"><i class="fas fa-pen"></i></button>
          <button class="btn-icon danger" onclick="Contacts.deleteContact('${c.id}','${Utils.esc(c.name)}')" title="Eliminar"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`).join('');

    const allChecked = paged.items.every(c => this._selected.has(c.id));
    document.getElementById('contactsTable').innerHTML = `
      <div class="card" style="padding:0">
        <div style="padding:14px 16px;display:flex;align-items:center;gap:16px;border-bottom:1px solid var(--border)">
          <span style="font-size:13px;color:var(--text-muted)">${Utils.formatNum(this._filtered.length)} contactos</span>
          <span style="font-size:13px;color:var(--success);font-weight:600">✓ ${Utils.formatNum(this._data.filter(c=>c.isSubscribed).length)} activos</span>
          <span style="font-size:13px;color:var(--danger);font-weight:600">✗ ${Utils.formatNum(this._data.filter(c=>!c.isSubscribed).length)} con baja</span>
        </div>
        <div class="table-wrapper" style="border:none;border-radius:0">
          <table>
            <thead><tr>
              <th class="checkbox-cell"><input type="checkbox" ${allChecked ? 'checked' : ''} onchange="Contacts.toggleSelectAll(this.checked)"></th>
              <th>Contacto</th><th>Estado</th><th>Etiquetas</th><th>Registrado</th><th>Acciones</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        ${Utils.renderPagination(paged, 'Contacts.goTo')}
      </div>`;
  },

  goTo(page) { Contacts._page = page; Contacts.renderTable(); },

  toggleSelect(id, checked) {
    if (checked) this._selected.add(id);
    else this._selected.delete(id);
    this.updateSelectionBar();
  },

  toggleSelectAll(checked) {
    const paged = Utils.paginate(this._filtered, this._page, this._pageSize);
    paged.items.forEach(c => checked ? this._selected.add(c.id) : this._selected.delete(c.id));
    this.renderTable();
    this.updateSelectionBar();
  },

  clearSelection() {
    this._selected.clear();
    this.renderTable();
    this.updateSelectionBar();
  },

  updateSelectionBar() {
    const bar = document.getElementById('contactsSelection');
    const count = this._selected.size;
    if (count > 0) {
      bar.style.display = 'flex';
      document.getElementById('selectionCount').textContent = `${count} contacto(s) seleccionado(s)`;
    } else {
      bar.style.display = 'none';
    }
  },

  showAddModal() {
    Utils.modal.open(this._contactForm(), { title: 'Agregar Contacto', size: '', footer: `
      <button class="btn btn-secondary" onclick="Utils.modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="Contacts.saveContact()"><i class="fas fa-save"></i> Guardar</button>` });
  },

  showEditModal(contact) {
    if (typeof contact === 'string') contact = JSON.parse(contact);
    Utils.modal.open(this._contactForm(contact), { title: 'Editar Contacto', size: '', footer: `
      <button class="btn btn-secondary" onclick="Utils.modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="Contacts.saveContact('${contact.id}')"><i class="fas fa-save"></i> Guardar</button>` });
  },

  _contactForm(c = {}) {
    return `
      <div class="form-group">
        <label class="form-label">Teléfono <span class="required">*</span></label>
        <input type="tel" class="form-input" id="cf-phone" value="${Utils.esc(c.phone || '')}" placeholder="Ej: 5215512345678">
        <div class="form-hint">Incluye código de país (sin + ni espacios). Ej: 5215512345678</div>
      </div>
      <div class="form-group">
        <label class="form-label">Nombre</label>
        <input type="text" class="form-input" id="cf-name" value="${Utils.esc(c.name || '')}" placeholder="Nombre completo">
      </div>
      <div class="form-group">
        <label class="form-label">Etiquetas</label>
        <input type="text" class="form-input" id="cf-tags" value="${Utils.esc(Array.isArray(c.tags) ? c.tags.join(', ') : c.tags || '')}" placeholder="vip, cliente, etc.">
        <div class="form-hint">Separadas por coma</div>
      </div>
      <div class="form-group">
        <label class="form-label">Notas</label>
        <textarea class="form-textarea" id="cf-notes" style="min-height:60px" placeholder="Notas adicionales">${Utils.esc(c.notes || '')}</textarea>
      </div>
    `;
  },

  async saveContact(id = null) {
    const phone = Utils.normalizePhone(document.getElementById('cf-phone').value);
    const name = document.getElementById('cf-name').value.trim();
    const tags = document.getElementById('cf-tags').value.trim();
    const notes = document.getElementById('cf-notes').value.trim();

    if (!phone) { Utils.toast('El teléfono es requerido', 'warning'); return; }
    if (phone.length < 10) { Utils.toast('Teléfono inválido (mínimo 10 dígitos)', 'warning'); return; }

    const data = { phone, name, tags, notes };
    Utils.loading.show('Guardando...');
    try {
      if (id) await API.updateContact(id, data);
      else await API.addContact(data);
      Utils.loading.hide();
      Utils.modal.close();
      Utils.toast(id ? 'Contacto actualizado' : 'Contacto agregado', 'success');
      await this.load();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async deleteContact(id, name) {
    const ok = await Utils.confirm(`¿Eliminar a <strong>${Utils.esc(name)}</strong>?<br><small>Esta acción no se puede deshacer.</small>`, {
      title: 'Eliminar Contacto', icon: '🗑️', confirmText: 'Eliminar', type: 'danger'
    });
    if (!ok) return;
    Utils.loading.show('Eliminando...');
    try {
      await API.deleteContact(id);
      Utils.loading.hide();
      Utils.toast('Contacto eliminado', 'success');
      this._data = this._data.filter(c => c.id !== id);
      this.applyFilters();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async deleteSelected() {
    if (!this._selected.size) return;
    const ok = await Utils.confirm(`¿Eliminar ${this._selected.size} contacto(s) seleccionados?`, {
      title: 'Eliminar Contactos', icon: '🗑️', confirmText: 'Eliminar todos', type: 'danger'
    });
    if (!ok) return;
    Utils.loading.show(`Eliminando ${this._selected.size} contactos...`);
    let errors = 0;
    for (const id of this._selected) {
      try { await API.deleteContact(id); }
      catch { errors++; }
    }
    Utils.loading.hide();
    this._selected.clear();
    if (errors) Utils.toast(`${errors} errores al eliminar`, 'warning');
    else Utils.toast('Contactos eliminados', 'success');
    await this.load();
  },

  async reactivate(id) {
    const ok = await Utils.confirm('¿Reactivar la suscripción de este contacto?', {
      title: 'Reactivar Contacto', icon: '♻️', confirmText: 'Reactivar', type: 'success'
    });
    if (!ok) return;
    Utils.loading.show('Reactivando...');
    try {
      await API.reactivateContact(id);
      Utils.loading.hide();
      Utils.toast('Contacto reactivado correctamente', 'success');
      await this.load();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  exportSelected() {
    const toExport = this._selected.size > 0
      ? this._data.filter(c => this._selected.has(c.id))
      : this._filtered;
    if (!toExport.length) { Utils.toast('Sin datos para exportar', 'warning'); return; }
    Utils.exportCSV(toExport.map(c => ({
      telefono: c.phone,
      nombre: c.name || '',
      etiquetas: Array.isArray(c.tags) ? c.tags.join(', ') : c.tags || '',
      activo: c.isSubscribed ? 'SI' : 'NO',
      fecha_baja: c.unsubscribeDate || '',
      razon_baja: c.unsubscribeReason || '',
      creado: Utils.formatDate(c.createdAt)
    })), 'contactos_peinado_express.csv');
  }
};
