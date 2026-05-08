const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '..', 'docs', 'Data Engineering and AI - Actual Program.xlsx');

try {
    const workbook = XLSX.readFile(filePath);
    console.log('Sheets found:', workbook.SheetNames);

    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        console.log(`\n--- Sheet: ${sheetName} ---`);
        console.log('Sample Rows (first 5):');
        console.log(data.slice(0, 5));
        
        // Find possible columns
        if (data.length > 0) {
            const headerRow = data[0];
            console.log('Header Row:', headerRow);
        }
    });
} catch (err) {
    console.error('Error reading file:', err.message);
}
