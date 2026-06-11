/* ===== CAMPAIGNS PAGE ===== */
const Campaigns = {
  _data: [],
  _pollTimer: null,
  _page: 1,

  async init() {
    const body = document.getElementById('pageBody');
    body.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-left">
          <select class="form-select filter-select" id="campFilter" onchange="Campaigns.applyFilter(this.value)">
            <option value="all">Todas</option>
            <option value="sending">Enviando</option>
            <option value="paused">Pausadas</option>
            <option value="completed">Completadas</option>
            <option value="draft">Borradores</option>
            <option value="stopped">Detenidas</option>
          </select>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-primary btn-sm" onclick="App.navigate('create-campaign')">
            <i class="fas fa-plus"></i> Nueva Campaña
          </button>
        </div>
      </div>
      <div id="campaignsTable"></div>
    `;
    await this.load();
    this.startPolling();
  },

  async load() {
    try {
      const res = await API.getCampaigns();
      this._data = res.campaigns || [];
      this.applyFilter(document.getElementById('campFilter')?.value || 'all');
    } catch (e) {
      document.getElementById('campaignsTable').innerHTML =
        `<div class="alert alert-danger"><i class="fas fa-circle-xmark"></i> ${Utils.esc(e.message)}</div>`;
    }
  },

  applyFilter(status) {
    let data = status === 'all' ? this._data : this._data.filter(c => c.status === status);
    this.renderTable(data);
  },

  renderTable(campaigns) {
    if (!campaigns.length) {
      document.getElementById('campaignsTable').innerHTML = `
        <div class="card">
          <div class="empty-state">
            <div class="empty-state-icon">📢</div>
            <h3>Sin campañas</h3>
            <p>Crea una campaña para comenzar a enviar mensajes a tus contactos.</p>
            <button class="btn btn-primary" onclick="App.navigate('create-campaign')"><i class="fas fa-plus"></i> Nueva Campaña</button>
          </div>
        </div>`;
      return;
    }

    const rows = campaigns.map(c => {
      const total = c.totalContacts || 0;
      const sent = c.sentCount || 0;
      const failed = c.failedCount || 0;
      const skipped = c.skippedCount || 0;
      const pct = total > 0 ? Math.round((sent / total) * 100) : 0;
      const isActive = c.status === 'sending';
      return `
        <tr>
          <td>
            <div style="font-weight:600;cursor:pointer" onclick="Campaigns.showDetails('${c.id}')">${Utils.esc(c.name)}</div>
            <div style="font-size:11px;color:var(--text-muted)">
              ${c.mediaType ? `<i class="fas fa-paperclip"></i> ` : ''}
              ${Utils.esc((c.message || '').slice(0, 60))}${(c.message || '').length > 60 ? '…' : ''}
            </div>
          </td>
          <td>${Utils.campaignStatusBadge(c.status)}</td>
          <td>
            <div style="display:flex;align-items:center;gap:8px;min-width:130px">
              <div class="progress-bar" style="flex:1">
                <div class="progress-fill ${failed > sent * 0.3 ? 'danger' : ''}" style="width:${pct}%"></div>
              </div>
              <span style="font-size:11px;white-space:nowrap;color:var(--text-muted)">${sent}/${total}</span>
            </div>
            <div style="font-size:10px;color:var(--text-muted);margin-top:2px">
              <span style="color:var(--success)">✓${sent}</span>
              ${failed ? `<span style="color:var(--danger);margin-left:6px">✗${failed}</span>` : ''}
              ${skipped ? `<span style="color:var(--warning);margin-left:6px">⊘${skipped}</span>` : ''}
            </div>
          </td>
          <td class="muted">${Utils.formatDate(c.createdAt, true)}</td>
          <td>
            <div style="display:flex;gap:4px;align-items:center">
              <button class="btn-icon" onclick="Campaigns.showDetails('${c.id}')" title="Ver detalles"><i class="fas fa-eye"></i></button>
              ${isActive ? `<button class="btn-icon warning" onclick="Campaigns.pause('${c.id}')" title="Pausar"><i class="fas fa-pause"></i></button>` : ''}
              ${c.status === 'paused' ? `<button class="btn-icon success" onclick="Campaigns.resume('${c.id}')" title="Reanudar"><i class="fas fa-play"></i></button>` : ''}
              ${['sending','paused','queued'].includes(c.status) ? `<button class="btn-icon danger" onclick="Campaigns.stop('${c.id}','${Utils.esc(c.name)}')" title="Detener"><i class="fas fa-stop"></i></button>` : ''}
              ${c.status === 'draft' ? `<button class="btn-icon success" onclick="Campaigns.send('${c.id}','${Utils.esc(c.name)}')" title="Enviar ahora"><i class="fas fa-paper-plane"></i></button>` : ''}
              ${['completed','stopped','draft','failed'].includes(c.status) ? `<button class="btn-icon danger" onclick="Campaigns.deleteCampaign('${c.id}','${Utils.esc(c.name)}')" title="Eliminar"><i class="fas fa-trash"></i></button>` : ''}
            </div>
          </td>
        </tr>`;
    }).join('');

    document.getElementById('campaignsTable').innerHTML = `
      <div class="card" style="padding:0">
        <div class="table-wrapper" style="border:none;border-radius:0">
          <table>
            <thead><tr>
              <th>Campaña</th><th>Estado</th><th>Progreso</th><th>Creada</th><th>Acciones</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  },

  async showDetails(id) {
    Utils.loading.show('Cargando...');
    try {
      const [campRes, msgRes] = await Promise.all([
        API.getCampaign(id),
        API.getCampaignMessages(id, { limit: 100 })
      ]);
      Utils.loading.hide();
      const c = campRes.campaign;
      const msgs = msgRes.messages || [];
      const total = c.totalContacts || 0;
      const sent = c.sentCount || 0;
      const failed = c.failedCount || 0;
      const skipped = c.skippedCount || 0;
      const pending = total - sent - failed - skipped;
      const pct = total > 0 ? Math.round((sent / total) * 100) : 0;

      const msgRows = msgs.slice(0, 50).map(m => `
        <tr>
          <td>${Utils.esc(m.name || m.phone)}</td>
          <td>${Utils.formatPhone(m.phone)}</td>
          <td>${this._msgBadge(m.status)}</td>
          <td class="muted">${Utils.formatDate(m.sentAt, true) || '—'}</td>
          <td class="muted" style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${Utils.esc(m.error || '')}</td>
        </tr>`).join('');

      Utils.modal.open(`
        <div class="campaign-progress-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div style="font-size:24px;font-weight:800">${pct}%</div>
            ${Utils.campaignStatusBadge(c.status)}
          </div>
          <div class="progress-bar" style="height:10px;margin-bottom:10px">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="progress-stats">
            <div class="progress-stat"><span class="dot sent"></span><strong>${sent}</strong> enviados</div>
            <div class="progress-stat"><span class="dot failed"></span><strong>${failed}</strong> fallidos</div>
            <div class="progress-stat"><span class="dot skipped"></span><strong>${skipped}</strong> omitidos (baja)</div>
            <div class="progress-stat"><span class="dot pending"></span><strong>${pending}</strong> pendientes</div>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn active" onclick="Campaigns._switchTab(event,'tab-msg')">Mensajes (${msgs.length})</button>
          <button class="tab-btn" onclick="Campaigns._switchTab(event,'tab-info')">Información</button>
        </div>

        <div id="tab-msg" class="tab-panel active">
          ${msgs.length ? `
          <div class="table-wrapper">
            <table>
              <thead><tr><th>Nombre</th><th>Teléfono</th><th>Estado</th><th>Enviado</th><th>Error</th></tr></thead>
              <tbody>${msgRows}</tbody>
            </table>
          </div>
          ${msgs.length === 50 ? '<p style="text-align:center;font-size:12px;color:var(--text-muted);margin-top:8px">Mostrando primeros 50 mensajes.</p>' : ''}
          ` : '<div class="empty-state" style="padding:32px"><div class="empty-state-icon" style="font-size:32px">📭</div><p>Sin mensajes aún.</p></div>'}
        </div>

        <div id="tab-info" class="tab-panel">
          <div class="grid-2" style="gap:12px;font-size:13px">
            <div><strong>Mensaje:</strong><br><pre style="white-space:pre-wrap;background:var(--surface-2);padding:10px;border-radius:6px;font-family:inherit;font-size:12px">${Utils.esc(c.message || '')}</pre></div>
            <div>
              <div style="margin-bottom:8px"><strong>Pie opt-out:</strong><br><span style="color:var(--text-muted);font-size:12px">${Utils.esc(c.footer || '')}</span></div>
              <div style="margin-bottom:8px"><strong>Tipo de media:</strong> ${c.mediaType ? Utils.esc(c.mediaType) : 'Solo texto'}</div>
              <div style="margin-bottom:8px"><strong>Delay:</strong> ${c.delayMin || 3}–${c.delayMax || 8}s</div>
              <div style="margin-bottom:8px"><strong>Límite diario:</strong> ${c.dailyLimit || 1000}</div>
              <div style="margin-bottom:8px"><strong>Creada:</strong> ${Utils.formatDate(c.createdAt, true)}</div>
              <div><strong>Iniciada:</strong> ${Utils.formatDate(c.startedAt, true) || '—'}</div>
            </div>
          </div>
        </div>
      `, {
        title: c.name,
        size: 'lg',
        footer: `
          ${c.status === 'sending' ? `<button class="btn btn-warning btn-sm" onclick="Utils.modal.close();Campaigns.pause('${id}')"><i class="fas fa-pause"></i> Pausar</button>` : ''}
          ${c.status === 'paused' ? `<button class="btn btn-primary btn-sm" onclick="Utils.modal.close();Campaigns.resume('${id}')"><i class="fas fa-play"></i> Reanudar</button>` : ''}
          ${['sending','paused','queued'].includes(c.status) ? `<button class="btn btn-danger btn-sm" onclick="Utils.modal.close();Campaigns.stop('${id}','${Utils.esc(c.name)}')"><i class="fas fa-stop"></i> Detener</button>` : ''}
          <button class="btn btn-secondary btn-sm" onclick="Utils.modal.close()">Cerrar</button>
        `
      });
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  _switchTab(e, tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    e.target.classList.add('active');
    document.getElementById(tab).classList.add('active');
  },

  _msgBadge(status) {
    const map = { sent: 'success', failed: 'danger', skipped: 'warning', pending: 'gray' };
    const labels = { sent: 'Enviado', failed: 'Fallido', skipped: 'Omitido', pending: 'Pendiente' };
    return Utils.badge(labels[status] || status, map[status] || 'gray');
  },

  async pause(id) {
    Utils.loading.show('Pausando campaña...');
    try {
      await API.pauseCampaign(id);
      Utils.loading.hide();
      Utils.toast('Campaña pausada', 'warning');
      await this.load();
      this.applyFilter(document.getElementById('campFilter')?.value || 'all');
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async resume(id) {
    Utils.loading.show('Reanudando campaña...');
    try {
      await API.resumeCampaign(id);
      Utils.loading.hide();
      Utils.toast('Campaña reanudada', 'success');
      await this.load();
      this.applyFilter(document.getElementById('campFilter')?.value || 'all');
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async stop(id, name) {
    const ok = await Utils.confirm(`¿Detener la campaña <strong>${Utils.esc(name)}</strong>?<br><small>Esta acción no se puede deshacer. Los mensajes ya enviados no se pueden revertir.</small>`, {
      title: 'Detener Campaña', icon: '🛑', confirmText: 'Detener', type: 'danger'
    });
    if (!ok) return;
    Utils.loading.show('Deteniendo...');
    try {
      await API.stopCampaign(id);
      Utils.loading.hide();
      Utils.toast('Campaña detenida', 'danger');
      await this.load();
      this.applyFilter(document.getElementById('campFilter')?.value || 'all');
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async send(id, name) {
    const ok = await Utils.confirm(`¿Iniciar el envío de la campaña <strong>${Utils.esc(name)}</strong>?`, {
      title: 'Enviar Campaña', icon: '📤', confirmText: 'Enviar', type: 'success'
    });
    if (!ok) return;
    Utils.loading.show('Iniciando campaña...');
    try {
      await API.sendCampaign(id);
      Utils.loading.hide();
      Utils.toast('¡Campaña iniciada! Los mensajes se enviarán en segundo plano.', 'success', 'Enviando', 6000);
      await this.load();
      this.applyFilter('sending');
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async deleteCampaign(id, name) {
    const ok = await Utils.confirm(`¿Eliminar la campaña <strong>${Utils.esc(name)}</strong>?`, {
      title: 'Eliminar Campaña', icon: '🗑️', confirmText: 'Eliminar', type: 'danger'
    });
    if (!ok) return;
    Utils.loading.show('Eliminando...');
    try {
      await API.deleteCampaign(id);
      Utils.loading.hide();
      Utils.toast('Campaña eliminada', 'success');
      await this.load();
      this.applyFilter(document.getElementById('campFilter')?.value || 'all');
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  startPolling() {
    this.stopPolling();
    this._pollTimer = setInterval(async () => {
      if (App.currentPage !== 'campaigns') { this.stopPolling(); return; }
      const hasActive = this._data.some(c => ['sending', 'queued'].includes(c.status));
      if (hasActive) {
        try {
          const res = await API.getCampaigns();
          this._data = res.campaigns || [];
          this.applyFilter(document.getElementById('campFilter')?.value || 'all');
        } catch {}
      }
    }, 8000);
  },

  stopPolling() {
    if (this._pollTimer) { clearInterval(this._pollTimer); this._pollTimer = null; }
  }
};
