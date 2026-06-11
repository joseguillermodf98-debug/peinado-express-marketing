/* ===== API CLIENT (Google Apps Script) ===== */
const API = {
  get gasUrl() { return Utils.store.get('gasUrl', ''); },
  get apiKey() { return Utils.store.get('apiKey', ''); },

  /* Main HTTP call to GAS Web App */
  async call(action, data = {}, method = 'POST') {
    const url = this.gasUrl;
    if (!url) throw new Error('GAS URL no configurada. Ve a Configuración.');

    let response;
    try {
      if (method === 'GET') {
        const params = new URLSearchParams({ action, apiKey: this.apiKey, ...data });
        response = await fetch(`${url}?${params}`, { redirect: 'follow' });
      } else {
        response = await fetch(url, {
          method: 'POST',
          // text/plain avoids CORS preflight
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action, apiKey: this.apiKey, data }),
          redirect: 'follow'
        });
      }
    } catch (err) {
      throw new Error(`Error de red: ${err.message}. Verifica la URL del GAS y los permisos CORS.`);
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    let result;
    try { result = await response.json(); }
    catch { throw new Error('Respuesta inválida del servidor (no es JSON)'); }

    if (result.error) throw new Error(result.error);
    return result;
  },

  /* ===== SETTINGS ===== */
  async getSettings() { return this.call('getSettings', {}, 'GET'); },
  async saveSettings(data) { return this.call('saveSettings', data); },

  /* ===== CONTACTS ===== */
  async getContacts(params = {}) { return this.call('getContacts', params, 'GET'); },
  async addContact(contact) { return this.call('addContact', contact); },
  async updateContact(id, contact) { return this.call('updateContact', { id, ...contact }); },
  async deleteContact(id) { return this.call('deleteContact', { id }); },
  async bulkImportContacts(contacts) { return this.call('bulkImportContacts', { contacts }); },
  async reactivateContact(id) { return this.call('reactivateContact', { id }); },

  /* ===== CAMPAIGNS ===== */
  async getCampaigns(params = {}) { return this.call('getCampaigns', params, 'GET'); },
  async getCampaign(id) { return this.call('getCampaign', { id }, 'GET'); },
  async createCampaign(campaign) { return this.call('createCampaign', campaign); },
  async updateCampaign(id, campaign) { return this.call('updateCampaign', { id, ...campaign }); },
  async deleteCampaign(id) { return this.call('deleteCampaign', { id }); },
  async sendCampaign(id) { return this.call('sendCampaign', { id }); },
  async pauseCampaign(id) { return this.call('pauseCampaign', { id }); },
  async resumeCampaign(id) { return this.call('resumeCampaign', { id }); },
  async stopCampaign(id) { return this.call('stopCampaign', { id }); },
  async getCampaignMessages(campaignId, params = {}) {
    return this.call('getCampaignMessages', { campaignId, ...params }, 'GET');
  },

  /* ===== SUPPRESSION ===== */
  async getSuppressionList(params = {}) { return this.call('getSuppressionList', params, 'GET'); },
  async removeFromSuppression(phone) { return this.call('removeFromSuppression', { phone }); },
  async addToSuppression(data) { return this.call('addToSuppression', data); },

  /* ===== REPORTS ===== */
  async getReports(params = {}) { return this.call('getReports', params, 'GET'); },

  /* ===== MEDIA ===== */
  async uploadMedia(fileBase64, filename, mimeType) {
    return this.call('uploadMedia', { fileBase64, filename, mimeType });
  },

  /* ===== TEST CONNECTION ===== */
  async testConnection() { return this.call('ping', {}, 'GET'); },
  async testEvolution() { return this.call('testEvolution', {}, 'GET'); },

  /* ===== FILE → BASE64 ===== */
  async fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
};
