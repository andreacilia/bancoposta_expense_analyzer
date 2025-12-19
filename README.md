# Expense Analyzer - Static Version

Applicazione per l'analisi delle spese personali che funziona completamente nel browser, senza necessità di backend.

## Caratteristiche

- **Import CSV/XLSX**: Importa transazioni da file CSV o XLSX (formato BancoPosta) con rilevamento automatico duplicati
- **Gestione Categorie**: Crea, modifica ed elimina categorie personalizzate
- **Regole Automatiche**: Definisci regole per categorizzare automaticamente le transazioni
- **Creazione Regole al Volo**: Crea regole direttamente dalla modifica transazione
- **Report Mensile**: Visualizza entrate, uscite e differenza per ogni mese
- **Report per Categorie**: Analizza le spese raggruppate per categoria
- **Dashboard**: Panoramica generale con grafici interattivi
- **Cancellazione Bulk**: Elimina transazioni filtrate o tutte le transazioni
- **Sincronizzazione Cloud**: Sincronizza i dati tra browser diversi tramite GitHub Gist
- **Login con GitHub**: Accedi con token GitHub per abilitare la sincronizzazione
- **Export/Backup**: Esporta tutti i dati in formato JSON

## Utilizzo

### Hosting su GitHub Pages

1. Crea un nuovo repository su GitHub
2. Carica tutti i file di questa cartella
3. Vai in Settings > Pages
4. Seleziona "Deploy from a branch" e scegli `main` / `root`
5. L'app sarà disponibile su `https://tuousername.github.io/nomerepository/`

### Utilizzo Locale

Apri semplicemente `index.html` nel browser. Non è necessario alcun server.

## Importazione Dati

### Formato CSV Supportato

L'applicazione supporta file CSV con le seguenti caratteristiche:
- Separatore: virgola (,) o punto e virgola (;)
- Encoding: UTF-8
- Prima riga: intestazioni colonne

### Colonne Richieste

- **Data**: formato DD/MM/YYYY o YYYY-MM-DD
- **Importo**: numeri con virgola decimale (formato italiano) o punto
- **Descrizione**: testo descrittivo della transazione

### Rilevamento Duplicati

L'applicazione genera un hash univoco per ogni transazione basato su:
- Data
- Importo
- Descrizione

Se importi lo stesso file più volte, i duplicati verranno automaticamente ignorati.

## Regole di Categorizzazione

Le regole permettono di assegnare automaticamente una categoria alle transazioni in base alla descrizione.

### Come Funzionano

1. Vai nella sezione "Regole Auto"
2. Crea una nuova regola specificando:
   - **Pattern**: testo da cercare nella descrizione (case-insensitive)
   - **Categoria**: categoria da assegnare
   - **Priorità**: regole con priorità più alta vengono applicate prima
3. Clicca "Applica Regole" per categorizzare le transazioni esistenti

### Esempi di Pattern

- `AMAZON` → Categoria "Shopping Online"
- `SUPERMERCATO` → Categoria "Alimentari"
- `BENZINA` → Categoria "Trasporti"

## Storage

Tutti i dati sono salvati nel **localStorage** del browser:
- `expense_analyzer_transactions`: transazioni
- `expense_analyzer_categories`: categorie
- `expense_analyzer_rules`: regole di categorizzazione

### Sincronizzazione Cloud (GitHub Gist)

Per sincronizzare i dati tra browser/dispositivi diversi:

1. Crea un **GitHub Personal Access Token** con scope `gist`:
   - Vai su https://github.com/settings/tokens/new
   - Seleziona solo lo scope "gist"
   - Copia il token generato

2. All'avvio dell'app, inserisci il token nella schermata di login
3. L'app creerà automaticamente un Gist privato per salvare i dati
4. I dati vengono sincronizzati automaticamente dopo ogni modifica

**Nota**: Il Gist ID viene salvato nel browser. Per accedere agli stessi dati da un altro browser, inserisci sia il token che il Gist ID.

### Backup

Usa il pulsante "Esporta Dati" nella sidebar per scaricare un backup JSON completo.

## Tecnologie Utilizzate

- HTML5, CSS3, JavaScript (ES6+)
- [Chart.js](https://www.chartjs.org/) - Grafici interattivi
- [PapaParse](https://www.papaparse.com/) - Parsing CSV
- [Font Awesome](https://fontawesome.com/) - Icone

## Compatibilità Browser

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Licenza

MIT License
