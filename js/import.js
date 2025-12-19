/**
 * Import - Gestione importazione CSV e XLSX (BancoPosta)
 */
const Import = {
    parsedData: null,
    columns: [],
    fileType: null, // 'csv' or 'xlsx'
    isBancoPostaFormat: false,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        const dropzone = document.getElementById('dropzone');
        const fileInput = document.getElementById('fileInput');

        // Click su dropzone
        dropzone.addEventListener('click', () => fileInput.click());

        // Drag & drop
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzone.classList.add('dragover');
        });

        dropzone.addEventListener('dragleave', () => {
            dropzone.classList.remove('dragover');
        });

        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file) this.handleFile(file);
        });

        // Input file change
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) this.handleFile(file);
        });

        // Pulsanti
        document.getElementById('cancelImportBtn').addEventListener('click', () => this.reset());
        document.getElementById('confirmImportBtn').addEventListener('click', () => this.confirmImport());
        document.getElementById('newImportBtn').addEventListener('click', () => this.reset());

        // Aggiorna preview quando cambiano le colonne
        ['dateColumn', 'amountColumn', 'descriptionColumn', 'debitColumn', 'creditColumn'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('change', () => this.updatePreview());
        });
    },

    handleFile(file) {
        const fileName = file.name.toLowerCase();
        
        if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
            this.fileType = 'xlsx';
            this.handleXlsxFile(file);
        } else if (fileName.endsWith('.csv')) {
            this.fileType = 'csv';
            this.handleCsvFile(file);
        } else {
            Utils.showToast('Formato file non supportato. Usa CSV o XLSX.', 'error');
            return;
        }
    },

    handleCsvFile(file) {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                if (results.errors.length > 0) {
                    console.warn('CSV parsing warnings:', results.errors);
                }
                
                this.parsedData = results.data;
                this.columns = results.meta.fields || [];
                this.isBancoPostaFormat = false;
                
                if (this.columns.length === 0) {
                    Utils.showToast('File CSV non valido', 'error');
                    return;
                }

                this.showConfig();
            },
            error: (error) => {
                Utils.showToast('Errore nel parsing del file: ' + error.message, 'error');
            }
        });
    },

    async handleXlsxFile(file) {
        try {
            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
            
            // Prendi il primo foglio
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            
            // Converti in array di array per trovare l'header
            const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
            
            // Cerca la riga header con "Data Contabile" (formato BancoPosta)
            let headerRowIndex = -1;
            for (let i = 0; i < Math.min(rawData.length, 20); i++) {
                const row = rawData[i];
                if (row && row.some(cell => String(cell).includes('Data Contabile') || String(cell).includes('Data contabile'))) {
                    headerRowIndex = i;
                    break;
                }
            }
            
            if (headerRowIndex >= 0) {
                // Formato BancoPosta trovato
                this.isBancoPostaFormat = true;
                const headers = rawData[headerRowIndex].map(h => String(h).trim());
                this.columns = headers.filter(h => h !== '');
                
                // Estrai dati dopo l'header
                this.parsedData = [];
                for (let i = headerRowIndex + 1; i < rawData.length; i++) {
                    const row = rawData[i];
                    if (!row || row.every(cell => cell === '' || cell === null || cell === undefined)) continue;
                    
                    const rowObj = {};
                    let hasData = false;
                    headers.forEach((header, idx) => {
                        if (header && row[idx] !== undefined && row[idx] !== '') {
                            rowObj[header] = row[idx];
                            hasData = true;
                        }
                    });
                    
                    if (hasData) {
                        this.parsedData.push(rowObj);
                    }
                }
            } else {
                // Formato standard - usa prima riga come header
                this.isBancoPostaFormat = false;
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
                this.parsedData = jsonData;
                this.columns = jsonData.length > 0 ? Object.keys(jsonData[0]) : [];
            }
            
            if (this.columns.length === 0) {
                Utils.showToast('File XLSX non valido o vuoto', 'error');
                return;
            }
            
            console.log('Parsed XLSX:', {
                isBancoPostaFormat: this.isBancoPostaFormat,
                columns: this.columns,
                rowCount: this.parsedData.length
            });
            
            this.showConfig();
        } catch (error) {
            console.error('XLSX parsing error:', error);
            Utils.showToast('Errore nel parsing del file XLSX: ' + error.message, 'error');
        }
    },

    showConfig() {
        document.getElementById('dropzone').style.display = 'none';
        document.getElementById('importConfig').style.display = 'block';
        document.getElementById('importResult').style.display = 'none';

        // Mostra/nascondi campi in base al formato
        const formatInfo = document.getElementById('formatInfo');
        const amountGroup = document.getElementById('amountColumnGroup');
        const debitGroup = document.getElementById('debitColumnGroup');
        const creditGroup = document.getElementById('creditColumnGroup');

        if (this.isBancoPostaFormat) {
            formatInfo.style.display = 'block';
            amountGroup.style.display = 'none';
            debitGroup.style.display = 'block';
            creditGroup.style.display = 'block';
        } else {
            formatInfo.style.display = 'none';
            amountGroup.style.display = 'block';
            debitGroup.style.display = 'none';
            creditGroup.style.display = 'none';
        }

        // Popola tutti i dropdown colonne
        const selects = ['dateColumn', 'amountColumn', 'descriptionColumn', 'debitColumn', 'creditColumn'];
        selects.forEach(id => {
            const select = document.getElementById(id);
            if (!select) return;
            select.innerHTML = '<option value="">-- Seleziona --</option>';
            this.columns.forEach(col => {
                const option = document.createElement('option');
                option.value = col;
                option.textContent = col;
                select.appendChild(option);
            });
        });

        // Auto-detect colonne comuni
        this.autoDetectColumns();
        this.updatePreview();
    },

    autoDetectColumns() {
        const findColumn = (patterns) => {
            for (const pattern of patterns) {
                const found = this.columns.find(col => 
                    col.toLowerCase().includes(pattern.toLowerCase())
                );
                if (found) return found;
            }
            return '';
        };

        // Pattern per BancoPosta
        const datePatterns = ['data contabile', 'data_contabile', 'data', 'date'];
        const debitPatterns = ['dare', 'addebiti', 'debit', 'uscite'];
        const creditPatterns = ['avere', 'accrediti', 'credit', 'entrate'];
        const amountPatterns = ['importo', 'amount', 'ammontare', 'valore', 'euro'];
        const descPatterns = ['descrizione', 'causale', 'description', 'dettaglio', 'movimento', 'descrizione operazione'];

        document.getElementById('dateColumn').value = findColumn(datePatterns);
        document.getElementById('descriptionColumn').value = findColumn(descPatterns);

        if (this.isBancoPostaFormat) {
            document.getElementById('debitColumn').value = findColumn(debitPatterns);
            document.getElementById('creditColumn').value = findColumn(creditPatterns);
        } else {
            document.getElementById('amountColumn').value = findColumn(amountPatterns);
        }
    },

    updatePreview() {
        const previewDiv = document.getElementById('previewTable');
        const dateCol = document.getElementById('dateColumn').value;
        const descCol = document.getElementById('descriptionColumn').value;

        if (!this.parsedData || this.parsedData.length === 0) {
            previewDiv.innerHTML = '<p>Nessun dato da visualizzare</p>';
            return;
        }

        const previewRows = this.parsedData.slice(0, 5);
        
        let html = '<table><thead><tr>';
        html += '<th>Data</th><th>Importo</th><th>Descrizione</th><th>Tipo</th>';
        html += '</tr></thead><tbody>';

        previewRows.forEach(row => {
            const date = dateCol ? this.parseDate(row[dateCol]) : '-';
            let amount = 0;
            let type = 'Uscita';

            if (this.isBancoPostaFormat) {
                const debitCol = document.getElementById('debitColumn').value;
                const creditCol = document.getElementById('creditColumn').value;
                const debit = debitCol ? this.parseAmount(row[debitCol]) : 0;
                const credit = creditCol ? this.parseAmount(row[creditCol]) : 0;
                
                if (credit > 0) {
                    amount = credit;
                    type = 'Entrata';
                } else if (debit > 0) {
                    amount = debit;
                    type = 'Uscita';
                }
            } else {
                const amountCol = document.getElementById('amountColumn').value;
                const rawAmount = amountCol ? this.parseAmount(row[amountCol]) : 0;
                amount = Math.abs(rawAmount);
                type = rawAmount >= 0 ? 'Entrata' : 'Uscita';
            }

            const desc = descCol ? row[descCol] : '-';
            const isIncome = type === 'Entrata';

            html += `<tr>
                <td>${date || 'Data non valida'}</td>
                <td class="${isIncome ? 'amount-income' : 'amount-expense'}">${Utils.formatCurrency(amount)}</td>
                <td>${desc || '-'}</td>
                <td><span class="badge ${isIncome ? 'badge-success' : 'badge-danger'}">${type}</span></td>
            </tr>`;
        });

        html += '</tbody></table>';
        
        if (this.parsedData.length > 5) {
            html += `<p style="margin-top: 10px; color: var(--gray-500);">... e altre ${this.parsedData.length - 5} righe</p>`;
        }

        previewDiv.innerHTML = html;
    },

    confirmImport() {
        const dateCol = document.getElementById('dateColumn').value;
        const descCol = document.getElementById('descriptionColumn').value;

        // Validazione in base al formato
        if (this.isBancoPostaFormat) {
            const debitCol = document.getElementById('debitColumn').value;
            const creditCol = document.getElementById('creditColumn').value;
            if (!dateCol || !descCol || (!debitCol && !creditCol)) {
                Utils.showToast('Seleziona tutte le colonne richieste', 'error');
                return;
            }
        } else {
            const amountCol = document.getElementById('amountColumn').value;
            if (!dateCol || !amountCol || !descCol) {
                Utils.showToast('Seleziona tutte le colonne richieste', 'error');
                return;
            }
        }

        const transactions = [];
        const errors = [];

        this.parsedData.forEach((row, index) => {
            try {
                const date = this.parseDate(row[dateCol]);
                if (!date) {
                    errors.push(`Riga ${index + 2}: Data non valida`);
                    return;
                }

                let amount = 0;
                let type = 'expense';

                if (this.isBancoPostaFormat) {
                    const debitCol = document.getElementById('debitColumn').value;
                    const creditCol = document.getElementById('creditColumn').value;
                    const debit = debitCol ? this.parseAmount(row[debitCol]) : 0;
                    const credit = creditCol ? this.parseAmount(row[creditCol]) : 0;
                    
                    if (credit > 0) {
                        amount = credit;
                        type = 'income';
                    } else if (debit > 0) {
                        amount = debit;
                        type = 'expense';
                    } else {
                        return; // Salta righe senza importo
                    }
                } else {
                    const amountCol = document.getElementById('amountColumn').value;
                    const rawAmount = this.parseAmount(row[amountCol]);
                    amount = Math.abs(rawAmount);
                    type = rawAmount >= 0 ? 'income' : 'expense';
                    
                    if (amount === 0) {
                        return; // Salta righe senza importo
                    }
                }

                const description = String(row[descCol] || 'Importato').trim();

                transactions.push({
                    date,
                    amount,
                    type,
                    description,
                    categoryId: null
                });
            } catch (e) {
                errors.push(`Riga ${index + 2}: ${e.message}`);
            }
        });

        if (transactions.length === 0) {
            Utils.showToast('Nessuna transazione valida da importare', 'error');
            return;
        }

        // Importa evitando duplicati
        const result = Store.importTransactions(transactions);

        // Applica regole automatiche
        const rulesApplied = Store.applyRules();

        this.showResult(result.imported, result.skipped, rulesApplied, errors);
    },

    showResult(imported, skipped, categorized, errors) {
        document.getElementById('dropzone').style.display = 'none';
        document.getElementById('importConfig').style.display = 'none';
        document.getElementById('importResult').style.display = 'block';

        let statsHtml = `<strong>${imported}</strong> transazioni importate`;
        if (skipped > 0) {
            statsHtml += `<br><span style="color: var(--warning-color);">${skipped} duplicati ignorati</span>`;
        }
        if (categorized > 0) {
            statsHtml += `<br><span style="color: var(--success-color);">${categorized} categorizzate automaticamente</span>`;
        }
        if (errors.length > 0) {
            statsHtml += `<br><span style="color: var(--danger-color);">${errors.length} errori</span>`;
        }

        document.getElementById('importStats').innerHTML = statsHtml;

        // Aggiorna altre pagine
        Transactions.render();
        App.updateDashboard();
    },

    reset() {
        this.parsedData = null;
        this.columns = [];
        this.fileType = null;
        this.isBancoPostaFormat = false;
        
        document.getElementById('dropzone').style.display = 'block';
        document.getElementById('importConfig').style.display = 'none';
        document.getElementById('importResult').style.display = 'none';
        document.getElementById('fileInput').value = '';
    },

    // Helper per parsing date (gestisce oggetti Date da Excel)
    parseDate(value) {
        if (!value) return null;
        
        // Se è già un oggetto Date (da Excel)
        if (value instanceof Date) {
            return value.toISOString().substring(0, 10);
        }
        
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

    // Helper per parsing importi (gestisce formato italiano)
    parseAmount(value) {
        if (value === null || value === undefined || value === '') {
            return 0;
        }
        
        // Se è già un numero
        if (typeof value === 'number') {
            return value;
        }
        
        const str = String(value)
            .trim()
            .replace(/\./g, '')      // Rimuove separatori migliaia (formato italiano)
            .replace(',', '.')       // Sostituisce virgola decimale con punto
            .replace(/[^\d.\-+]/g, ''); // Rimuove simboli valuta
        
        const num = parseFloat(str);
        return isNaN(num) ? 0 : num;
    }
};
