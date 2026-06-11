/* ===== DASHBOARD PAGE ===== */
const Dashboard = {
  async init() {
    const body = document.getElementById('pageBody');
    body.innerHTML = `
      <div class="stats-grid" id="dashStats">
        ${[1,2,3,4,5,6].map(() => `
          <div class="stat-card">
            <div class="stat-icon" style="background:var(--border);width:40px;height:40px;border-radius:10px;animation:pulse 1.5s infinite"></div>
            <div style="height:28px;background:var(--border);border-radius:6px;width:60%;animation:pulse 1.5s infinite"></div>
            <div style="height:14px;background:var(--border);border-radius:4px;width:80%;animation:pulse 1.5s infinite"></div>
          </div>`).join('')}
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Campañas Recientes</div>
              <div class="card-subtitle">Últimas 5 campañas</div>
            </div>
            <button class="btn btn-sm btn-secondary" onclick="App.navigate('campaigns')">Ver todas</button>
          </div>
          <div id="dashCampaigns"><div class="page-loading"><div class="spinner"></div></div></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Actividad de Bajas</div>
              <div class="card-subtitle">Últimos 7 días</div>
            </div>
            <button class="btn btn-sm btn-secondary" onclick="App.navigate('suppression')">Ver bajas</button>
          </div>
          <div id="dashUnsubChart"><div class="page-loading"><div class="spinner"></div></div></div>
        </div>
      </div>
    `;

    await this.loadData();
  },

  async loadData() {
    try {
      const result = await API.getReports({ period: '7d' });
      this.renderStats(result.stats || {});
      this.renderCampaigns(result.recentCampaigns || []);
      this.renderUnsubChart(result.unsubsByDay || []);
    } catch (e) {
      document.getElementById('dashStats').innerHTML = `
        <div class="alert alert-danger" style="grid-column:1/-1">
          <i class="fas fa-circle-xmark"></i>
          <div>Error cargando datos: ${Utils.esc(e.message)}<br>
          <small>Verifica la URL del Apps Script en <a href="#" onclick="App.navigate('settings')">Configuración</a>.</small></div>
        </div>`;
    }
  },

  renderStats(s) {
    const cards = [
      { icon: 'fa-users', color: 'green', label: 'Contactos Activos', value: s.activeContacts || 0, change: null },
      { icon: 'fa-ban', color: 'red', label: 'Con Baja', value: s.unsubscribed || 0, change: null },
      { icon: 'fa-bullhorn', color: 'blue', label: 'Campañas Activas', value: s.activeCampaigns || 0, change: null },
      { icon: 'fa-paper-plane', color: 'primary', label: 'Enviados Hoy', value: s.sentToday || 0, change: null },
      { icon: 'fa-calendar-minus', color: 'yellow', label: 'Bajas Hoy', value: s.unsubToday || 0, change: null },
      { icon: 'fa-calendar', color: 'purple', label: 'Bajas Este Mes', value: s.unsubMonth || 0, change: null }
    ];
    document.getElementById('dashStats').innerHTML = cards.map(c => `
      <div class="stat-card" style="cursor:default">
        <div class="stat-icon ${c.color}"><i class="fas ${c.icon}"></i></div>
        <div class="stat-value">${Utils.formatNum(c.value)}</div>
        <div class="stat-label">${c.label}</div>
      </div>
    `).join('');
  },

  renderCampaigns(campaigns) {
    const el = document.getElementById('dashCampaigns');
    if (!campaigns.length) {
      el.innerHTML = `<div class="empty-state" style="padding:32px 16px">
        <div class="empty-state-icon" style="font-size:36px">📢</div>
        <h3>Sin campañas aún</h3>
        <p>Crea tu primera campaña para empezar.</p>
        <button class="btn btn-primary btn-sm" onclick="App.navigate('create-campaign')">Nueva Campaña</button>
      </div>`;
      return;
    }
    el.innerHTML = `<div class="table-wrapper">
      <table>
        <thead><tr><th>Campaña</th><th>Estado</th><th>Progreso</th><th>Fecha</th></tr></thead>
        <tbody>
          ${campaigns.map(c => {
            const pct = c.totalContacts > 0 ? Math.round(((c.sentCount || 0) / c.totalContacts) * 100) : 0;
            return `<tr style="cursor:pointer" onclick="App.navigate('campaigns')">
              <td><strong>${Utils.esc(c.name)}</strong></td>
              <td>${Utils.campaignStatusBadge(c.status)}</td>
              <td>
                <div style="display:flex;align-items:center;gap:8px;min-width:100px">
                  <div class="progress-bar" style="flex:1"><div class="progress-fill" style="width:${pct}%"></div></div>
                  <span style="font-size:11px;color:var(--text-muted);white-space:nowrap">${pct}%</span>
                </div>
              </td>
              <td class="muted">${Utils.timeAgo(c.createdAt)}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  },

  renderUnsubChart(days) {
    const el = document.getElementById('dashUnsubChart');
    if (!days.length) {
      el.innerHTML = `<div class="empty-state" style="padding:32px 16px">
        <div class="empty-state-icon" style="font-size:36px">📊</div>
        <h3>Sin datos de bajas</h3>
        <p>Las bajas de los últimos 7 días aparecerán aquí.</p>
      </div>`;
      return;
    }
    const max = Math.max(...days.map(d => d.count), 1);
    el.innerHTML = `
      <div style="padding:0 8px 8px">
        <div class="mini-chart" style="height:80px">
          ${days.map(d => `
            <div class="chart-bar" style="height:${Math.max(4, (d.count / max) * 100)}%;background:var(--danger);">
              <div class="bar-tip">${d.date}: ${d.count}</div>
            </div>`).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:6px">
          <span style="font-size:10px;color:var(--text-muted)">${days[0]?.date || ''}</span>
          <span style="font-size:10px;color:var(--text-muted)">${days[days.length-1]?.date || ''}</span>
        </div>
      </div>
      <div style="display:flex;gap:20px;padding:12px 8px 0;border-top:1px solid var(--border)">
        <div>
          <div style="font-size:20px;font-weight:800">${Utils.formatNum(days.reduce((a,d) => a + d.count, 0))}</div>
          <div style="font-size:11px;color:var(--text-muted)">Total últimos 7 días</div>
        </div>
      </div>
    `;
  }
};
