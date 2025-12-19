/**
 * App - Main application controller
 */
const App = {
    dashboardMonthlyChart: null,
    dashboardCategoryChart: null,

    init() {
        // Controlla se c'è già un login salvato
        this.checkSavedLogin();
    },

    checkSavedLogin() {
        const savedToken = localStorage.getItem('github_token');
        const savedGistId = localStorage.getItem('gist_id');
        
        if (savedToken) {
            // Auto-login con token salvato
            this.doLogin(savedToken, savedGistId);
        } else {
            // Mostra schermata login
            this.showLoginScreen();
        }
    },

    showLoginScreen() {
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('appContainer').style.display = 'none';
        
        // Bind eventi login
        document.getElementById('loginBtn').addEventListener('click', () => this.handleLogin());
        document.getElementById('skipLoginBtn').addEventListener('click', () => this.skipLogin());
    },

    async handleLogin() {
        const token = document.getElementById('githubToken').value.trim();
        const gistId = document.getElementById('gistId').value.trim();
        
        if (token) {
            await this.doLogin(token, gistId || null);
        } else {
            this.skipLogin();
        }
    },

    async doLogin(token, gistId) {
        try {
            const result = await Sync.login(token, gistId);
            if (result.success) {
                Utils.showToast(`Connesso come ${result.user}`, 'success');
            }
        } catch (error) {
            Utils.showToast('Errore di autenticazione: ' + error.message, 'error');
        }
        
        this.startApp();
    },

    skipLogin() {
        Sync.isEnabled = false;
        this.startApp();
    },

    startApp() {
        // Nascondi login, mostra app
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('appContainer').style.display = 'flex';
        
        // Inizializza moduli
        Categories.init();
        Transactions.init();
        Rules.init();
        Import.init();
        Reports.init();
        Sync.init();

        // Bind navigazione
        this.bindNavigation();
        
        // Bind export e sync
        document.getElementById('exportDataBtn').addEventListener('click', () => this.exportData());
        document.getElementById('syncNowBtn').addEventListener('click', () => this.syncNow());
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());

        // Aggiorna UI sync
        Sync.updateUI();

        // Render iniziale
        this.updateDashboard();
        Transactions.render();
        Categories.render();
        Rules.render();
        Reports.populateYearDropdown();
        Reports.setDefaultCategoryReportDates();
    },

    bindNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                const page = item.dataset.page;
                this.navigateTo(page);
            });
        });
    },

    navigateTo(page) {
        // Aggiorna nav
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // Aggiorna pagine
        document.querySelectorAll('.page').forEach(p => {
            p.classList.remove('active');
        });
        document.getElementById(`${page}-page`).classList.add('active');

        // Azioni specifiche per pagina
        switch (page) {
            case 'dashboard':
                this.updateDashboard();
                break;
            case 'transactions':
                Transactions.render();
                break;
            case 'categories':
                Categories.render();
                break;
            case 'rules':
                Rules.render();
                break;
            case 'monthly-report':
                Reports.populateYearDropdown();
                Reports.renderMonthlyReport();
                break;
            case 'category-report':
                Reports.renderCategoryReport();
                break;
            case 'import':
                Import.reset();
                break;
        }
    },

    updateDashboard() {
        const transactions = Store.getTransactions();
        const categories = Store.getCategories();

        // Calcola totali
        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(t => {
            if (t.type === 'income') {
                totalIncome += t.amount;
            } else {
                totalExpense += t.amount;
            }
        });

        const balance = totalIncome - totalExpense;

        // Aggiorna statistiche
        document.getElementById('totalIncome').textContent = Utils.formatCurrency(totalIncome);
        document.getElementById('totalExpense').textContent = Utils.formatCurrency(totalExpense);
        document.getElementById('totalBalance').textContent = Utils.formatCurrency(balance);
        document.getElementById('totalBalance').className = 
            'stat-value ' + (balance >= 0 ? 'amount-positive' : 'amount-negative');
        document.getElementById('totalTransactions').textContent = transactions.length;

        // Render grafici dashboard
        this.renderDashboardCharts(transactions, categories);
    },

    renderDashboardCharts(transactions, categories) {
        // Grafico mensile (ultimi 6 mesi)
        this.renderDashboardMonthlyChart(transactions);
        
        // Grafico categorie (solo spese)
        this.renderDashboardCategoryChart(transactions, categories);
    },

    renderDashboardMonthlyChart(transactions) {
        const canvas = document.getElementById('dashboardMonthlyChart');
        if (!canvas) return;

        // Calcola ultimi 6 mesi
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        }

        const monthlyData = {};
        months.forEach(m => {
            monthlyData[m] = { income: 0, expense: 0 };
        });

        transactions.forEach(t => {
            const month = t.date.substring(0, 7);
            if (monthlyData[month]) {
                if (t.type === 'income') {
                    monthlyData[month].income += t.amount;
                } else {
                    monthlyData[month].expense += t.amount;
                }
            }
        });

        const labels = months.map(m => Utils.formatMonthShort(m));
        const incomeData = months.map(m => monthlyData[m].income);
        const expenseData = months.map(m => monthlyData[m].expense);

        if (this.dashboardMonthlyChart) {
            this.dashboardMonthlyChart.destroy();
        }

        this.dashboardMonthlyChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Entrate',
                        data: incomeData,
                        backgroundColor: 'rgba(39, 174, 96, 0.7)',
                        borderColor: 'rgba(39, 174, 96, 1)',
                        borderWidth: 2
                    },
                    {
                        label: 'Uscite',
                        data: expenseData,
                        backgroundColor: 'rgba(231, 76, 60, 0.7)',
                        borderColor: 'rgba(231, 76, 60, 1)',
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (context) => `${context.dataset.label}: ${Utils.formatCurrency(context.parsed.y)}`
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => Utils.formatCurrency(value)
                        }
                    }
                }
            }
        });
    },

    renderDashboardCategoryChart(transactions, categories) {
        const canvas = document.getElementById('dashboardCategoryChart');
        if (!canvas) return;

        // Solo spese con categoria
        const expenses = transactions.filter(t => t.type === 'expense' && t.categoryId);
        
        // Raggruppa per categoria
        const categoryTotals = {};
        expenses.forEach(t => {
            if (!categoryTotals[t.categoryId]) {
                categoryTotals[t.categoryId] = 0;
            }
            categoryTotals[t.categoryId] += t.amount;
        });

        // Prepara dati
        const data = Object.entries(categoryTotals)
            .map(([catId, total]) => {
                const cat = categories.find(c => c.id === catId);
                return {
                    name: cat ? cat.name : 'Altro',
                    color: cat ? cat.color : '#95a5a6',
                    total
                };
            })
            .sort((a, b) => b.total - a.total)
            .slice(0, 8); // Top 8

        if (data.length === 0) {
            if (this.dashboardCategoryChart) {
                this.dashboardCategoryChart.destroy();
                this.dashboardCategoryChart = null;
            }
            return;
        }

        const labels = data.map(d => d.name);
        const values = data.map(d => d.total);
        const colors = data.map(d => d.color);

        if (this.dashboardCategoryChart) {
            this.dashboardCategoryChart.destroy();
        }

        this.dashboardCategoryChart = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors.map(c => c + 'CC'),
                    borderColor: colors,
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const total = values.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.label}: ${Utils.formatCurrency(context.parsed)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    },

    exportData() {
        const data = Store.exportAllData();
        const json = JSON.stringify(data, null, 2);
        const filename = `expense-analyzer-backup-${new Date().toISOString().substring(0, 10)}.json`;
        Utils.downloadFile(json, filename);
        Utils.showToast('Dati esportati con successo', 'success');
    },

    async syncNow() {
        if (Sync.isEnabled) {
            await Sync.push();
            Utils.showToast('Sincronizzazione completata', 'success');
        }
    },

    logout() {
        Sync.logout();
        // Ricarica pagina per tornare al login
        window.location.reload();
    }
};

// Avvia applicazione quando DOM è pronto
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
