/* ===== CREATE CAMPAIGN PAGE ===== */
const CreateCampaign = {
  _mediaFile: null,
  _mediaUrl: null,
  _mediaType: null,
  _settings: {},

  async init(params = {}) {
    const body = document.getElementById('pageBody');
    body.innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;
    try {
      const res = await API.getSettings();
      this._settings = res.settings || {};
    } catch {
      this._settings = {};
    }
    this._mediaFile = null; this._mediaUrl = null; this._mediaType = null;
    this.render();
  },

  render() {
    const s = this._settings;
    const defaultFooter = s.optOutFooter || 'Para dejar de recibir mensajes promocionales, responde STOP, BAJA, SALIR o UNSUBSCRIBE.';

    document.getElementById('pageBody').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 380px;gap:24px;align-items:start">

        <!-- Form Column -->
        <div>
          <!-- Basic Info -->
          <div class="card mb-4">
            <div class="card-header"><div class="card-title">Información de la Campaña</div></div>
            <div class="form-group">
              <label class="form-label">Nombre de la Campaña <span class="required">*</span></label>
              <input type="text" class="form-input" id="cc-name" placeholder="Ej: Promoción Junio 2025" oninput="CreateCampaign.updatePreview()">
            </div>
          </div>

          <!-- Audience -->
          <div class="card mb-4">
            <div class="card-header"><div class="card-title">Audiencia</div></div>
            <div class="form-group">
              <label class="form-label">Enviar a</label>
              <select class="form-select" id="cc-audience" onchange="CreateCampaign.toggleTagFilter()">
                <option value="all">Todos los contactos activos</option>
                <option value="tags">Filtrar por etiquetas</option>
              </select>
            </div>
            <div id="cc-tag-filter" class="form-group hidden">
              <label class="form-label">Etiquetas (separadas por coma)</label>
              <input type="text" class="form-input" id="cc-tags" placeholder="vip, cliente, etc." oninput="CreateCampaign.estimateAudience()">
              <div class="form-hint">Solo se enviarán contactos que tengan AL MENOS una de estas etiquetas.</div>
            </div>
            <div id="cc-audience-estimate" style="font-size:13px;color:var(--text-muted)">
              <i class="fas fa-spinner fa-spin"></i> Calculando audiencia...
            </div>
          </div>

          <!-- Message -->
          <div class="card mb-4">
            <div class="card-header"><div class="card-title">Mensaje</div></div>

            <!-- Media upload -->
            <div class="form-group">
              <label class="form-label">Adjunto (opcional)</label>
              <div id="cc-media-zone">
                <div style="display:flex;gap:8px">
                  <button class="btn btn-secondary btn-sm" onclick="document.getElementById('cc-media-file').click()">
                    <i class="fas fa-paperclip"></i> Adjuntar archivo
                  </button>
                  <input type="file" id="cc-media-file" style="display:none" accept="image/*,video/*,.pdf,.doc,.docx" onchange="CreateCampaign.handleMedia(this.files[0])">
                </div>
              </div>
              <div id="cc-media-preview" class="hidden" style="margin-top:10px"></div>
            </div>

            <div class="form-group">
              <label class="form-label">Texto del mensaje <span class="required">*</span></label>
              <textarea class="form-textarea" id="cc-message" style="min-height:140px" placeholder="Escribe tu mensaje aquí..." oninput="CreateCampaign.updatePreview(); CreateCampaign.updateCharCount()"></textarea>
              <div class="char-counter" id="cc-char-count">0 caracteres</div>
              <div class="form-hint">Puedes usar {{nombre}} para personalizar con el nombre del contacto.</div>
            </div>

            <div class="form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <label class="form-label" style="margin:0">Pie de Opt-Out</label>
                <div class="toggle-wrap">
                  <label class="toggle">
                    <input type="checkbox" id="cc-footer-enabled" checked onchange="CreateCampaign.updatePreview()">
                    <span class="toggle-slider"></span>
                  </label>
                  <span class="toggle-label" style="font-size:12px">Incluir</span>
                </div>
              </div>
              <textarea class="form-textarea" id="cc-footer" style="min-height:60px;font-size:12px;color:var(--text-muted)">${Utils.esc(defaultFooter)}</textarea>
              <div class="form-hint" style="color:var(--warning)"><i class="fas fa-shield-halved"></i> Requerido por regulaciones anti-spam.</div>
            </div>
          </div>

          <!-- Delivery Settings -->
          <div class="card mb-4">
            <div class="card-header"><div class="card-title">Configuración de Envío</div></div>
            <div class="form-row">
              <div class="form-group" style="margin:0">
                <label class="form-label">Delay mínimo (segundos)</label>
                <input type="number" class="form-input" id="cc-delay-min" value="${s.delayMin || 3}" min="1" max="60">
              </div>
              <div class="form-group" style="margin:0">
                <label class="form-label">Delay máximo (segundos)</label>
                <input type="number" class="form-input" id="cc-delay-max" value="${s.delayMax || 8}" min="1" max="120">
              </div>
            </div>
            <div class="form-row mt-2">
              <div class="form-group" style="margin:0">
                <label class="form-label">Límite diario</label>
                <input type="number" class="form-input" id="cc-daily-limit" value="${s.dailyLimit || 1000}" min="1">
              </div>
              <div class="form-group" style="margin:0">
                <label class="form-label">Límite por hora</label>
                <input type="number" class="form-input" id="cc-hourly-limit" value="${s.hourlyLimit || 100}" min="1">
              </div>
            </div>
            <div class="form-group mt-2">
              <label class="form-label">Reintentos en caso de fallo</label>
              <input type="number" class="form-input" id="cc-retries" value="${s.maxRetries || 3}" min="0" max="5">
            </div>
          </div>

          <!-- Schedule -->
          <div class="card mb-4">
            <div class="card-header"><div class="card-title">Programación</div></div>
            <div class="form-group">
              <label class="form-label">Cuándo enviar</label>
              <select class="form-select" id="cc-schedule-type" onchange="CreateCampaign.toggleSchedule()">
                <option value="now">Enviar inmediatamente</option>
                <option value="scheduled">Programar para fecha/hora</option>
                <option value="draft">Guardar como borrador</option>
              </select>
            </div>
            <div id="cc-schedule-date" class="form-group hidden">
              <label class="form-label">Fecha y hora</label>
              <input type="datetime-local" class="form-input" id="cc-scheduled-at">
            </div>
          </div>

          <!-- Action buttons -->
          <div style="display:flex;gap:12px;flex-wrap:wrap">
            <button class="btn btn-secondary" onclick="App.navigate('campaigns')">
              <i class="fas fa-arrow-left"></i> Cancelar
            </button>
            <button class="btn btn-secondary" onclick="CreateCampaign.submit('draft')">
              <i class="fas fa-floppy-disk"></i> Guardar Borrador
            </button>
            <button class="btn btn-primary" id="cc-send-btn" onclick="CreateCampaign.submit('send')">
              <i class="fas fa-paper-plane"></i> Crear y Enviar
            </button>
          </div>
        </div>

        <!-- Preview Column -->
        <div style="position:sticky;top:80px">
          <div class="card">
            <div class="card-header"><div class="card-title">Vista Previa</div></div>
            <div class="message-preview-wrapper">
              <div class="message-bubble" id="cc-preview-bubble">
                <div style="color:var(--text-muted);font-size:12px;font-style:italic">El mensaje aparecerá aquí...</div>
              </div>
            </div>
            <div style="margin-top:16px;font-size:12px;color:var(--text-muted)">
              <i class="fas fa-info-circle"></i> Vista previa con datos de ejemplo. <strong>{{nombre}}</strong> se reemplaza con el nombre real de cada contacto.
            </div>
          </div>

          <div class="card mt-4" id="cc-audience-card">
            <div class="card-title" style="margin-bottom:12px">Resumen</div>
            <div id="cc-summary-content" style="font-size:13px">
              <div style="color:var(--text-muted)">Completa el formulario para ver el resumen.</div>
            </div>
          </div>
        </div>
      </div>
    `;

    setTimeout(() => this.estimateAudience(), 300);
  },

  toggleTagFilter() {
    const v = document.getElementById('cc-audience').value;
    const el = document.getElementById('cc-tag-filter');
    if (v === 'tags') el.classList.remove('hidden');
    else el.classList.add('hidden');
    this.estimateAudience();
  },

  async estimateAudience() {
    const el = document.getElementById('cc-audience-estimate');
    if (!el) return;
    el.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Calculando...`;
    try {
      const audience = document.getElementById('cc-audience')?.value || 'all';
      const tags = audience === 'tags' ? (document.getElementById('cc-tags')?.value || '') : '';
      const res = await API.getContacts({ activeOnly: true, tags });
      const count = (res.contacts || []).length;
      el.innerHTML = `<i class="fas fa-users" style="color:var(--success)"></i> <strong>${Utils.formatNum(count)}</strong> contactos recibirán esta campaña`;
      document.getElementById('cc-summary-content').innerHTML = `
        <div style="margin-bottom:8px"><i class="fas fa-users" style="color:var(--primary)"></i> <strong>${Utils.formatNum(count)}</strong> destinatarios</div>
        <div style="margin-bottom:8px"><i class="fas fa-clock" style="color:var(--info)"></i> Tiempo estimado: <strong>${this.estimateTime(count)}</strong></div>
        <div><i class="fas fa-shield-halved" style="color:var(--success)"></i> Pie opt-out: <strong>${document.getElementById('cc-footer-enabled')?.checked ? 'Incluido' : 'Omitido'}</strong></div>
      `;
    } catch {
      el.innerHTML = `<span style="color:var(--danger)">Error calculando audiencia</span>`;
    }
  },

  estimateTime(count) {
    const min = parseInt(document.getElementById('cc-delay-min')?.value || 3);
    const max = parseInt(document.getElementById('cc-delay-max')?.value || 8);
    const avgDelay = (min + max) / 2;
    const totalSecs = count * avgDelay;
    if (totalSecs < 60) return `${totalSecs}s`;
    if (totalSecs < 3600) return `~${Math.round(totalSecs / 60)} minutos`;
    return `~${(totalSecs / 3600).toFixed(1)} horas`;
  },

  updatePreview() {
    const bubble = document.getElementById('cc-preview-bubble');
    if (!bubble) return;
    const message = (document.getElementById('cc-message')?.value || '').replace(/{{nombre}}/gi, 'María García');
    const footer = document.getElementById('cc-footer-enabled')?.checked
      ? (document.getElementById('cc-footer')?.value || '') : '';
    const mediaType = this._mediaType;

    let html = '';
    if (mediaType && this._mediaUrl) {
      const isImage = mediaType === 'image';
      html += `<div class="bubble-media">${isImage ? `<img src="${this._mediaUrl}" style="width:100%;height:100%;object-fit:cover">` : `<i class="fas fa-file" style="font-size:28px"></i>`}</div>`;
    }
    html += Utils.esc(message || '').replace(/\n/g, '<br>');
    if (footer) html += `<div class="bubble-footer">${Utils.esc(footer)}</div>`;
    html += `<div class="bubble-time">${new Date().toLocaleTimeString('es-MX', {hour:'2-digit',minute:'2-digit'})}</div>`;

    bubble.innerHTML = html;
  },

  updateCharCount() {
    const msg = document.getElementById('cc-message')?.value || '';
    const el = document.getElementById('cc-char-count');
    if (!el) return;
    const len = msg.length;
    el.textContent = `${len} caracteres`;
    el.className = `char-counter ${len > 1600 ? 'error' : len > 1000 ? 'warn' : ''}`;
  },

  toggleSchedule() {
    const v = document.getElementById('cc-schedule-type')?.value;
    const el = document.getElementById('cc-schedule-date');
    if (v === 'scheduled') el.classList.remove('hidden');
    else el.classList.add('hidden');
  },

  async handleMedia(file) {
    if (!file) return;
    const maxMB = 16;
    if (file.size > maxMB * 1024 * 1024) {
      Utils.toast(`El archivo supera ${maxMB}MB`, 'error'); return;
    }

    const mimeType = file.type;
    if (mimeType.startsWith('image/')) this._mediaType = 'image';
    else if (mimeType.startsWith('video/')) this._mediaType = 'video';
    else this._mediaType = 'document';

    const preview = document.getElementById('cc-media-preview');
    preview.innerHTML = `<div class="media-preview"><div class="media-thumb"><i class="fas fa-spinner fa-spin"></i></div><div class="media-info"><div class="media-name">${Utils.esc(file.name)}</div><div class="media-size">Subiendo...</div></div></div>`;
    preview.classList.remove('hidden');

    try {
      const base64 = await API.fileToBase64(file);
      const res = await API.uploadMedia(base64, file.name, mimeType);
      this._mediaUrl = res.url;
      this._mediaFile = file;

      const thumbHtml = this._mediaType === 'image'
        ? `<img src="${this._mediaUrl}">`
        : `<i class="fas fa-${this._mediaType === 'video' ? 'video' : 'file'}"></i>`;

      preview.innerHTML = `
        <div class="media-preview">
          <div class="media-thumb">${thumbHtml}</div>
          <div class="media-info">
            <div class="media-name">${Utils.esc(file.name)}</div>
            <div class="media-size">${(file.size / 1024).toFixed(1)} KB · ${this._mediaType}</div>
          </div>
          <i class="fas fa-times media-remove" onclick="CreateCampaign.removeMedia()" title="Eliminar"></i>
        </div>`;
      this.updatePreview();
    } catch (e) {
      preview.innerHTML = `<div class="alert alert-danger" style="margin:0"><i class="fas fa-circle-xmark"></i> Error: ${Utils.esc(e.message)}</div>`;
      this._mediaFile = null; this._mediaUrl = null; this._mediaType = null;
    }
  },

  removeMedia() {
    this._mediaFile = null; this._mediaUrl = null; this._mediaType = null;
    document.getElementById('cc-media-preview').classList.add('hidden');
    document.getElementById('cc-media-preview').innerHTML = '';
    document.getElementById('cc-media-file').value = '';
    this.updatePreview();
  },

  async submit(action) {
    const name = document.getElementById('cc-name')?.value.trim();
    const message = document.getElementById('cc-message')?.value.trim();
    const footer = document.getElementById('cc-footer-enabled')?.checked
      ? document.getElementById('cc-footer')?.value.trim() : '';
    const audience = document.getElementById('cc-audience')?.value;
    const tagsFilter = document.getElementById('cc-tags')?.value.trim();
    const delayMin = parseInt(document.getElementById('cc-delay-min')?.value || 3);
    const delayMax = parseInt(document.getElementById('cc-delay-max')?.value || 8);
    const dailyLimit = parseInt(document.getElementById('cc-daily-limit')?.value || 1000);
    const hourlyLimit = parseInt(document.getElementById('cc-hourly-limit')?.value || 100);
    const maxRetries = parseInt(document.getElementById('cc-retries')?.value || 3);
    const scheduleType = document.getElementById('cc-schedule-type')?.value;
    const scheduledAt = document.getElementById('cc-scheduled-at')?.value;

    if (!name) { Utils.toast('El nombre de la campaña es requerido', 'warning'); return; }
    if (!message) { Utils.toast('El mensaje es requerido', 'warning'); return; }
    if (delayMin > delayMax) { Utils.toast('El delay mínimo no puede ser mayor al máximo', 'warning'); return; }
    if (action === 'send') {
      const ok = await Utils.confirm(`
        ¿Crear y enviar la campaña <strong>${Utils.esc(name)}</strong>?<br>
        <small>Los mensajes comenzarán a enviarse en segundo plano.</small>
      `, { title: 'Confirmar Envío', icon: '📤', confirmText: 'Enviar', type: 'success' });
      if (!ok) return;
    }

    const campaign = {
      name, message, footer,
      audience, tagsFilter,
      mediaUrl: this._mediaUrl || '',
      mediaType: this._mediaType || '',
      delayMin, delayMax, dailyLimit, hourlyLimit, maxRetries,
      status: action === 'draft' || scheduleType === 'draft' ? 'draft' : 'draft',
      scheduledAt: scheduleType === 'scheduled' ? scheduledAt : ''
    };

    Utils.loading.show('Creando campaña...');
    try {
      const res = await API.createCampaign(campaign);
      const id = res.id;

      if (action === 'send' && scheduleType === 'now') {
        try {
          await API.sendCampaign(id);
          Utils.loading.hide();
          Utils.toast('¡Campaña creada e iniciada! Los mensajes se enviarán en segundo plano.', 'success', 'Campaña Enviando', 8000);
        } catch (e) {
          Utils.loading.hide();
          Utils.toast(`Campaña creada pero error al iniciar: ${e.message}`, 'warning', 'Atención', 8000);
        }
      } else {
        Utils.loading.hide();
        Utils.toast(`Campaña ${action === 'draft' ? 'guardada como borrador' : 'programada'} correctamente`, 'success');
      }
      App.navigate('campaigns');
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(e.message, 'error');
    }
  }
};
