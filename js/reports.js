/**
 * Reports - Gestione report mensili e per categoria
 */
const Reports = {
    monthlyChart: null,
    categoryPieChart: null,
    categoryBarChart: null,

    init() {
        this.bindEvents();
    },

    bindEvents() {
        // Filtro anno report mensile
        document.getElementById('reportYear').addEventListener('change', () => {
            this.renderMonthlyReport();
        });

        // Filtri report categorie
        document.getElementById('applyCategoryReportFilter').addEventListener('click', () => {
            this.renderCategoryReport();
        });

        document.getElementById('categoryReportType').addEventListener('change', () => {
            this.renderCategoryReport();
        });
    },

    // Popola dropdown anni
    populateYearDropdown() {
        const transactions = Store.getTransactions();
        const years = Utils.getAvailableYears(transactions);
        const select = document.getElementById('reportYear');
        
        select.innerHTML = '';
        years.forEach(year => {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            select.appendChild(option);
        });
    },

    // REPORT MENSILE
    renderMonthlyReport() {
        const year = parseInt(document.getElementById('reportYear').value) || Utils.getCurrentYear();
        const transactions = Store.getTransactions();
        
        // Filtra per anno
        const yearTransactions = transactions.filter(t => t.date && t.date.startsWith(year.toString()));
        
        // Calcola totali per mese
        const monthlyData = {};
        for (let m = 1; m <= 12; m++) {
            const monthKey = `${year}-${String(m).padStart(2, '0')}`;
            monthlyData[monthKey] = { income: 0, expense: 0 };
        }

        yearTransactions.forEach(t => {
            const monthKey = t.date.substring(0, 7);
            if (monthlyData[monthKey]) {
                if (t.type === 'income') {
                    monthlyData[monthKey].income += t.amount;
                } else {
                    monthlyData[monthKey].expense += t.amount;
                }
            }
        });

        // Prepara dati per tabella e grafico
        const months = Object.keys(monthlyData).sort();
        const labels = months.map(m => Utils.formatMonthShort(m));
        const incomeData = months.map(m => monthlyData[m].income);
        const expenseData = months.map(m => monthlyData[m].expense);
        const netData = months.map(m => monthlyData[m].income - monthlyData[m].expense);

        // Calcola differenza cumulativa
        let cumulative = 0;
        const cumulativeData = netData.map(net => {
            cumulative += net;
            return cumulative;
        });

        // Render tabella
        this.renderMonthlyTable(months, monthlyData, cumulativeData);
        
        // Render grafico
        this.renderMonthlyChart(labels, incomeData, expenseData, netData);
    },

    renderMonthlyTable(months, monthlyData, cumulativeData) {
        const tbody = document.querySelector('#monthlyReportTable tbody');
        let totalIncome = 0;
        let totalExpense = 0;

        tbody.innerHTML = months.map((month, index) => {
            const data = monthlyData[month];
            const net = data.income - data.expense;
            const cumulative = cumulativeData[index];
            
            totalIncome += data.income;
            totalExpense += data.expense;

            return `
                <tr>
                    <td>${Utils.formatMonth(month)}</td>
                    <td class="amount-income">${Utils.formatCurrency(data.income)}</td>
                    <td class="amount-expense">${Utils.formatCurrency(data.expense)}</td>
                    <td class="${net >= 0 ? 'amount-positive' : 'amount-negative'}">
                        ${net >= 0 ? '+' : ''}${Utils.formatCurrency(net)}
                    </td>
                    <td class="${cumulative >= 0 ? 'amount-positive' : 'amount-negative'}">
                        ${cumulative >= 0 ? '+' : ''}${Utils.formatCurrency(cumulative)}
                    </td>
                </tr>
            `;
        }).join('');

        // Totali
        const totalNet = totalIncome - totalExpense;
        document.getElementById('monthlyTotalIncome').textContent = Utils.formatCurrency(totalIncome);
        document.getElementById('monthlyTotalIncome').className = 'amount-income';
        document.getElementById('monthlyTotalExpense').textContent = Utils.formatCurrency(totalExpense);
        document.getElementById('monthlyTotalExpense').className = 'amount-expense';
        document.getElementById('monthlyTotalNet').textContent = 
            (totalNet >= 0 ? '+' : '') + Utils.formatCurrency(totalNet);
        document.getElementById('monthlyTotalNet').className = totalNet >= 0 ? 'amount-positive' : 'amount-negative';
    },

    renderMonthlyChart(labels, incomeData, expenseData, netData) {
        const canvas = document.getElementById('monthlyReportChart');
        if (!canvas) return;

        if (this.monthlyChart) {
            this.monthlyChart.destroy();
        }

        this.monthlyChart = new Chart(canvas, {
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
                        data: expenseData.map(v => -v),
                        backgroundColor: 'rgba(231, 76, 60, 0.7)',
                        borderColor: 'rgba(231, 76, 60, 1)',
                        borderWidth: 2
                    },
                    {
                        label: 'Differenza',
                        data: netData,
                        type: 'line',
                        backgroundColor: 'rgba(52, 152, 219, 0.2)',
                        borderColor: 'rgba(52, 152, 219, 1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Entrate, Uscite e Differenza Mensile',
                        font: { size: 16, weight: 'bold' }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const value = Math.abs(context.parsed.y);
                                return `${context.dataset.label}: ${Utils.formatCurrency(value)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        type: 'linear',
                        position: 'left',
                        title: { display: true, text: 'Importo (€)' },
                        ticks: {
                            callback: (value) => Utils.formatCurrency(Math.abs(value))
                        }
                    },
                    y1: {
                        type: 'linear',
                        position: 'right',
                        title: { display: true, text: 'Differenza (€)' },
                        grid: { drawOnChartArea: false },
                        ticks: {
                            callback: (value) => Utils.formatCurrency(value)
                        }
                    }
                }
            }
        });
    },

    // REPORT CATEGORIE
    renderCategoryReport() {
        const startDate = document.getElementById('categoryReportStart').value;
        const endDate = document.getElementById('categoryReportEnd').value;
        const type = document.getElementById('categoryReportType').value;

        let transactions = Store.getTransactions();
        const categories = Store.getCategories();

        // Filtra per data e tipo
        transactions = transactions.filter(t => {
            if (startDate && t.date < startDate) return false;
            if (endDate && t.date > endDate) return false;
            if (t.type !== type) return false;
            return true;
        });

        // Raggruppa per categoria
        const categoryTotals = {};
        let grandTotal = 0;

        transactions.forEach(t => {
            const catId = t.categoryId || 'uncategorized';
            if (!categoryTotals[catId]) {
                categoryTotals[catId] = { total: 0, count: 0 };
            }
            categoryTotals[catId].total += t.amount;
            categoryTotals[catId].count++;
            grandTotal += t.amount;
        });

        // Prepara dati per visualizzazione
        const reportData = Object.entries(categoryTotals)
            .map(([catId, data]) => {
                const category = categories.find(c => c.id === catId);
                return {
                    id: catId,
                    name: category ? category.name : 'Non categorizzato',
                    color: category ? category.color : '#95a5a6',
                    total: data.total,
                    count: data.count,
                    average: data.total / data.count,
                    percentage: grandTotal > 0 ? (data.total / grandTotal) * 100 : 0
                };
            })
            .sort((a, b) => b.total - a.total);

        // Render
        this.renderCategoryTable(reportData);
        this.renderCategoryCharts(reportData);
    },

    renderCategoryTable(data) {
        const tbody = document.querySelector('#categoryReportTable tbody');
        
        if (data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px; color: var(--gray-500);">
                        Nessun dato per il periodo selezionato
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = data.map(item => `
            <tr>
                <td>
                    <span class="badge" style="background-color: ${item.color}20; color: ${item.color};">
                        ${item.name}
                    </span>
                </td>
                <td><strong>${Utils.formatCurrency(item.total)}</strong></td>
                <td>${item.count}</td>
                <td>${Utils.formatCurrency(item.average)}</td>
                <td>${item.percentage.toFixed(1)}%</td>
            </tr>
        `).join('');
    },

    renderCategoryCharts(data) {
        if (data.length === 0) return;

        const labels = data.map(d => d.name);
        const values = data.map(d => d.total);
        const colors = data.map(d => d.color);

        // Pie Chart
        const pieCanvas = document.getElementById('categoryPieChart');
        if (pieCanvas) {
            if (this.categoryPieChart) {
                this.categoryPieChart.destroy();
            }

            this.categoryPieChart = new Chart(pieCanvas, {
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
                        title: {
                            display: true,
                            text: 'Distribuzione per Categoria',
                            font: { size: 16, weight: 'bold' }
                        },
                        tooltip: {
                            callbacks: {
                                label: (context) => {
                                    const value = context.parsed;
                                    const percentage = data[context.dataIndex].percentage.toFixed(1);
                                    return `${context.label}: ${Utils.formatCurrency(value)} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });
        }

        // Bar Chart
        const barCanvas = document.getElementById('categoryBarChart');
        if (barCanvas) {
            if (this.categoryBarChart) {
                this.categoryBarChart.destroy();
            }

            this.categoryBarChart = new Chart(barCanvas, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: 'Totale',
                        data: values,
                        backgroundColor: colors.map(c => c + 'CC'),
                        borderColor: colors,
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: 'y',
                    plugins: {
                        title: {
                            display: true,
                            text: 'Totale per Categoria',
                            font: { size: 16, weight: 'bold' }
                        },
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: (context) => Utils.formatCurrency(context.parsed.x)
                            }
                        }
                    },
                    scales: {
                        x: {
                            ticks: {
                                callback: (value) => Utils.formatCurrency(value)
                            }
                        }
                    }
                }
            });
        }
    },

    // Imposta date di default per report categorie
    setDefaultCategoryReportDates() {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        document.getElementById('categoryReportStart').value = firstDay.toISOString().substring(0, 10);
        document.getElementById('categoryReportEnd').value = lastDay.toISOString().substring(0, 10);
    }
};
