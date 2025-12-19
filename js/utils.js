/**
 * Utils - Funzioni di utilità
 */
const Utils = {
    // Formatta importo in Euro
    formatCurrency(amount) {
        return new Intl.NumberFormat('it-IT', {
            style: 'currency',
            currency: 'EUR'
        }).format(amount);
    },

    // Formatta data in formato italiano
    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return new Intl.DateTimeFormat('it-IT', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    },

    // Formatta mese/anno
    formatMonth(monthStr) {
        const [year, month] = monthStr.split('-');
        const monthNames = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
                           'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    },

    // Formatta mese abbreviato
    formatMonthShort(monthStr) {
        const [year, month] = monthStr.split('-');
        const monthNames = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu',
                           'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    },

    // Parse data da vari formati
    parseDate(value) {
        if (!value) return null;
        
        const str = String(value).trim();
        
        // ISO format (YYYY-MM-DD)
        if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
            return str.substring(0, 10);
        }
        
        // DD/MM/YYYY o DD-MM-YYYY (formato italiano)
        const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (dmyMatch) {
            const day = dmyMatch[1].padStart(2, '0');
            const month = dmyMatch[2].padStart(2, '0');
            const year = dmyMatch[3];
            return `${year}-${month}-${day}`;
        }
        
        // Prova parsing standard
        const date = new Date(str);
        if (!isNaN(date.getTime())) {
            return date.toISOString().substring(0, 10);
        }
        
        return null;
    },

    // Parse importo (gestisce formato italiano)
    parseAmount(value) {
        if (value === null || value === undefined || value === '') {
            return 0;
        }
        
        const str = String(value)
            .trim()
            .replace(/\./g, '')      // Rimuove separatori migliaia (formato italiano)
            .replace(',', '.')       // Sostituisce virgola decimale con punto
            .replace(/[^\d.\-+]/g, ''); // Rimuove simboli valuta
        
        const num = parseFloat(str);
        return isNaN(num) ? 0 : num;
    },

    // Ottieni primo e ultimo giorno del mese
    getMonthRange(year, month) {
        const firstDay = new Date(year, month - 1, 1);
        const lastDay = new Date(year, month, 0);
        return {
            start: firstDay.toISOString().substring(0, 10),
            end: lastDay.toISOString().substring(0, 10)
        };
    },

    // Ottieni anno corrente
    getCurrentYear() {
        return new Date().getFullYear();
    },

    // Ottieni mese corrente (1-12)
    getCurrentMonth() {
        return new Date().getMonth() + 1;
    },

    // Ottieni lista anni disponibili dalle transazioni
    getAvailableYears(transactions) {
        const years = new Set();
        transactions.forEach(t => {
            if (t.date) {
                years.add(parseInt(t.date.substring(0, 4)));
            }
        });
        
        // Aggiungi anno corrente se non presente
        years.add(this.getCurrentYear());
        
        return Array.from(years).sort((a, b) => b - a);
    },

    // Genera colori per grafici
    generateColors(count) {
        const baseColors = [
            '#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6',
            '#1abc9c', '#e67e22', '#34495e', '#16a085', '#c0392b',
            '#27ae60', '#d35400', '#8e44ad', '#2980b9', '#f1c40f'
        ];
        
        const colors = [];
        for (let i = 0; i < count; i++) {
            colors.push(baseColors[i % baseColors.length]);
        }
        return colors;
    },

    // Mostra toast notification
    showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        const icon = toast.querySelector('.toast-icon');
        const msg = toast.querySelector('.toast-message');
        
        toast.className = 'toast ' + type;
        msg.textContent = message;
        
        // Icona in base al tipo
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        icon.className = 'toast-icon fas ' + (icons[type] || icons.info);
        
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    },

    // Mostra dialog di conferma
    showConfirm(message) {
        return new Promise((resolve) => {
            const modal = document.getElementById('confirmModal');
            const msgEl = document.getElementById('confirmMessage');
            const okBtn = document.getElementById('confirmOkBtn');
            
            msgEl.textContent = message;
            modal.classList.add('active');
            
            const handleOk = () => {
                modal.classList.remove('active');
                okBtn.removeEventListener('click', handleOk);
                resolve(true);
            };
            
            const handleCancel = () => {
                modal.classList.remove('active');
                resolve(false);
            };
            
            okBtn.addEventListener('click', handleOk);
            modal.querySelector('.modal-cancel').addEventListener('click', handleCancel, { once: true });
            modal.querySelector('.modal-close').addEventListener('click', handleCancel, { once: true });
        });
    },

    // Download file
    downloadFile(content, filename, type = 'application/json') {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
};
