/**
 * Store - Gestione dati con localStorage
 */
const Store = {
    KEYS: {
        TRANSACTIONS: 'expense_analyzer_transactions',
        CATEGORIES: 'expense_analyzer_categories',
        RULES: 'expense_analyzer_rules',
        SETTINGS: 'expense_analyzer_settings'
    },

    // Genera ID univoco
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Genera hash per rilevamento duplicati
    generateTransactionHash(transaction) {
        const str = `${transaction.date}|${transaction.amount}|${transaction.description}`;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    },

    // TRANSACTIONS
    getTransactions() {
        const data = localStorage.getItem(this.KEYS.TRANSACTIONS);
        return data ? JSON.parse(data) : [];
    },

    saveTransactions(transactions) {
        localStorage.setItem(this.KEYS.TRANSACTIONS, JSON.stringify(transactions));
        this.triggerSync();
    },

    addTransaction(transaction) {
        const transactions = this.getTransactions();
        transaction.id = this.generateId();
        transaction.hash = this.generateTransactionHash(transaction);
        transaction.createdAt = new Date().toISOString();
        transactions.push(transaction);
        this.saveTransactions(transactions);
        return transaction;
    },

    updateTransaction(id, updates) {
        const transactions = this.getTransactions();
        const index = transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            transactions[index] = { ...transactions[index], ...updates };
            transactions[index].updatedAt = new Date().toISOString();
            transactions[index].hash = this.generateTransactionHash(transactions[index]);
            this.saveTransactions(transactions);
            return transactions[index];
        }
        return null;
    },

    deleteTransaction(id) {
        const transactions = this.getTransactions();
        const filtered = transactions.filter(t => t.id !== id);
        this.saveTransactions(filtered);
    },

    // Importa transazioni evitando duplicati
    importTransactions(newTransactions) {
        const existing = this.getTransactions();
        const existingHashes = new Set(existing.map(t => t.hash));
        
        let imported = 0;
        let skipped = 0;
        
        for (const transaction of newTransactions) {
            const hash = this.generateTransactionHash(transaction);
            if (!existingHashes.has(hash)) {
                transaction.id = this.generateId();
                transaction.hash = hash;
                transaction.createdAt = new Date().toISOString();
                existing.push(transaction);
                existingHashes.add(hash);
                imported++;
            } else {
                skipped++;
            }
        }
        
        this.saveTransactions(existing);
        return { imported, skipped };
    },

    // CATEGORIES
    getCategories() {
        const data = localStorage.getItem(this.KEYS.CATEGORIES);
        if (data) {
            return JSON.parse(data);
        }
        // Inizializza categorie di default
        const defaults = this.getDefaultCategories();
        this.saveCategories(defaults);
        return defaults;
    },

    getDefaultCategories() {
        return [
            { id: 'cat_1', name: 'Alimentari', type: 'expense', color: '#27ae60', icon: 'fa-shopping-cart' },
            { id: 'cat_2', name: 'Trasporti', type: 'expense', color: '#3498db', icon: 'fa-car' },
            { id: 'cat_3', name: 'Casa', type: 'expense', color: '#9b59b6', icon: 'fa-home' },
            { id: 'cat_4', name: 'Utenze', type: 'expense', color: '#e67e22', icon: 'fa-bolt' },
            { id: 'cat_5', name: 'Salute', type: 'expense', color: '#e74c3c', icon: 'fa-medkit' },
            { id: 'cat_6', name: 'Svago', type: 'expense', color: '#1abc9c', icon: 'fa-gamepad' },
            { id: 'cat_7', name: 'Abbigliamento', type: 'expense', color: '#f39c12', icon: 'fa-tshirt' },
            { id: 'cat_8', name: 'Ristoranti', type: 'expense', color: '#d35400', icon: 'fa-utensils' },
            { id: 'cat_9', name: 'Stipendio', type: 'income', color: '#2ecc71', icon: 'fa-money-bill-wave' },
            { id: 'cat_10', name: 'Bonus', type: 'income', color: '#27ae60', icon: 'fa-gift' },
            { id: 'cat_11', name: 'Altro Entrate', type: 'income', color: '#16a085', icon: 'fa-plus-circle' },
            { id: 'cat_12', name: 'Altro Uscite', type: 'expense', color: '#7f8c8d', icon: 'fa-ellipsis-h' }
        ];
    },

    saveCategories(categories) {
        localStorage.setItem(this.KEYS.CATEGORIES, JSON.stringify(categories));
        this.triggerSync();
    },

    addCategory(category) {
        const categories = this.getCategories();
        category.id = this.generateId();
        category.createdAt = new Date().toISOString();
        categories.push(category);
        this.saveCategories(categories);
        return category;
    },

    updateCategory(id, updates) {
        const categories = this.getCategories();
        const index = categories.findIndex(c => c.id === id);
        if (index !== -1) {
            categories[index] = { ...categories[index], ...updates };
            this.saveCategories(categories);
            return categories[index];
        }
        return null;
    },

    deleteCategory(id) {
        const categories = this.getCategories();
        const filtered = categories.filter(c => c.id !== id);
        this.saveCategories(filtered);
        
        // Rimuovi categoria dalle transazioni
        const transactions = this.getTransactions();
        transactions.forEach(t => {
            if (t.categoryId === id) {
                t.categoryId = null;
            }
        });
        this.saveTransactions(transactions);
        
        // Rimuovi regole associate
        const rules = this.getRules();
        const filteredRules = rules.filter(r => r.categoryId !== id);
        this.saveRules(filteredRules);
    },

    getCategoryById(id) {
        const categories = this.getCategories();
        return categories.find(c => c.id === id);
    },

    // RULES
    getRules() {
        const data = localStorage.getItem(this.KEYS.RULES);
        return data ? JSON.parse(data) : [];
    },

    saveRules(rules) {
        localStorage.setItem(this.KEYS.RULES, JSON.stringify(rules));
        this.triggerSync();
    },

    addRule(rule) {
        const rules = this.getRules();
        rule.id = this.generateId();
        rule.createdAt = new Date().toISOString();
        rules.push(rule);
        this.saveRules(rules);
        return rule;
    },

    updateRule(id, updates) {
        const rules = this.getRules();
        const index = rules.findIndex(r => r.id === id);
        if (index !== -1) {
            rules[index] = { ...rules[index], ...updates };
            this.saveRules(rules);
            return rules[index];
        }
        return null;
    },

    deleteRule(id) {
        const rules = this.getRules();
        const filtered = rules.filter(r => r.id !== id);
        this.saveRules(filtered);
    },

    // Applica regole a transazioni non categorizzate
    applyRules() {
        const transactions = this.getTransactions();
        const rules = this.getRules().filter(r => r.enabled !== false);
        
        // Ordina per priorità (più alta prima)
        rules.sort((a, b) => (b.priority || 0) - (a.priority || 0));
        
        let applied = 0;
        
        transactions.forEach(transaction => {
            if (!transaction.categoryId) {
                const description = transaction.description.toUpperCase();
                for (const rule of rules) {
                    if (description.includes(rule.pattern.toUpperCase())) {
                        transaction.categoryId = rule.categoryId;
                        applied++;
                        break;
                    }
                }
            }
        });
        
        this.saveTransactions(transactions);
        return applied;
    },

    // EXPORT/IMPORT ALL DATA
    exportAllData() {
        return {
            transactions: this.getTransactions(),
            categories: this.getCategories(),
            rules: this.getRules(),
            exportedAt: new Date().toISOString()
        };
    },

    importAllData(data) {
        if (data.transactions) {
            this.saveTransactions(data.transactions);
        }
        if (data.categories) {
            this.saveCategories(data.categories);
        }
        if (data.rules) {
            this.saveRules(data.rules);
        }
    },

    clearAllData() {
        localStorage.removeItem(this.KEYS.TRANSACTIONS);
        localStorage.removeItem(this.KEYS.CATEGORIES);
        localStorage.removeItem(this.KEYS.RULES);
        localStorage.removeItem(this.KEYS.SETTINGS);
    },

    // Cancella transazioni per range di date
    deleteTransactionsByDateRange(startDate, endDate) {
        const transactions = this.getTransactions();
        const filtered = transactions.filter(t => {
            if (startDate && t.date < startDate) return true;
            if (endDate && t.date > endDate) return true;
            return false;
        });
        const deleted = transactions.length - filtered.length;
        this.saveTransactions(filtered);
        return deleted;
    },

    // Cancella transazioni filtrate (passa array di ID)
    deleteTransactionsByIds(ids) {
        const transactions = this.getTransactions();
        const idsSet = new Set(ids);
        const filtered = transactions.filter(t => !idsSet.has(t.id));
        const deleted = transactions.length - filtered.length;
        this.saveTransactions(filtered);
        return deleted;
    },

    // Cancella tutte le transazioni
    deleteAllTransactions() {
        const count = this.getTransactions().length;
        this.saveTransactions([]);
        return count;
    },

    // Trigger sync se disponibile
    triggerSync() {
        if (typeof Sync !== 'undefined' && Sync.isEnabled) {
            Sync.scheduleSync();
        }
    }
};
