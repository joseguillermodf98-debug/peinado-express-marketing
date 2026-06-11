/* ===== SUPPRESSION LIST PAGE ===== */
const Suppression = {
  _data: [],
  _filtered: [],
  _page: 1,

  async init() {
    document.getElementById('pageBody').innerHTML = `
      <div class="alert alert-warning" style="margin-bottom:20px">
        <i class="fas fa-shield-halved"></i>
        <div>
          <strong>Lista de Supresión Activa</strong><br>
          Los contactos en esta lista <strong>no recibirán ninguna campaña</strong> hasta que un administrador los reactive manualmente.
          Son agregados automáticamente al responder con palabras clave de baja (STOP, BAJA, SALIR, etc.).
        </div>
      </div>
      <div class="toolbar">
        <div class="toolbar-left">
          <div class="search-box">
            <i class="fas fa-search"></i>
            <input type="text" class="form-input" id="suppSearch" placeholder="Buscar por teléfono o nombre..." oninput="Suppression.onSearch(this.value)" style="height:36px">
          </div>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-secondary btn-sm" onclick="Suppression.exportList()"><i class="fas fa-download"></i> Exportar</button>
          <button class="btn btn-secondary btn-sm" onclick="Suppression.showAddManualModal()"><i class="fas fa-plus"></i> Agregar Manual</button>
        </div>
      </div>
      <div id="suppTable"></div>
    `;
    await this.load();
  },

  async load() {
    document.getElementById('suppTable').innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;
    try {
      const res = await API.getSuppressionList();
      this._data = res.items || [];
      this._filtered = [...this._data];
      this.render();
    } catch (e) {
      document.getElementById('suppTable').innerHTML = `<div class="alert alert-danger"><i class="fas fa-circle-xmark"></i> ${Utils.esc(e.message)}</div>`;
    }
  },

  onSearch: Utils.debounce(function(v) {
    const q = v.toLowerCase();
    Suppression._filtered = q
      ? Suppression._data.filter(i => String(i.phone || '').includes(q) || (i.name || '').toLowerCase().includes(q))
      : [...Suppression._data];
    Suppression._page = 1;
    Suppression.render();
  }, 250),

  render() {
    const paged = Utils.paginate(this._filtered, this._page, 50);
    if (!this._filtered.length) {
      document.getElementById('suppTable').innerHTML = `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon" style="font-size:48px">🚫</div>
            <h3>Lista de supresión vacía</h3>
            <p>Cuando un contacto solicite baja, aparecerá aquí automáticamente.</p>
          </div>
        </div>`;
      return;
    }

    const rows = paged.items.map(item => `
      <tr>
        <td>
          <div style="font-weight:600">${Utils.esc(item.name || '—')}</div>
          <div style="font-size:11px;color:var(--text-muted)">${Utils.formatPhone(item.phone)}</div>
        </td>
        <td class="muted">${Utils.formatDate(item.unsubscribeDate, true)}</td>
        <td>
          ${item.keyword ? `<span class="badge badge-danger" style="font-family:monospace">${Utils.esc(item.keyword)}</span>` : '—'}
        </td>
        <td class="muted">${Utils.esc(item.reason || 'Respuesta automática')}</td>
        <td>
          <div style="display:flex;gap:4px">
            <button class="btn btn-sm btn-outline" onclick="Suppression.reactivate('${Utils.esc(item.phone)}','${Utils.esc(item.name || item.phone)}')" title="Reactivar contacto">
              <i class="fas fa-rotate-right"></i> Reactivar
            </button>
            <button class="btn-icon danger" onclick="Suppression.remove('${Utils.esc(item.phone)}','${Utils.esc(item.name || item.phone)}')" title="Eliminar de lista">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>`).join('');

    document.getElementById('suppTable').innerHTML = `
      <div class="card" style="padding:0">
        <div style="padding:12px 16px;border-bottom:1px solid var(--border);font-size:13px;color:var(--text-muted)">
          ${Utils.formatNum(this._filtered.length)} contactos en la lista de supresión
        </div>
        <div class="table-wrapper" style="border:none;border-radius:0">
          <table>
            <thead><tr><th>Contacto</th><th>Fecha de Baja</th><th>Palabra Clave</th><th>Razón</th><th>Acciones</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        ${Utils.renderPagination(paged, 'Suppression.goTo')}
      </div>`;
  },

  goTo(page) { Suppression._page = page; Suppression.render(); },

  async reactivate(phone, name) {
    const ok = await Utils.confirm(`
      ¿Reactivar a <strong>${Utils.esc(name)}</strong>?<br>
      <small>Se removerá de la lista de supresión y el contacto volverá a recibir campañas.</small>
    `, { title: 'Reactivar Contacto', icon: '♻️', confirmText: 'Reactivar', type: 'success' });
    if (!ok) return;
    Utils.loading.show('Reactivando...');
    try {
      await API.removeFromSuppression(phone);
      await API.reactivateContact(phone);
      Utils.loading.hide();
      Utils.toast(`${name} reactivado correctamente`, 'success');
      this._data = this._data.filter(i => i.phone !== phone);
      this._filtered = this._filtered.filter(i => i.phone !== phone);
      this.render();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async remove(phone, name) {
    const ok = await Utils.confirm(`
      ¿Eliminar a <strong>${Utils.esc(name)}</strong> de la lista de supresión?<br>
      <small>El contacto se eliminará de la lista pero su estado de suscripción no cambiará.</small>
    `, { title: 'Eliminar de Supresión', icon: '🗑️', confirmText: 'Eliminar', type: 'danger' });
    if (!ok) return;
    Utils.loading.show('Eliminando...');
    try {
      await API.removeFromSuppression(phone);
      Utils.loading.hide();
      Utils.toast('Eliminado de la lista de supresión', 'success');
      this._data = this._data.filter(i => i.phone !== phone);
      this._filtered = this._filtered.filter(i => i.phone !== phone);
      this.render();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  showAddManualModal() {
    Utils.modal.open(`
      <div class="form-group">
        <label class="form-label">Teléfono <span class="required">*</span></label>
        <input type="tel" class="form-input" id="supp-phone" placeholder="5215512345678">
      </div>
      <div class="form-group">
        <label class="form-label">Nombre</label>
        <input type="text" class="form-input" id="supp-name">
      </div>
      <div class="form-group">
        <label class="form-label">Razón</label>
        <input type="text" class="form-input" id="supp-reason" placeholder="Solicitud manual del administrador">
      </div>
    `, {
      title: 'Agregar a Lista de Supresión',
      footer: `
        <button class="btn btn-secondary" onclick="Utils.modal.close()">Cancelar</button>
        <button class="btn btn-danger" onclick="Suppression.addManual()"><i class="fas fa-ban"></i> Agregar</button>`
    });
  },

  async addManual() {
    const phone = Utils.normalizePhone(document.getElementById('supp-phone').value);
    const name = document.getElementById('supp-name').value.trim();
    const reason = document.getElementById('supp-reason').value.trim() || 'Agregado manualmente';
    if (phone.length < 10) { Utils.toast('Teléfono inválido', 'warning'); return; }
    Utils.loading.show();
    try {
      await API.addToSuppression({ phone, name, reason, keyword: 'MANUAL', unsubscribeDate: new Date().toISOString() });
      Utils.loading.hide();
      Utils.modal.close();
      Utils.toast('Contacto agregado a la lista de supresión', 'success');
      await this.load();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  exportList() {
    if (!this._filtered.length) { Utils.toast('Sin datos para exportar', 'warning'); return; }
    Utils.exportCSV(this._filtered.map(i => ({
      telefono: i.phone,
      nombre: i.name || '',
      fecha_baja: Utils.formatDate(i.unsubscribeDate, true),
      palabra_clave: i.keyword || '',
      razon: i.reason || ''
    })), 'supresion_peinado_express.csv');
  }
};
