/**
 * Rules - Gestione regole di categorizzazione automatica
 */
const Rules = {
    init() {
        this.bindEvents();
        this.populateCategoryDropdown();
    },

    bindEvents() {
        // Pulsante nuova regola
        document.getElementById('addRuleBtn').addEventListener('click', () => {
            this.openModal();
        });

        // Form regola
        document.getElementById('ruleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveRule();
        });

        // Chiusura modal
        const modal = document.getElementById('ruleModal');
        modal.querySelector('.modal-close').addEventListener('click', () => this.closeModal());
        modal.querySelector('.modal-cancel').addEventListener('click', () => this.closeModal());

        // Pulsante applica regole
        document.getElementById('applyRulesBtn').addEventListener('click', () => {
            this.applyRulesToTransactions();
        });
    },

    populateCategoryDropdown() {
        const categories = Store.getCategories();
        const select = document.getElementById('ruleCategory');
        
        select.innerHTML = '<option value="">Seleziona categoria</option>';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = `${cat.name} (${cat.type === 'income' ? 'Entrata' : 'Uscita'})`;
            select.appendChild(option);
        });
    },

    render() {
        const rules = Store.getRules();
        const categories = Store.getCategories();
        const tbody = document.querySelector('#rulesTable tbody');
        
        if (rules.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px; color: var(--gray-500);">
                        <i class="fas fa-magic" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                        Nessuna regola definita. Crea una regola per categorizzare automaticamente le transazioni.
                    </td>
                </tr>
            `;
            return;
        }

        // Ordina per priorità
        rules.sort((a, b) => (b.priority || 0) - (a.priority || 0));

        tbody.innerHTML = rules.map(rule => {
            const category = categories.find(c => c.id === rule.categoryId);
            const categoryName = category ? category.name : 'Categoria eliminata';
            const categoryColor = category ? category.color : '#ccc';
            
            return `
                <tr data-id="${rule.id}">
                    <td><code>${rule.pattern}</code></td>
                    <td>
                        <span class="badge" style="background-color: ${categoryColor}20; color: ${categoryColor};">
                            ${categoryName}
                        </span>
                    </td>
                    <td>${rule.priority || 0}</td>
                    <td>
                        <span class="badge ${rule.enabled !== false ? 'badge-success' : 'badge-warning'}">
                            ${rule.enabled !== false ? 'Attiva' : 'Disattivata'}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-icon btn-outline edit-rule" title="Modifica">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-icon btn-outline delete-rule" title="Elimina">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Bind eventi edit/delete
        tbody.querySelectorAll('.edit-rule').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.closest('tr').dataset.id;
                this.openModal(id);
            });
        });

        tbody.querySelectorAll('.delete-rule').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.closest('tr').dataset.id;
                const confirmed = await Utils.showConfirm('Sei sicuro di voler eliminare questa regola?');
                if (confirmed) {
                    Store.deleteRule(id);
                    this.render();
                    Utils.showToast('Regola eliminata', 'success');
                }
            });
        });
    },

    openModal(id = null) {
        const modal = document.getElementById('ruleModal');
        const title = document.getElementById('ruleModalTitle');
        const form = document.getElementById('ruleForm');
        
        form.reset();
        document.getElementById('ruleId').value = '';
        document.getElementById('ruleEnabled').checked = true;
        
        this.populateCategoryDropdown();
        
        if (id) {
            const rules = Store.getRules();
            const rule = rules.find(r => r.id === id);
            if (rule) {
                title.textContent = 'Modifica Regola';
                document.getElementById('ruleId').value = rule.id;
                document.getElementById('rulePattern').value = rule.pattern;
                document.getElementById('ruleCategory').value = rule.categoryId;
                document.getElementById('rulePriority').value = rule.priority || 0;
                document.getElementById('ruleEnabled').checked = rule.enabled !== false;
            }
        } else {
            title.textContent = 'Nuova Regola';
        }
        
        modal.classList.add('active');
    },

    closeModal() {
        document.getElementById('ruleModal').classList.remove('active');
    },

    saveRule() {
        const id = document.getElementById('ruleId').value;
        const rule = {
            pattern: document.getElementById('rulePattern').value.trim(),
            categoryId: document.getElementById('ruleCategory').value,
            priority: parseInt(document.getElementById('rulePriority').value) || 0,
            enabled: document.getElementById('ruleEnabled').checked
        };

        if (!rule.categoryId) {
            Utils.showToast('Seleziona una categoria', 'error');
            return;
        }

        if (id) {
            Store.updateRule(id, rule);
            Utils.showToast('Regola aggiornata', 'success');
        } else {
            Store.addRule(rule);
            Utils.showToast('Regola creata', 'success');
        }

        this.closeModal();
        this.render();
    },

    applyRulesToTransactions() {
        const applied = Store.applyRules();
        
        if (applied > 0) {
            Utils.showToast(`Categorizzate ${applied} transazioni`, 'success');
            Transactions.render();
            App.updateDashboard();
        } else {
            Utils.showToast('Nessuna transazione da categorizzare', 'info');
        }
    }
};
