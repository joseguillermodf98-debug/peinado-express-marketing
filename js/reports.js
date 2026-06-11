/* ===== REPORTS PAGE ===== */
const Reports = {
  async init() {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const end = today.toISOString().split('T')[0];

    document.getElementById('pageBody').innerHTML = `
      <div class="toolbar" style="margin-bottom:20px">
        <div class="toolbar-left">
          <div style="display:flex;align-items:center;gap:8px;font-size:13px">
            <label style="font-weight:600;color:var(--text-muted)">Desde</label>
            <input type="date" class="form-input" id="rptStart" value="${start}" style="width:160px;height:36px">
            <label style="font-weight:600;color:var(--text-muted)">Hasta</label>
            <input type="date" class="form-input" id="rptEnd" value="${end}" style="width:160px;height:36px">
          </div>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-primary btn-sm" onclick="Reports.load()"><i class="fas fa-chart-line"></i> Generar Reporte</button>
        </div>
      </div>

      <div id="rpt-content"><div class="page-loading"><div class="spinner"></div></div></div>
    `;

    await this.load();
  },

  async load() {
    const start = document.getElementById('rptStart')?.value;
    const end = document.getElementById('rptEnd')?.value;
    const content = document.getElementById('rpt-content');
    if (!start || !end) { Utils.toast('Selecciona un rango de fechas', 'warning'); return; }
    content.innerHTML = `<div class="page-loading"><div class="spinner"></div><span>Generando reporte...</span></div>`;

    try {
      const res = await API.getReports({ startDate: start, endDate: end });
      const s = res.stats || {};
      const campaigns = res.campaigns || [];
      const unsubsByDay = res.unsubsByDay || [];

      content.innerHTML = `
        <!-- Metrics Grid -->
        <div class="stats-grid" style="margin-bottom:24px">
          ${this._statCard('fa-users', 'green', 'Contactos Activos', s.activeContacts || 0)}
          ${this._statCard('fa-ban', 'red', 'Total con Baja', s.unsubscribed || 0)}
          ${this._statCard('fa-calendar-day', 'yellow', 'Bajas en el Período', s.unsubPeriod || 0)}
          ${this._statCard('fa-paper-plane', 'primary', 'Mensajes Enviados', s.totalSent || 0)}
          ${this._statCard('fa-circle-xmark', 'red', 'Mensajes Fallidos', s.totalFailed || 0)}
          ${this._statCard('fa-circle-minus', 'yellow', 'Mensajes Omitidos', s.totalSkipped || 0)}
        </div>

        <div class="grid-2" style="gap:20px;margin-bottom:24px">
          <!-- Unsubscribe chart -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Bajas por Día</div>
              <span style="font-size:12px;color:var(--text-muted)">${start} – ${end}</span>
            </div>
            ${this._renderBarChart(unsubsByDay, 'count', 'date', 'var(--danger)')}
          </div>

          <!-- Campaign summary -->
          <div class="card">
            <div class="card-header"><div class="card-title">Resumen por Campaña</div></div>
            ${this._renderCampaignPie(campaigns)}
          </div>
        </div>

        <!-- Campaign Table -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">Desempeño de Campañas</div>
            <button class="btn btn-sm btn-secondary" onclick="Reports.exportReport()"><i class="fas fa-download"></i> Exportar</button>
          </div>
          ${this._renderCampaignTable(campaigns)}
        </div>
      `;
    } catch (e) {
      content.innerHTML = `<div class="alert alert-danger"><i class="fas fa-circle-xmark"></i> Error: ${Utils.esc(e.message)}</div>`;
    }
  },

  _statCard(icon, color, label, value) {
    return `
      <div class="stat-card">
        <div class="stat-icon ${color}"><i class="fas ${icon}"></i></div>
        <div class="stat-value">${Utils.formatNum(value)}</div>
        <div class="stat-label">${label}</div>
      </div>`;
  },

  _renderBarChart(days, valueKey, labelKey, color = 'var(--primary)') {
    if (!days.length) return `<div class="empty-state" style="padding:32px 16px"><div style="font-size:32px">📊</div><p>Sin datos</p></div>`;
    const max = Math.max(...days.map(d => d[valueKey] || 0), 1);
    return `
      <div style="padding:0 4px">
        <div class="mini-chart" style="height:100px">
          ${days.map(d => `
            <div class="chart-bar" style="height:${Math.max(4, ((d[valueKey]||0) / max) * 100)}%;background:${color}">
              <div class="bar-tip">${d[labelKey]}: ${d[valueKey] || 0}</div>
            </div>`).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:4px">
          <span style="font-size:10px;color:var(--text-muted)">${days[0]?.[labelKey] || ''}</span>
          <span style="font-size:10px;color:var(--text-muted)">${days[days.length-1]?.[labelKey] || ''}</span>
        </div>
      </div>`;
  },

  _renderCampaignPie(campaigns) {
    if (!campaigns.length) return `<div class="empty-state" style="padding:24px"><p>Sin campañas en este período</p></div>`;
    const statuses = ['completed','sending','paused','stopped','draft','failed'];
    const colors = { completed:'var(--success)', sending:'var(--info)', paused:'var(--warning)', stopped:'var(--danger)', draft:'var(--text-muted)', failed:'var(--danger)' };
    const labels = { completed:'Completadas', sending:'Enviando', paused:'Pausadas', stopped:'Detenidas', draft:'Borradores', failed:'Fallidas' };
    const counts = {};
    statuses.forEach(s => counts[s] = campaigns.filter(c => c.status === s).length);

    return `
      <div style="padding:8px 0">
        ${statuses.filter(s => counts[s] > 0).map(s => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="width:10px;height:10px;border-radius:50%;background:${colors[s]};display:inline-block;flex-shrink:0"></span>
              <span style="font-size:13px">${labels[s]}</span>
            </div>
            <strong style="font-size:14px">${counts[s]}</strong>
          </div>`).join('')}
        <div style="margin-top:12px;font-size:13px;color:var(--text-muted)">
          Total: <strong>${campaigns.length}</strong> campañas
        </div>
      </div>`;
  },

  _renderCampaignTable(campaigns) {
    if (!campaigns.length) return `<div class="empty-state" style="padding:32px"><p>Sin campañas en este período</p></div>`;
    const rows = campaigns.map(c => {
      const sent = c.sentCount || 0;
      const total = c.totalContacts || 0;
      const rate = total > 0 ? `${Math.round((sent / total) * 100)}%` : '—';
      const unsubRate = sent > 0 ? `${((c.unsubscribedFromCampaign || 0) / sent * 100).toFixed(1)}%` : '—';
      return `
        <tr>
          <td><strong>${Utils.esc(c.name)}</strong></td>
          <td>${Utils.campaignStatusBadge(c.status)}</td>
          <td>${Utils.formatNum(total)}</td>
          <td><span style="color:var(--success)">${Utils.formatNum(sent)}</span></td>
          <td><span style="color:var(--danger)">${Utils.formatNum(c.failedCount || 0)}</span></td>
          <td><span style="color:var(--warning)">${Utils.formatNum(c.skippedCount || 0)}</span></td>
          <td><strong>${rate}</strong></td>
          <td>${c.unsubscribedFromCampaign ? `<span style="color:var(--danger)">${Utils.formatNum(c.unsubscribedFromCampaign)} (${unsubRate})</span>` : '0'}</td>
          <td class="muted">${Utils.formatDate(c.createdAt)}</td>
        </tr>`;
    }).join('');

    return `
      <div class="table-wrapper">
        <table>
          <thead><tr>
            <th>Campaña</th><th>Estado</th><th>Total</th><th>Enviados</th>
            <th>Fallidos</th><th>Omitidos</th><th>Tasa Envío</th><th>Bajas Generadas</th><th>Fecha</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  },

  exportReport() {
    const start = document.getElementById('rptStart')?.value;
    const end = document.getElementById('rptEnd')?.value;
    const rows = document.querySelectorAll('#rpt-content table tbody tr');
    if (!rows.length) { Utils.toast('Sin datos para exportar', 'warning'); return; }
    Utils.toast('Exportando...', 'info');
    const headers = Array.from(document.querySelectorAll('#rpt-content table thead th')).map(th => th.textContent);
    const data = Array.from(rows).map(tr => {
      const cells = Array.from(tr.querySelectorAll('td')).map(td => td.textContent.trim());
      const obj = {};
      headers.forEach((h, i) => { obj[h] = cells[i] || ''; });
      return obj;
    });
    Utils.exportCSV(data, `reporte_${start}_${end}.csv`);
  }
};
