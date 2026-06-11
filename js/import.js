/* ===== IMPORT PAGE ===== */
const Import = {
  _parsedData: [],
  _mapping: {},

  init() {
    document.getElementById('pageBody').innerHTML = `
      <div class="card mb-4">
        <div class="card-header">
          <div>
            <div class="card-title">Importar desde Excel / CSV</div>
            <div class="card-subtitle">Sube un archivo .xlsx, .xls o .csv con tu lista de contactos</div>
          </div>
        </div>

        <div id="importDropzone" class="dropzone" onclick="document.getElementById('importFile').click()" ondragover="Import.onDragOver(event)" ondragleave="Import.onDragLeave(event)" ondrop="Import.onDrop(event)">
          <input type="file" id="importFile" class="dropzone-input" accept=".xlsx,.xls,.csv" onchange="Import.handleFile(this.files[0])">
          <div class="dropzone-icon"><i class="fas fa-file-spreadsheet"></i></div>
          <div class="dropzone-title">Arrastra tu archivo aquí</div>
          <div class="dropzone-desc">o haz clic para seleccionar · Soporta XLSX, XLS, CSV</div>
        </div>

        <div class="mt-4">
          <div class="alert alert-info">
            <i class="fas fa-circle-info"></i>
            <div>
              <strong>Formato recomendado:</strong> El archivo debe tener columnas identificables como
              <strong>teléfono/phone</strong> (requerido), nombre/name, etiquetas/tags.
              El sistema detecta columnas automáticamente.
            </div>
          </div>
        </div>
      </div>

      <div id="importPreview" class="hidden"></div>
    `;
  },

  onDragOver(e) {
    e.preventDefault();
    document.getElementById('importDropzone').classList.add('drag-over');
  },

  onDragLeave() {
    document.getElementById('importDropzone').classList.remove('drag-over');
  },

  onDrop(e) {
    e.preventDefault();
    document.getElementById('importDropzone').classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) this.handleFile(file);
  },

  handleFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      Utils.toast('Formato no soportado. Usa XLSX, XLS o CSV.', 'error'); return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (ext === 'csv') this.parseCSV(e.target.result, file.name);
      else this.parseExcel(e.target.result, file.name);
    };
    if (ext === 'csv') reader.readAsText(file, 'UTF-8');
    else reader.readAsArrayBuffer(file);
  },

  parseExcel(buffer, filename) {
    try {
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      this.processRows(rows, filename);
    } catch (e) {
      Utils.toast(`Error leyendo Excel: ${e.message}`, 'error');
    }
  },

  parseCSV(text, filename) {
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    const rows = lines.map(l => l.split(/[,;|\t]/));
    this.processRows(rows, filename);
  },

  processRows(rows, filename) {
    if (rows.length < 2) { Utils.toast('El archivo está vacío o solo tiene encabezados', 'error'); return; }
    const headers = rows[0].map(h => String(h).trim());
    const data = rows.slice(1)
      .filter(r => r.some(cell => String(cell).trim()))
      .map(r => {
        const obj = {};
        headers.forEach((h, i) => { obj[h] = String(r[i] || '').trim(); });
        return obj;
      });
    this._parsedData = data;
    this._mapping = this.autoDetectMapping(headers);
    this.showPreview(headers, data, filename);
  },

  autoDetectMapping(headers) {
    const mapping = { phone: '', name: '', tags: '' };
    const phoneKeys = ['telefono','teléfono','phone','celular','movil','móvil','tel','numero','número','whatsapp'];
    const nameKeys = ['nombre','name','cliente','contacto','person'];
    const tagKeys = ['etiqueta','etiquetas','tag','tags','grupo','grupos','categoria','categoría'];
    const lc = headers.map(h => h.toLowerCase().replace(/[^a-záéíóúñ]/gi, ''));
    lc.forEach((h, i) => {
      if (!mapping.phone && phoneKeys.some(k => h.includes(k))) mapping.phone = headers[i];
      if (!mapping.name && nameKeys.some(k => h.includes(k))) mapping.name = headers[i];
      if (!mapping.tags && tagKeys.some(k => h.includes(k))) mapping.tags = headers[i];
    });
    return mapping;
  },

  showPreview(headers, data, filename) {
    const preview = document.getElementById('importPreview');
    preview.classList.remove('hidden');

    const makeOptions = (selected) => headers.map(h =>
      `<option value="${Utils.esc(h)}" ${selected === h ? 'selected' : ''}>${Utils.esc(h)}</option>`
    ).join('');

    const previewRows = data.slice(0, 5).map(row => `
      <tr>${headers.map(h => `<td>${Utils.esc(row[h] || '')}</td>`).join('')}</tr>`).join('');

    preview.innerHTML = `
      <div class="card mb-4">
        <div class="card-header">
          <div>
            <div class="card-title"><i class="fas fa-eye" style="color:var(--info);margin-right:6px"></i>Vista Previa: ${Utils.esc(filename)}</div>
            <div class="card-subtitle">${Utils.formatNum(data.length)} filas detectadas</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="Import.reset()"><i class="fas fa-times"></i> Cambiar archivo</button>
        </div>

        <div style="margin-bottom:20px">
          <div style="font-size:13px;font-weight:600;margin-bottom:12px">Mapeo de Columnas</div>
          <div class="form-row">
            <div class="form-group" style="margin:0">
              <label class="form-label">Teléfono <span class="required">*</span></label>
              <select class="form-select" id="mapPhone" onchange="Import._mapping.phone=this.value">
                <option value="">— Selecciona columna —</option>
                ${makeOptions(this._mapping.phone)}
              </select>
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Nombre</label>
              <select class="form-select" id="mapName" onchange="Import._mapping.name=this.value">
                <option value="">— No importar —</option>
                ${makeOptions(this._mapping.name)}
              </select>
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Etiquetas</label>
              <select class="form-select" id="mapTags" onchange="Import._mapping.tags=this.value">
                <option value="">— No importar —</option>
                ${makeOptions(this._mapping.tags)}
              </select>
            </div>
          </div>
        </div>

        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">Primeras 5 filas:</div>
        <div class="table-wrapper">
          <table>
            <thead><tr>${headers.map(h => `<th>${Utils.esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${previewRows}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Opciones de Importación</div>
        </div>
        <div class="form-row" style="margin-bottom:16px">
          <div class="form-group" style="margin:0">
            <label class="form-label">Duplicados</label>
            <select class="form-select" id="importDupes">
              <option value="skip">Omitir duplicados</option>
              <option value="update">Actualizar si existe</option>
            </select>
            <div class="form-hint">¿Qué hacer si el teléfono ya existe?</div>
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">Etiqueta Global (opcional)</label>
            <input type="text" class="form-input" id="importGlobalTag" placeholder="Ej: importacion-junio-2025">
            <div class="form-hint">Se agregará a todos los contactos importados</div>
          </div>
        </div>
        <div style="display:flex;gap:12px;align-items:center">
          <button class="btn btn-primary" onclick="Import.doImport()">
            <i class="fas fa-upload"></i> Importar ${Utils.formatNum(data.length)} contactos
          </button>
          <span id="importProgress" style="font-size:13px;color:var(--text-muted)"></span>
        </div>
      </div>
    `;
  },

  async doImport() {
    const phoneCol = this._mapping.phone || document.getElementById('mapPhone').value;
    const nameCol = this._mapping.name || document.getElementById('mapName').value;
    const tagsCol = this._mapping.tags || document.getElementById('mapTags').value;
    const dupes = document.getElementById('importDupes').value;
    const globalTag = document.getElementById('importGlobalTag').value.trim();

    if (!phoneCol) { Utils.toast('Debes mapear la columna de Teléfono', 'warning'); return; }

    const contacts = [];
    let skipped = 0;
    for (const row of this._parsedData) {
      const phone = Utils.normalizePhone(row[phoneCol] || '');
      if (phone.length < 10) { skipped++; continue; }
      const tags = [tagsCol ? row[tagsCol] : '', globalTag].filter(Boolean).join(',');
      contacts.push({ phone, name: nameCol ? row[nameCol] : '', tags, duplicateAction: dupes });
    }

    if (!contacts.length) { Utils.toast('No se encontraron números válidos', 'error'); return; }

    const progressEl = document.getElementById('importProgress');
    progressEl.textContent = `Importando ${contacts.length} contactos...`;
    Utils.loading.show(`Importando ${contacts.length} contactos...`);

    try {
      const result = await API.bulkImportContacts(contacts);
      Utils.loading.hide();
      const imported = result.imported || 0;
      const updated = result.updated || 0;
      const failed = result.failed || 0;
      progressEl.textContent = '';
      Utils.toast(`Importación completada: ${imported} nuevos, ${updated} actualizados${skipped + failed ? `, ${skipped + failed} omitidos` : ''}`, 'success', 'Importación Exitosa', 8000);
      this.reset();
      setTimeout(() => App.navigate('contacts'), 1500);
    } catch (e) {
      Utils.loading.hide();
      progressEl.textContent = '';
      Utils.toast(`Error: ${e.message}`, 'error');
    }
  },

  reset() {
    this._parsedData = [];
    this._mapping = {};
    document.getElementById('importPreview').classList.add('hidden');
    document.getElementById('importFile').value = '';
  }
};
