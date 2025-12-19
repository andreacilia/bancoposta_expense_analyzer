/**
 * Sync - Sincronizzazione dati con GitHub Gist
 */
const Sync = {
    GIST_FILENAME: 'expense-analyzer-data.json',
    token: null,
    gistId: null,
    isEnabled: false,
    isSyncing: false,
    lastSync: null,

    init() {
        // Carica credenziali salvate
        this.token = localStorage.getItem('github_token');
        this.gistId = localStorage.getItem('gist_id');
        this.isEnabled = !!this.token;

        if (this.isEnabled) {
            this.updateUI();
        }
    },

    // Login con token GitHub
    async login(token, gistId = null) {
        this.token = token;
        this.gistId = gistId;

        if (token) {
            // Verifica token
            try {
                const response = await fetch('https://api.github.com/user', {
                    headers: {
                        'Authorization': `token ${token}`,
                        'Accept': 'application/vnd.github.v3+json'
                    }
                });

                if (!response.ok) {
                    throw new Error('Token non valido');
                }

                const user = await response.json();
                console.log('Logged in as:', user.login);

                // Salva credenziali
                localStorage.setItem('github_token', token);
                this.isEnabled = true;

                // Se non c'è gistId, prova a trovare un gist esistente o creane uno nuovo
                if (!gistId) {
                    gistId = await this.findOrCreateGist();
                }

                this.gistId = gistId;
                localStorage.setItem('gist_id', gistId);

                // Carica dati dal gist
                await this.pull();

                return { success: true, user: user.login, gistId: this.gistId };
            } catch (error) {
                console.error('Login failed:', error);
                this.logout();
                throw error;
            }
        }

        return { success: false };
    },

    logout() {
        this.token = null;
        this.gistId = null;
        this.isEnabled = false;
        localStorage.removeItem('github_token');
        localStorage.removeItem('gist_id');
        this.updateUI();
    },

    // Trova un gist esistente o creane uno nuovo
    async findOrCreateGist() {
        // Cerca gist esistenti
        const response = await fetch('https://api.github.com/gists', {
            headers: {
                'Authorization': `token ${this.token}`,
                'Accept': 'application/vnd.github.v3+json'
            }
        });

        if (response.ok) {
            const gists = await response.json();
            const existingGist = gists.find(g => 
                g.files && g.files[this.GIST_FILENAME]
            );

            if (existingGist) {
                console.log('Found existing gist:', existingGist.id);
                return existingGist.id;
            }
        }

        // Crea nuovo gist
        return await this.createGist();
    },

    // Crea un nuovo gist
    async createGist() {
        const data = Store.exportAllData();
        
        const response = await fetch('https://api.github.com/gists', {
            method: 'POST',
            headers: {
                'Authorization': `token ${this.token}`,
                'Accept': 'application/vnd.github.v3+json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                description: 'Expense Analyzer Data',
                public: false,
                files: {
                    [this.GIST_FILENAME]: {
                        content: JSON.stringify(data, null, 2)
                    }
                }
            })
        });

        if (!response.ok) {
            throw new Error('Failed to create gist');
        }

        const gist = await response.json();
        console.log('Created new gist:', gist.id);
        return gist.id;
    },

    // Scarica dati dal gist (pull)
    async pull() {
        if (!this.isEnabled || !this.gistId) return false;

        this.setSyncStatus('syncing', 'Scaricamento...');

        try {
            const response = await fetch(`https://api.github.com/gists/${this.gistId}`, {
                headers: {
                    'Authorization': `token ${this.token}`,
                    'Accept': 'application/vnd.github.v3+json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch gist');
            }

            const gist = await response.json();
            const file = gist.files[this.GIST_FILENAME];

            if (file && file.content) {
                const data = JSON.parse(file.content);
                
                // Importa dati
                Store.importAllData(data);
                
                this.lastSync = new Date();
                this.setSyncStatus('success', 'Sincronizzato');
                
                return true;
            }
        } catch (error) {
            console.error('Pull failed:', error);
            this.setSyncStatus('error', 'Errore sync');
        }

        return false;
    },

    // Carica dati sul gist (push)
    async push() {
        if (!this.isEnabled || !this.gistId) return false;

        this.setSyncStatus('syncing', 'Salvataggio...');

        try {
            const data = Store.exportAllData();

            const response = await fetch(`https://api.github.com/gists/${this.gistId}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `token ${this.token}`,
                    'Accept': 'application/vnd.github.v3+json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    files: {
                        [this.GIST_FILENAME]: {
                            content: JSON.stringify(data, null, 2)
                        }
                    }
                })
            });

            if (!response.ok) {
                throw new Error('Failed to update gist');
            }

            this.lastSync = new Date();
            this.setSyncStatus('success', 'Sincronizzato');
            
            return true;
        } catch (error) {
            console.error('Push failed:', error);
            this.setSyncStatus('error', 'Errore sync');
        }

        return false;
    },

    // Sincronizza (push automatico dopo modifiche)
    async sync() {
        if (!this.isEnabled || this.isSyncing) return;
        
        this.isSyncing = true;
        await this.push();
        this.isSyncing = false;
    },

    // Debounced sync (chiamato dopo ogni modifica)
    scheduleSync: Utils.debounce(function() {
        Sync.sync();
    }, 2000),

    // Aggiorna UI stato sync
    setSyncStatus(status, text) {
        const statusEl = document.getElementById('syncStatus');
        const textEl = document.getElementById('syncStatusText');
        
        if (!statusEl || !textEl) return;

        statusEl.style.display = 'flex';
        statusEl.className = 'sync-status ' + status;
        textEl.textContent = text;

        if (status === 'syncing') {
            statusEl.querySelector('i').className = 'fas fa-sync';
        } else if (status === 'success') {
            statusEl.querySelector('i').className = 'fas fa-cloud-check';
        } else if (status === 'error') {
            statusEl.querySelector('i').className = 'fas fa-cloud-exclamation';
        }
    },

    updateUI() {
        const syncBtn = document.getElementById('syncNowBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const syncStatus = document.getElementById('syncStatus');

        if (this.isEnabled) {
            if (syncBtn) syncBtn.style.display = 'block';
            if (logoutBtn) logoutBtn.style.display = 'block';
            if (syncStatus) syncStatus.style.display = 'flex';
        } else {
            if (syncBtn) syncBtn.style.display = 'none';
            if (logoutBtn) logoutBtn.style.display = 'none';
            if (syncStatus) syncStatus.style.display = 'none';
        }
    }
};
