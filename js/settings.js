/* ===== SETTINGS PAGE ===== */
const Settings = {
  _current: {},

  async init() {
    document.getElementById('pageBody').innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;
    try {
      const res = await API.getSettings();
      this._current = res.settings || {};
      this.render();
    } catch (e) {
      document.getElementById('pageBody').innerHTML = `<div class="alert alert-danger"><i class="fas fa-circle-xmark"></i> ${Utils.esc(e.message)}</div>`;
    }
  },

  render() {
    const s = this._current;
    document.getElementById('pageBody').innerHTML = `
      <!-- Evolution API -->
      <div class="card mb-4">
        <div class="card-header">
          <div>
            <div class="card-title"><i class="fab fa-whatsapp" style="color:var(--primary)"></i> Evolution API</div>
            <div class="card-subtitle">Conexión con tu instancia de WhatsApp</div>
          </div>
          <button class="btn btn-sm btn-secondary" onclick="Settings.testEvolution()"><i class="fas fa-plug"></i> Probar Conexión</button>
        </div>
        <div class="form-row">
          <div class="form-group" style="margin:0">
            <label class="form-label">URL de Evolution API</label>
            <input type="url" class="form-input" id="s-evo-url" value="${Utils.esc(s.evolutionUrl || '')}">
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">API Key</label>
            <input type="password" class="form-input" id="s-evo-key" value="${Utils.esc(s.evolutionKey || '')}">
          </div>
        </div>
        <div class="form-group mt-2" style="margin-bottom:0">
          <label class="form-label">Nombre de Instancia</label>
          <input type="text" class="form-input" id="s-evo-instance" value="${Utils.esc(s.evolutionInstance || '')}" style="max-width:320px">
        </div>
        <div id="evo-test-result" style="margin-top:12px"></div>
      </div>

      <!-- GAS Connection -->
      <div class="card mb-4">
        <div class="card-header">
          <div>
            <div class="card-title"><i class="fas fa-server" style="color:var(--info)"></i> Google Apps Script</div>
            <div class="card-subtitle">URL y clave del backend</div>
          </div>
          <button class="btn btn-sm btn-secondary" onclick="Settings.testGAS()"><i class="fas fa-plug"></i> Probar GAS</button>
        </div>
        <div class="form-row">
          <div class="form-group" style="margin:0">
            <label class="form-label">URL del Web App</label>
            <div class="input-group">
              <input type="url" class="form-input" id="s-gas-url" value="${Utils.esc(Utils.store.get('gasUrl') || '')}">
              <button class="btn btn-secondary" onclick="Utils.copy(document.getElementById('s-gas-url').value)"><i class="fas fa-copy"></i></button>
            </div>
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">API Key Local</label>
            <input type="text" class="form-input" id="s-api-key" value="${Utils.esc(Utils.store.get('apiKey') || '')}">
            <div class="form-hint">Esta clave se guarda en tu navegador y se envía al GAS para autenticación.</div>
          </div>
        </div>
        <div id="gas-test-result" style="margin-top:12px"></div>
      </div>

      <!-- Opt-Out -->
      <div class="card mb-4">
        <div class="card-header">
          <div>
            <div class="card-title"><i class="fas fa-shield-halved" style="color:var(--warning)"></i> Configuración de Bajas</div>
            <div class="card-subtitle">Cumplimiento de regulaciones anti-spam</div>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Pie de Mensaje Opt-Out</label>
          <textarea class="form-textarea" id="s-footer" style="min-height:70px">${Utils.esc(s.optOutFooter || 'Para dejar de recibir mensajes promocionales, responde STOP, BAJA, SALIR o UNSUBSCRIBE.')}</textarea>
          <div class="form-hint">Se añade automáticamente al final de cada mensaje de campaña. <strong>No puede eliminarse.</strong></div>
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label class="form-label">Palabras Clave de Baja</label>
          <input type="text" class="form-input" id="s-keywords" value="${Utils.esc(s.optOutKeywords || 'STOP,UNSUBSCRIBE,BAJA,SALIR,NO QUIERO,CANCELAR')}">
          <div class="form-hint">Separadas por coma. Sin espacios alrededor de las comas. No distingue mayúsculas/minúsculas.</div>
        </div>
      </div>

      <!-- Rate Limits -->
      <div class="card mb-4">
        <div class="card-header">
          <div>
            <div class="card-title"><i class="fas fa-gauge-high" style="color:var(--purple)"></i> Límites de Envío</div>
            <div class="card-subtitle">Configura los tiempos de entrega para evitar bloqueos</div>
          </div>
        </div>
        <div class="grid-4">
          <div class="form-group" style="margin:0">
            <label class="form-label">Delay Mínimo (seg)</label>
            <input type="number" class="form-input" id="s-delay-min" value="${s.delayMin || 3}" min="1" max="60">
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">Delay Máximo (seg)</label>
            <input type="number" class="form-input" id="s-delay-max" value="${s.delayMax || 8}" min="1" max="300">
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">Límite Diario</label>
            <input type="number" class="form-input" id="s-daily-limit" value="${s.dailyLimit || 1000}" min="1">
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">Límite por Hora</label>
            <input type="number" class="form-input" id="s-hourly-limit" value="${s.hourlyLimit || 100}" min="1">
          </div>
        </div>
        <div class="form-row mt-2">
          <div class="form-group" style="margin:0">
            <label class="form-label">Reintentos por Fallo</label>
            <input type="number" class="form-input" id="s-retries" value="${s.maxRetries || 3}" min="0" max="5">
            <div class="form-hint">Número de veces que se reintentará un mensaje fallido.</div>
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">Hora de Inicio Permitida</label>
            <input type="time" class="form-input" id="s-send-start" value="${s.sendStartTime || '09:00'}">
            <div class="form-hint">No se enviarán mensajes antes de esta hora (hora local del servidor).</div>
          </div>
        </div>
      </div>

      <!-- Danger Zone -->
      <div class="card mb-4" style="border-color:var(--danger)">
        <div class="card-header">
          <div>
            <div class="card-title" style="color:var(--danger)"><i class="fas fa-triangle-exclamation"></i> Zona de Peligro</div>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap">
          <button class="btn btn-danger btn-sm" onclick="Settings.resetLocalConfig()">
            <i class="fas fa-rotate-left"></i> Reiniciar Configuración Local
          </button>
        </div>
      </div>

      <div style="display:flex;gap:12px">
        <button class="btn btn-primary" onclick="Settings.save()"><i class="fas fa-save"></i> Guardar Cambios</button>
        <button class="btn btn-secondary" onclick="Settings.init()"><i class="fas fa-rotate-right"></i> Recargar</button>
      </div>
    `;
  },

  async save() {
    const gasUrl = document.getElementById('s-gas-url').value.trim();
    const apiKey = document.getElementById('s-api-key').value.trim();
    if (gasUrl) Utils.store.set('gasUrl', gasUrl);
    if (apiKey) Utils.store.set('apiKey', apiKey);

    const settings = {
      evolutionUrl: document.getElementById('s-evo-url').value.trim(),
      evolutionKey: document.getElementById('s-evo-key').value.trim(),
      evolutionInstance: document.getElementById('s-evo-instance').value.trim(),
      optOutFooter: document.getElementById('s-footer').value.trim(),
      optOutKeywords: document.getElementById('s-keywords').value.trim(),
      delayMin: document.getElementById('s-delay-min').value,
      delayMax: document.getElementById('s-delay-max').value,
      dailyLimit: document.getElementById('s-daily-limit').value,
      hourlyLimit: document.getElementById('s-hourly-limit').value,
      maxRetries: document.getElementById('s-retries').value,
      sendStartTime: document.getElementById('s-send-start').value
    };

    Utils.loading.show('Guardando...');
    try {
      await API.saveSettings(settings);
      Utils.loading.hide();
      Utils.toast('Configuración guardada', 'success');
      App.checkConnection();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  },

  async testEvolution() {
    const result = document.getElementById('evo-test-result');
    result.innerHTML = `<div style="font-size:13px;color:var(--text-muted)"><i class="fas fa-spinner fa-spin"></i> Probando conexión...</div>`;
    try {
      await API.testEvolution();
      result.innerHTML = `<div class="alert alert-success" style="margin:0"><i class="fas fa-circle-check"></i> Conexión exitosa con Evolution API</div>`;
    } catch (e) {
      result.innerHTML = `<div class="alert alert-danger" style="margin:0"><i class="fas fa-circle-xmark"></i> Error: ${Utils.esc(e.message)}</div>`;
    }
  },

  async testGAS() {
    const result = document.getElementById('gas-test-result');
    result.innerHTML = `<div style="font-size:13px;color:var(--text-muted)"><i class="fas fa-spinner fa-spin"></i> Probando...</div>`;
    try {
      await API.testConnection();
      result.innerHTML = `<div class="alert alert-success" style="margin:0"><i class="fas fa-circle-check"></i> Conexión exitosa con Google Apps Script</div>`;
    } catch (e) {
      result.innerHTML = `<div class="alert alert-danger" style="margin:0"><i class="fas fa-circle-xmark"></i> Error: ${Utils.esc(e.message)}</div>`;
    }
  },

  async resetLocalConfig() {
    const ok = await Utils.confirm(
      '¿Reiniciar la configuración local?<br><small>Se borrarán la URL del GAS y la API Key de este navegador. Deberás reconfigurar la app.</small>',
      { title: 'Reiniciar Configuración', icon: '⚠️', confirmText: 'Reiniciar', type: 'danger' }
    );
    if (!ok) return;
    Utils.store.remove('gasUrl');
    Utils.store.remove('apiKey');
    Utils.store.remove('evoUrl');
    Utils.store.remove('evoKey');
    Utils.store.remove('evoInstance');
    Utils.toast('Configuración reiniciada. Recargando...', 'info');
    setTimeout(() => window.location.reload(), 1500);
  }
};
