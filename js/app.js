/* ===== MAIN APPLICATION ===== */
const App = {
  currentPage: null,
  pollInterval: null,

  pages: {
    dashboard:       { title: 'Dashboard',        module: () => Dashboard },
    contacts:        { title: 'Contactos',         module: () => Contacts },
    import:          { title: 'Importar Contactos', module: () => Import },
    campaigns:       { title: 'Campañas',          module: () => Campaigns },
    'create-campaign': { title: 'Nueva Campaña',   module: () => CreateCampaign },
    suppression:     { title: 'Lista de Bajas',    module: () => Suppression },
    reports:         { title: 'Reportes',          module: () => Reports },
    settings:        { title: 'Configuración',     module: () => Settings }
  },

  nav: [
    { section: 'Principal' },
    { page: 'dashboard',         icon: 'fas fa-chart-line',  label: 'Dashboard' },
    { section: 'Contactos' },
    { page: 'contacts',          icon: 'fas fa-users',       label: 'Contactos' },
    { page: 'import',            icon: 'fas fa-file-import', label: 'Importar' },
    { page: 'suppression',       icon: 'fas fa-ban',         label: 'Lista de Bajas' },
    { section: 'Campañas' },
    { page: 'campaigns',         icon: 'fas fa-bullhorn',    label: 'Campañas' },
    { page: 'create-campaign',   icon: 'fas fa-plus-circle', label: 'Nueva Campaña' },
    { section: 'Análisis' },
    { page: 'reports',           icon: 'fas fa-chart-bar',   label: 'Reportes' },
    { section: 'Sistema' },
    { page: 'settings',          icon: 'fas fa-cog',         label: 'Configuración' }
  ],

  init() {
    if (!Utils.store.get('gasUrl')) {
      this.renderSetup();
    } else {
      this.renderLayout();
      this.navigate('dashboard');
      this.checkConnection();
    }
  },

  renderLayout() {
    const navItems = this.nav.map(item => {
      if (item.section) return `<div class="nav-section-label">${item.section}</div>`;
      return `
        <div class="nav-item" data-page="${item.page}" onclick="App.navigate('${item.page}')">
          <i class="${item.icon}"></i>
          <span>${item.label}</span>
        </div>`;
    }).join('');

    document.getElementById('root').innerHTML = `
      <div class="app-layout">
        <aside class="sidebar">
          <div class="sidebar-brand">
            <div class="brand-icon"><i class="fab fa-whatsapp"></i></div>
            <div>
              <div class="brand-name">Peinado Express</div>
              <div class="brand-sub">WhatsApp Marketing</div>
            </div>
          </div>
          <nav class="sidebar-nav">${navItems}</nav>
          <div class="sidebar-footer">
            <div class="status-indicator" id="statusIndicator">
              <span class="status-dot" id="statusDot"></span>
              <span id="statusText">Verificando...</span>
            </div>
          </div>
        </aside>
        <div class="main-content">
          <header class="top-header">
            <h1 class="page-title" id="pageTitle">Dashboard</h1>
            <div class="header-actions">
              <button class="header-btn" onclick="App.refreshPage()" title="Actualizar"><i class="fas fa-rotate-right"></i></button>
              <button class="header-btn" onclick="App.navigate('settings')" title="Configuración"><i class="fas fa-cog"></i></button>
            </div>
          </header>
          <div class="page-body" id="pageBody"></div>
        </div>
      </div>
    `;
  },

  navigate(page, params = {}) {
    if (!this.pages[page]) return;
    this.currentPage = page;
    this._updateNav(page);

    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = this.pages[page].title;

    const body = document.getElementById('pageBody');
    if (!body) return;
    body.innerHTML = `<div class="page-loading"><div class="spinner"></div><span>Cargando...</span></div>`;

    const mod = this.pages[page].module();
    if (mod && typeof mod.init === 'function') {
      try { mod.init(params); }
      catch (e) {
        body.innerHTML = `<div class="alert alert-danger"><i class="fas fa-circle-xmark"></i> Error al cargar la página: ${Utils.esc(e.message)}</div>`;
      }
    }
  },

  _updateNav(page) {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.page === page);
    });
  },

  refreshPage() {
    if (this.currentPage) this.navigate(this.currentPage);
  },

  async checkConnection() {
    const dot = document.getElementById('statusDot');
    const txt = document.getElementById('statusText');
    try {
      await API.testConnection();
      if (dot) { dot.className = 'status-dot connected'; }
      if (txt) txt.textContent = 'Conectado';
    } catch {
      if (dot) { dot.className = 'status-dot error'; }
      if (txt) txt.textContent = 'Sin conexión';
    }
  },

  /* ===== SETUP WIZARD ===== */
  renderSetup() {
    document.getElementById('root').innerHTML = `
      <div class="setup-wrapper">
        <div class="setup-card">
          <div class="setup-logo">
            <div class="setup-logo-icon"><i class="fab fa-whatsapp"></i></div>
            <div>
              <div class="setup-title">Peinado Express</div>
              <div class="setup-sub">WhatsApp Marketing Platform</div>
            </div>
          </div>

          <div class="steps-indicator" id="setupStepDots">
            <div class="step-dot active"></div>
            <div class="step-dot"></div>
            <div class="step-dot"></div>
          </div>

          <!-- Step 1: GAS URL -->
          <div class="setup-step active" id="setup-step-1">
            <div class="step-heading">Conectar Google Apps Script</div>
            <div class="step-desc">Ingresa la URL de tu Web App de Google Apps Script.</div>
            <div class="form-group">
              <label class="form-label">URL del Web App <span class="required">*</span></label>
              <input type="url" class="form-input" id="setup-gas-url" placeholder="https://script.google.com/macros/s/.../exec">
              <div class="form-hint">Obtén esta URL al desplegar tu Apps Script como Web App.</div>
            </div>
            <div class="form-group">
              <label class="form-label">API Key (clave de seguridad) <span class="required">*</span></label>
              <input type="text" class="form-input" id="setup-api-key" placeholder="mi-clave-secreta-123">
              <div class="form-hint">Define esta misma clave en el Apps Script (constante API_KEY).</div>
            </div>
            <button class="btn btn-primary" style="width:100%" onclick="App.setupStep1()">
              Verificar Conexión <i class="fas fa-arrow-right"></i>
            </button>
          </div>

          <!-- Step 2: Evolution API -->
          <div class="setup-step" id="setup-step-2">
            <div class="step-heading">Configurar Evolution API</div>
            <div class="step-desc">Datos de tu instancia de Evolution API para enviar mensajes.</div>
            <div class="form-group">
              <label class="form-label">URL de Evolution API <span class="required">*</span></label>
              <input type="url" class="form-input" id="setup-evo-url" placeholder="https://api.tudominio.com">
            </div>
            <div class="form-group">
              <label class="form-label">API Key de Evolution <span class="required">*</span></label>
              <input type="text" class="form-input" id="setup-evo-key" placeholder="tu-api-key">
            </div>
            <div class="form-group">
              <label class="form-label">Nombre de Instancia <span class="required">*</span></label>
              <input type="text" class="form-input" id="setup-evo-instance" placeholder="peinado-express">
            </div>
            <div style="display:flex; gap:10px;">
              <button class="btn btn-secondary" onclick="App.setupGoTo(1)"><i class="fas fa-arrow-left"></i> Anterior</button>
              <button class="btn btn-primary" style="flex:1" onclick="App.setupStep2()">Siguiente <i class="fas fa-arrow-right"></i></button>
            </div>
          </div>

          <!-- Step 3: Opt-out settings -->
          <div class="setup-step" id="setup-step-3">
            <div class="step-heading">Configuración de Bajas</div>
            <div class="step-desc">Pie de mensaje predeterminado para cumplimiento anti-spam.</div>
            <div class="form-group">
              <label class="form-label">Mensaje de Opt-Out</label>
              <textarea class="form-textarea" id="setup-footer" style="min-height:80px">Para dejar de recibir mensajes promocionales, responde STOP, BAJA, SALIR o UNSUBSCRIBE.</textarea>
            </div>
            <div class="alert alert-info">
              <i class="fas fa-circle-info"></i>
              <div>Este pie se añade automáticamente a cada mensaje de campaña. Puedes editarlo luego en Configuración.</div>
            </div>
            <div style="display:flex; gap:10px;">
              <button class="btn btn-secondary" onclick="App.setupGoTo(2)"><i class="fas fa-arrow-left"></i> Anterior</button>
              <button class="btn btn-primary" style="flex:1" onclick="App.setupStep3()">
                <i class="fas fa-check"></i> Finalizar Configuración
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async setupStep1() {
    const gasUrl = document.getElementById('setup-gas-url').value.trim();
    const apiKey = document.getElementById('setup-api-key').value.trim();
    if (!gasUrl || !apiKey) { Utils.toast('Completa todos los campos', 'warning'); return; }

    Utils.store.set('gasUrl', gasUrl);
    Utils.store.set('apiKey', apiKey);

    Utils.loading.show('Verificando conexión...');
    try {
      await API.testConnection();
      Utils.loading.hide();
      Utils.toast('Conexión exitosa con Google Apps Script', 'success');
      this.setupGoTo(2);
    } catch (e) {
      Utils.loading.hide();
      Utils.store.remove('gasUrl');
      Utils.store.remove('apiKey');
      Utils.toast(`Error: ${e.message}`, 'error', 'Error de Conexión', 8000);
    }
  },

  setupStep2() {
    const evoUrl = document.getElementById('setup-evo-url').value.trim();
    const evoKey = document.getElementById('setup-evo-key').value.trim();
    const evoInstance = document.getElementById('setup-evo-instance').value.trim();
    if (!evoUrl || !evoKey || !evoInstance) { Utils.toast('Completa todos los campos', 'warning'); return; }
    Utils.store.set('evoUrl', evoUrl);
    Utils.store.set('evoKey', evoKey);
    Utils.store.set('evoInstance', evoInstance);
    this.setupGoTo(3);
  },

  async setupStep3() {
    const footer = document.getElementById('setup-footer').value.trim();
    Utils.loading.show('Guardando configuración...');
    try {
      await API.saveSettings({
        evolutionUrl: Utils.store.get('evoUrl'),
        evolutionKey: Utils.store.get('evoKey'),
        evolutionInstance: Utils.store.get('evoInstance'),
        optOutFooter: footer,
        optOutKeywords: 'STOP,UNSUBSCRIBE,BAJA,SALIR,NO QUIERO,CANCELAR',
        delayMin: '3',
        delayMax: '8',
        dailyLimit: '1000',
        hourlyLimit: '100',
        maxRetries: '3'
      });
      Utils.loading.hide();
      Utils.toast('¡Configuración guardada!', 'success');
      this.renderLayout();
      this.navigate('dashboard');
      this.checkConnection();
    } catch (e) {
      Utils.loading.hide();
      Utils.toast(`Error guardando: ${e.message}`, 'error');
    }
  },

  setupGoTo(step) {
    document.querySelectorAll('.setup-step').forEach(s => s.classList.remove('active'));
    document.getElementById(`setup-step-${step}`).classList.add('active');
    const dots = document.querySelectorAll('.step-dot');
    dots.forEach((d, i) => {
      d.className = 'step-dot' + (i < step - 1 ? ' done' : i === step - 1 ? ' active' : '');
    });
  }
};

/* ===== BOOT ===== */
document.addEventListener('DOMContentLoaded', () => App.init());
