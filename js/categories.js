/**
 * Categories - Gestione categorie
 */
const Categories = {
    // Lista icone comuni per le categorie
    availableIcons: [
        'fa-tag', 'fa-shopping-cart', 'fa-shopping-bag', 'fa-store', 'fa-cart-plus',
        'fa-home', 'fa-house-user', 'fa-building', 'fa-city', 'fa-warehouse',
        'fa-car', 'fa-bus', 'fa-train', 'fa-plane', 'fa-bicycle', 'fa-motorcycle', 'fa-gas-pump', 'fa-parking',
        'fa-utensils', 'fa-pizza-slice', 'fa-hamburger', 'fa-coffee', 'fa-glass-cheers', 'fa-wine-glass',
        'fa-heartbeat', 'fa-medkit', 'fa-pills', 'fa-hospital', 'fa-stethoscope', 'fa-tooth',
        'fa-graduation-cap', 'fa-book', 'fa-university', 'fa-school', 'fa-chalkboard-teacher',
        'fa-gamepad', 'fa-film', 'fa-music', 'fa-theater-masks', 'fa-ticket-alt', 'fa-tv',
        'fa-tshirt', 'fa-shoe-prints', 'fa-glasses', 'fa-hat-wizard', 'fa-gem',
        'fa-mobile-alt', 'fa-laptop', 'fa-desktop', 'fa-tablet-alt', 'fa-headphones',
        'fa-bolt', 'fa-lightbulb', 'fa-water', 'fa-fire', 'fa-snowflake', 'fa-wifi',
        'fa-money-bill-wave', 'fa-credit-card', 'fa-piggy-bank', 'fa-wallet', 'fa-coins', 'fa-euro-sign',
        'fa-gift', 'fa-birthday-cake', 'fa-heart', 'fa-star', 'fa-crown',
        'fa-paw', 'fa-dog', 'fa-cat', 'fa-fish', 'fa-horse',
        'fa-baby', 'fa-child', 'fa-user', 'fa-users', 'fa-user-friends',
        'fa-briefcase', 'fa-suitcase', 'fa-toolbox', 'fa-tools', 'fa-wrench',
        'fa-dumbbell', 'fa-running', 'fa-swimming-pool', 'fa-futbol', 'fa-basketball-ball',
        'fa-plane-departure', 'fa-hotel', 'fa-umbrella-beach', 'fa-mountain', 'fa-campground',
        'fa-church', 'fa-praying-hands', 'fa-hand-holding-heart', 'fa-donate', 'fa-hands-helping',
        'fa-file-invoice', 'fa-receipt', 'fa-file-alt', 'fa-clipboard', 'fa-calculator',
        'fa-shield-alt', 'fa-lock', 'fa-key', 'fa-umbrella', 'fa-life-ring',
        'fa-cut', 'fa-spa', 'fa-hot-tub', 'fa-magic', 'fa-paint-brush',
        'fa-seedling', 'fa-leaf', 'fa-tree', 'fa-flower', 'fa-cannabis',
        'fa-question-circle', 'fa-info-circle', 'fa-exclamation-circle', 'fa-check-circle', 'fa-times-circle',
        'fa-plus-circle', 'fa-minus-circle', 'fa-arrow-circle-up', 'fa-arrow-circle-down', 'fa-sync-alt',
        'fa-ellipsis-h', 'fa-bars', 'fa-cog', 'fa-sliders-h', 'fa-filter'
    ],

    init() {
        this.bindEvents();
        this.initIconPicker();
    },

    bindEvents() {
        // Pulsante nuova categoria
        document.getElementById('addCategoryBtn').addEventListener('click', () => {
            this.openModal();
        });

        // Form categoria
        document.getElementById('categoryForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCategory();
        });

        // Chiusura modal
        const modal = document.getElementById('categoryModal');
        modal.querySelector('.modal-close').addEventListener('click', () => this.closeModal());
        modal.querySelector('.modal-cancel').addEventListener('click', () => this.closeModal());

        // Chiudi icon picker quando si clicca fuori
        document.addEventListener('click', (e) => {
            const container = document.getElementById('iconPickerContainer');
            if (container && !container.contains(e.target)) {
                document.getElementById('iconPickerDropdown').classList.remove('active');
            }
        });
    },

    initIconPicker() {
        const trigger = document.getElementById('iconPickerTrigger');
        const dropdown = document.getElementById('iconPickerDropdown');
        const grid = document.getElementById('iconPickerGrid');
        const searchInput = document.getElementById('iconSearchInput');

        // Toggle dropdown
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('active');
            if (dropdown.classList.contains('active')) {
                // Posiziona il dropdown sotto il trigger
                const rect = trigger.getBoundingClientRect();
                dropdown.style.top = (rect.bottom + 4) + 'px';
                dropdown.style.left = rect.left + 'px';
                searchInput.value = '';
                searchInput.focus();
                this.renderIconGrid();
            }
        });

        // Ricerca icone
        searchInput.addEventListener('input', () => {
            this.renderIconGrid(searchInput.value.toLowerCase());
        });

        // Previeni chiusura quando si clicca nel dropdown
        dropdown.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    },

    renderIconGrid(filter = '') {
        const grid = document.getElementById('iconPickerGrid');
        const currentIcon = document.getElementById('categoryIcon').value;
        
        const filteredIcons = this.availableIcons.filter(icon => 
            icon.toLowerCase().includes(filter)
        );

        grid.innerHTML = filteredIcons.map(icon => `
            <div class="icon-picker-item ${icon === currentIcon ? 'selected' : ''}" 
                 data-icon="${icon}" 
                 title="${icon}"
                 onclick="Categories.selectIcon('${icon}')">
                <i class="fas ${icon}"></i>
            </div>
        `).join('');
    },

    selectIcon(icon) {
        document.getElementById('categoryIcon').value = icon;
        document.getElementById('selectedIconPreview').className = `fas ${icon}`;
        document.getElementById('selectedIconName').textContent = icon;
        document.getElementById('iconPickerDropdown').classList.remove('active');
        this.renderIconGrid();
    },

    render() {
        const categories = Store.getCategories();
        // Ordina alfabeticamente per nome
        categories.sort((a, b) => a.name.localeCompare(b.name, 'it'));
        
        const grid = document.getElementById('categoriesGrid');
        
        grid.innerHTML = categories.map(cat => `
            <div class="category-card" data-id="${cat.id}">
                <div class="category-icon" style="background-color: ${cat.color || '#3498db'}">
                    <i class="fas ${cat.icon || 'fa-tag'}"></i>
                </div>
                <div class="category-info">
                    <div class="category-name">${cat.name}</div>
                    <div class="category-type">
                        <span class="badge ${cat.type === 'income' ? 'badge-success' : 'badge-danger'}">
                            ${cat.type === 'income' ? 'Entrata' : 'Uscita'}
                        </span>
                    </div>
                </div>
                <div class="category-actions">
                    <button class="btn btn-icon btn-outline edit-category" title="Modifica">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-icon btn-outline delete-category" title="Elimina">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // Bind eventi edit/delete
        grid.querySelectorAll('.edit-category').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.closest('.category-card').dataset.id;
                this.openModal(id);
            });
        });

        grid.querySelectorAll('.delete-category').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const id = e.target.closest('.category-card').dataset.id;
                const confirmed = await Utils.showConfirm('Sei sicuro di voler eliminare questa categoria?');
                if (confirmed) {
                    Store.deleteCategory(id);
                    this.render();
                    Utils.showToast('Categoria eliminata', 'success');
                }
            });
        });
    },

    openModal(id = null) {
        const modal = document.getElementById('categoryModal');
        const title = document.getElementById('categoryModalTitle');
        const form = document.getElementById('categoryForm');
        
        form.reset();
        document.getElementById('categoryId').value = '';
        
        // Reset icon picker to default
        const defaultIcon = 'fa-tag';
        this.selectIcon(defaultIcon);
        
        if (id) {
            const category = Store.getCategoryById(id);
            if (category) {
                title.textContent = 'Modifica Categoria';
                document.getElementById('categoryId').value = category.id;
                document.getElementById('categoryName').value = category.name;
                document.getElementById('categoryType').value = category.type;
                document.getElementById('categoryColor').value = category.color || '#3498db';
                // Imposta icona nel picker
                const icon = category.icon || 'fa-tag';
                this.selectIcon(icon);
            }
        } else {
            title.textContent = 'Nuova Categoria';
        }
        
        modal.classList.add('active');
    },

    closeModal() {
        document.getElementById('categoryModal').classList.remove('active');
    },

    saveCategory() {
        const id = document.getElementById('categoryId').value;
        const category = {
            name: document.getElementById('categoryName').value.trim(),
            type: document.getElementById('categoryType').value,
            color: document.getElementById('categoryColor').value,
            icon: document.getElementById('categoryIcon').value.trim() || 'fa-tag'
        };

        if (id) {
            Store.updateCategory(id, category);
            Utils.showToast('Categoria aggiornata', 'success');
        } else {
            Store.addCategory(category);
            Utils.showToast('Categoria creata', 'success');
        }

        this.closeModal();
        this.render();
        
        // Aggiorna dropdown nelle altre pagine
        Transactions.populateCategoryDropdowns();
        Rules.populateCategoryDropdown();
    },

    // Popola un select con le categorie
    populateSelect(selectElement, filterType = null, includeEmpty = true) {
        const categories = Store.getCategories();
        
        selectElement.innerHTML = '';
        
        if (includeEmpty) {
            const emptyOption = document.createElement('option');
            emptyOption.value = '';
            emptyOption.textContent = filterType ? 'Tutte' : 'Nessuna';
            selectElement.appendChild(emptyOption);
        }
        
        categories
            .filter(cat => !filterType || cat.type === filterType)
            .sort((a, b) => a.name.localeCompare(b.name, 'it'))
            .forEach(cat => {
                const option = document.createElement('option');
                option.value = cat.id;
                option.textContent = cat.name;
                selectElement.appendChild(option);
            });
    }
};
