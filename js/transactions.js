/**
 * Transactions - Gestione transazioni
 */
const Transactions = {
    currentFilters: {},
    currentPage: 1,
    pageSize: 25,
    sortColumn: 'date',
    sortDirection: 'desc',
    filteredTransactions: [],

    init() {
        this.bindEvents();
        this.populateCategoryDropdowns();
    },

    bindEvents() {
        // Pulsante nuova transazione
        document.getElementById('addTransactionBtn').addEventListener('click', () => {
            this.openModal();
        });

        // Form transazione
        document.getElementById('transactionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTransaction();
        });

        // Chiusura modal
        const modal = document.getElementById('transactionModal');
        modal.querySelector('.modal-close').addEventListener('click', () => this.closeModal());
        modal.querySelector('.modal-cancel').addEventListener('click', () => this.closeModal());

        // Filtri
        document.getElementById('applyFiltersBtn').addEventListener('click', () => {
            this.applyFilters();
        });

        document.getElementById('clearFiltersBtn').addEventListener('click', () => {
            this.clearFilters();
        });

        // Ricerca con debounce
        document.getElementById('filterSearch').addEventListener('input', 
            Utils.debounce(() => this.applyFilters(), 300)
        );

        // Cancellazione bulk
        document.getElementById('deleteFilteredBtn').addEventListener('click', () => {
            this.deleteFiltered();
        });

        document.getElementById('deleteAllBtn').addEventListener('click', () => {
            this.deleteAll();
        });

        // Ordinamento colonne
        document.querySelectorAll('#transactionsTable th[data-sort]').forEach(th => {
            th.addEventListener('click', () => {
                const column = th.dataset.sort;
                this.toggleSort(column);
            });
        });

        // Paginazione
        document.getElementById('prevPageBtn').addEventListener('click', () => this.prevPage());
        document.getElementById('nextPageBtn').addEventListener('click', () => this.nextPage());
        document.getElementById('pageSizeSelect').addEventListener('change', (e) => {
            this.pageSize = parseInt(e.target.value);
            this.currentPage = 1;
            this.render();
        });
    },

    populateCategoryDropdowns() {
        const categories = Store.getCategories();
        // Ordina alfabeticamente
        categories.sort((a, b) => a.name.localeCompare(b.name, 'it'));
        
        // Dropdown nel form transazione
        const transactionCategory = document.getElementById('transactionCategory');
        transactionCategory.innerHTML = '<option value="">Nessuna</option>';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = `${cat.name} (${cat.type === 'income' ? 'Entrata' : 'Uscita'})`;
            transactionCategory.appendChild(option);
        });

        // Dropdown filtro
        const filterCategory = document.getElementById('filterCategory');
        filterCategory.innerHTML = '<option value="">Tutte</option>';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = cat.name;
            filterCategory.appendChild(option);
        });
    },

    render() {
        let transactions = Store.getTransactions();
        
        // Applica filtri
        transactions = this.filterTransactions(transactions);
        
        // Ordina
        transactions = this.sortTransactions(transactions);
        
        // Salva per riferimento (es. delete filtered)
        this.filteredTransactions = transactions;
        
        // Paginazione
        const totalItems = transactions.length;
        const totalPages = Math.ceil(totalItems / this.pageSize);
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const paginatedTransactions = transactions.slice(startIndex, endIndex);

        const tbody = document.querySelector('#transactionsTable tbody');
        const categories = Store.getCategories();
        
        // Aggiorna indicatori ordinamento
        this.updateSortIndicators();
        
        // Aggiorna paginazione
        this.updatePaginationUI(totalItems, totalPages);
        
        if (transactions.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px; color: var(--gray-500);">
                        <i class="fas fa-inbox" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                        Nessuna transazione trovata
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = paginatedTransactions.map(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : '-';
            const categoryColor = category ? category.color : '#ccc';
            
            return `
                <tr data-id="${t.id}" data-description="${t.description.replace(/"/g, '&quot;')}" data-category="${t.categoryId || ''}">
                    <td>${Utils.formatDate(t.date)}</td>
                    <td>${t.description}</td>
                    <td>
                        ${category ? `
                            <span class="badge" style="background-color: ${categoryColor}20; color: ${categoryColor};">
                                ${categoryName}
                            </span>
                        ` : '<span class="badge badge-warning">Non categorizzata</span>'}
                    </td>
                    <td class="${t.type === 'income' ? 'amount-income' : 'amount-expense'}">
                        ${t.type === 'income' ? '+' : '-'}${Utils.formatCurrency(Math.abs(t.amount))}
                    </td>
                    <td class="actions-cell">
                        <button class="btn btn-icon btn-outline edit-transaction" title="Modifica">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${category ? `
                        <button class="btn btn-icon btn-outline create-rule-btn" title="Crea regola per questa descrizione" style="color: var(--primary-color);">
                            <i class="fas fa-magic"></i>
                        </button>
                        ` : ''}
                        <button class="btn btn-icon btn-outline delete-transaction" title="Elimina">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Bind eventi edit/delete
        tbody.querySelectorAll('.edit-transaction').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.closest('tr').dataset.id;
                this.openModal(id);
            });
        });

        // Bind evento crea regola
        tbody.querySelectorAll('.create-rule-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const row = e.target.closest('tr');
                const description = row.dataset.description;
                const categoryId = row.dataset.category;
                this.openCreateRuleModal(description, categoryId);
            });
        });

        tbody.querySelectorAll('.delete-transaction').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.closest('tr').dataset.id;
                const confirmed = await Utils.showConfirm('Sei sicuro di voler eliminare questa transazione?');
                if (confirmed) {
                    Store.deleteTransaction(id);
                    this.render();
                    App.updateDashboard();
                    Utils.showToast('Transazione eliminata', 'success');
                }
            });
        });
    },

    filterTransactions(transactions) {
        const startDate = document.getElementById('filterStartDate').value;
        const endDate = document.getElementById('filterEndDate').value;
        const categoryId = document.getElementById('filterCategory').value;
        const type = document.getElementById('filterType').value;
        const search = document.getElementById('filterSearch').value.toLowerCase();

        return transactions.filter(t => {
            if (startDate && t.date < startDate) return false;
            if (endDate && t.date > endDate) return false;
            if (categoryId && t.categoryId !== categoryId) return false;
            if (type && t.type !== type) return false;
            if (search && !t.description.toLowerCase().includes(search)) return false;
            return true;
        });
    },

    applyFilters() {
        this.currentPage = 1;
        this.render();
    },

    clearFilters() {
        document.getElementById('filterStartDate').value = '';
        document.getElementById('filterEndDate').value = '';
        document.getElementById('filterCategory').value = '';
        document.getElementById('filterType').value = '';
        document.getElementById('filterSearch').value = '';
        this.currentPage = 1;
        this.render();
    },

    // Ordinamento
    sortTransactions(transactions) {
        const col = this.sortColumn;
        const dir = this.sortDirection === 'asc' ? 1 : -1;
        
        return [...transactions].sort((a, b) => {
            let valA, valB;
            
            switch (col) {
                case 'date':
                    valA = a.date;
                    valB = b.date;
                    break;
                case 'description':
                    valA = a.description.toLowerCase();
                    valB = b.description.toLowerCase();
                    break;
                case 'category':
                    const catA = Store.getCategoryById(a.categoryId);
                    const catB = Store.getCategoryById(b.categoryId);
                    valA = catA ? catA.name.toLowerCase() : 'zzz';
                    valB = catB ? catB.name.toLowerCase() : 'zzz';
                    break;
                case 'amount':
                    valA = a.type === 'income' ? a.amount : -a.amount;
                    valB = b.type === 'income' ? b.amount : -b.amount;
                    break;
                default:
                    valA = a.date;
                    valB = b.date;
            }
            
            if (valA < valB) return -1 * dir;
            if (valA > valB) return 1 * dir;
            return 0;
        });
    },

    toggleSort(column) {
        if (this.sortColumn === column) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortColumn = column;
            this.sortDirection = column === 'date' ? 'desc' : 'asc';
        }
        this.currentPage = 1;
        this.render();
    },

    updateSortIndicators() {
        document.querySelectorAll('#transactionsTable th[data-sort]').forEach(th => {
            th.classList.remove('sort-asc', 'sort-desc');
            if (th.dataset.sort === this.sortColumn) {
                th.classList.add(this.sortDirection === 'asc' ? 'sort-asc' : 'sort-desc');
            }
        });
    },

    // Paginazione
    updatePaginationUI(totalItems, totalPages) {
        const paginationInfo = document.getElementById('paginationInfo');
        const prevBtn = document.getElementById('prevPageBtn');
        const nextBtn = document.getElementById('nextPageBtn');
        
        const start = totalItems === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
        const end = Math.min(this.currentPage * this.pageSize, totalItems);
        
        paginationInfo.textContent = `${start}-${end} di ${totalItems}`;
        
        prevBtn.disabled = this.currentPage <= 1;
        nextBtn.disabled = this.currentPage >= totalPages;
    },

    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.render();
        }
    },

    nextPage() {
        const totalItems = this.filteredTransactions.length;
        const totalPages = Math.ceil(totalItems / this.pageSize);
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.render();
        }
    },

    openModal(id = null) {
        const modal = document.getElementById('transactionModal');
        const title = document.getElementById('transactionModalTitle');
        const form = document.getElementById('transactionForm');
        
        form.reset();
        document.getElementById('transactionId').value = '';
        document.getElementById('transactionDate').value = new Date().toISOString().substring(0, 10);
        
        if (id) {
            const transactions = Store.getTransactions();
            const transaction = transactions.find(t => t.id === id);
            if (transaction) {
                title.textContent = 'Modifica Transazione';
                document.getElementById('transactionId').value = transaction.id;
                document.getElementById('transactionDate').value = transaction.date;
                document.getElementById('transactionDescription').value = transaction.description;
                document.getElementById('transactionAmount').value = Math.abs(transaction.amount);
                document.getElementById('transactionType').value = transaction.type;
                document.getElementById('transactionCategory').value = transaction.categoryId || '';
            }
        } else {
            title.textContent = 'Nuova Transazione';
        }
        
        modal.classList.add('active');
    },

    closeModal() {
        document.getElementById('transactionModal').classList.remove('active');
    },

    saveTransaction() {
        const id = document.getElementById('transactionId').value;
        const description = document.getElementById('transactionDescription').value.trim();
        const categoryId = document.getElementById('transactionCategory').value || null;
        
        const transaction = {
            date: document.getElementById('transactionDate').value,
            description: description,
            amount: Math.abs(parseFloat(document.getElementById('transactionAmount').value)),
            type: document.getElementById('transactionType').value,
            categoryId: categoryId
        };

        if (id) {
            Store.updateTransaction(id, transaction);
            Utils.showToast('Transazione aggiornata', 'success');
        } else {
            Store.addTransaction(transaction);
            Utils.showToast('Transazione creata', 'success');
        }

        this.closeModal();
        this.render();
        App.updateDashboard();
    },

    // Estrae un pattern significativo dalla descrizione
    extractPattern(description) {
        // Rimuovi date, numeri di riferimento, ecc.
        let pattern = description
            .replace(/\d{2}[\/\-]\d{2}[\/\-]\d{2,4}/g, '') // Date
            .replace(/\d{10,}/g, '') // Numeri lunghi (riferimenti)
            .replace(/\s+/g, ' ') // Spazi multipli
            .trim();
        
        // Prendi le prime parole significative (max 30 caratteri)
        const words = pattern.split(' ').filter(w => w.length > 2);
        pattern = '';
        for (const word of words) {
            if ((pattern + ' ' + word).length <= 30) {
                pattern = pattern ? pattern + ' ' + word : word;
            } else {
                break;
            }
        }
        
        return pattern.toUpperCase();
    },

    // Cancella transazioni filtrate
    async deleteFiltered() {
        let transactions = Store.getTransactions();
        const filtered = this.filterTransactions(transactions);
        
        if (filtered.length === 0) {
            Utils.showToast('Nessuna transazione da eliminare', 'warning');
            return;
        }

        const confirmed = await Utils.showConfirm(
            `Sei sicuro di voler eliminare ${filtered.length} transazioni filtrate?`
        );
        
        if (confirmed) {
            const ids = filtered.map(t => t.id);
            const deleted = Store.deleteTransactionsByIds(ids);
            this.render();
            App.updateDashboard();
            Utils.showToast(`${deleted} transazioni eliminate`, 'success');
        }
    },

    // Cancella tutte le transazioni
    async deleteAll() {
        const count = Store.getTransactions().length;
        
        if (count === 0) {
            Utils.showToast('Nessuna transazione da eliminare', 'warning');
            return;
        }

        const confirmed = await Utils.showConfirm(
            `Sei sicuro di voler eliminare TUTTE le ${count} transazioni? Questa azione non può essere annullata.`
        );
        
        if (confirmed) {
            const deleted = Store.deleteAllTransactions();
            this.render();
            App.updateDashboard();
            Utils.showToast(`${deleted} transazioni eliminate`, 'success');
        }
    },

    // Ottieni IDs delle transazioni attualmente filtrate
    getFilteredIds() {
        let transactions = Store.getTransactions();
        const filtered = this.filterTransactions(transactions);
        return filtered.map(t => t.id);
    },

    // Apre modal per creare regola dalla transazione
    openCreateRuleModal(description, categoryId) {
        const modal = document.getElementById('createRuleFromTransactionModal');
        const category = Store.getCategoryById(categoryId);
        
        if (!category) {
            Utils.showToast('Categoria non trovata', 'error');
            return;
        }

        // Suggerisci pattern dalla descrizione
        const suggestedPattern = this.extractPattern(description);
        
        document.getElementById('rulePatternInput').value = suggestedPattern;
        document.getElementById('ruleOriginalDescription').textContent = description;
        document.getElementById('ruleCategoryName').textContent = category.name;
        document.getElementById('ruleCategoryId').value = categoryId;
        
        modal.classList.add('active');
    },

    closeCreateRuleModal() {
        document.getElementById('createRuleFromTransactionModal').classList.remove('active');
    },

    saveRuleFromTransaction() {
        const pattern = document.getElementById('rulePatternInput').value.trim();
        const categoryId = document.getElementById('ruleCategoryId').value;
        
        if (!pattern) {
            Utils.showToast('Inserisci un pattern valido', 'error');
            return;
        }

        // Verifica se esiste già una regola con questo pattern
        const existingRules = Store.getRules();
        const exists = existingRules.some(r => r.pattern.toUpperCase() === pattern.toUpperCase());
        
        if (exists) {
            Utils.showToast('Esiste già una regola con questo pattern', 'warning');
            return;
        }

        // Crea la regola
        Store.addRule({
            pattern: pattern.toUpperCase(),
            categoryId: categoryId,
            priority: 0,
            enabled: true
        });

        // Applica la regola alle transazioni esistenti
        const applied = Store.applyRules();
        
        this.closeCreateRuleModal();
        this.render();
        Rules.render();
        
        Utils.showToast(`Regola creata! ${applied} transazioni categorizzate.`, 'success');
    }
};
