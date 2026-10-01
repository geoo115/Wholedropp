/**
 * Export utilities for analytics data
 * Supports CSV and Excel formats
 */

interface ExportData {
    headers: string[];
    rows: (string | number)[][];
    filename: string;
}

/**
 * Export data to CSV format
 */
export function exportToCSV(data: ExportData): void {
    const { headers, rows, filename } = data;

    // Create CSV content
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => {
            // Escape cells containing commas or quotes
            const cellStr = String(cell);
            if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
                return `"${cellStr.replace(/"/g, '""')}"`;
            }
            return cellStr;
        }).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `${filename}.csv`);
}

/**
 * Export data to Excel format (using CSV with .xlsx extension)
 * For true Excel format, consider using libraries like xlsx or exceljs
 */
export function exportToExcel(data: ExportData): void {
    const { headers, rows, filename } = data;

    // For now, using CSV format with Excel-compatible encoding
    // In production, consider using 'xlsx' library for true .xlsx format
    const csvContent = [
        headers.join('\t'), // Tab-separated for better Excel compatibility
        ...rows.map(row => row.join('\t'))
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    downloadBlob(blob, `${filename}.xlsx`);
}

/**
 * Helper function to trigger file download
 */
function downloadBlob(blob: Blob, filename: string): void {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up
    URL.revokeObjectURL(url);
}

/**
 * Export table data to CSV
 */
export function exportTableToCSV<T extends Record<string, any>>(
    data: T[],
    columns: { key: keyof T; label: string }[],
    filename: string
): void {
    const headers = columns.map(col => col.label);
    const rows = data.map(row => columns.map(col => row[col.key] ?? ''));

    exportToCSV({ headers, rows, filename });
}

/**
 * Export table data to Excel
 */
export function exportTableToExcel<T extends Record<string, any>>(
    data: T[],
    columns: { key: keyof T; label: string }[],
    filename: string
): void {
    const headers = columns.map(col => col.label);
    const rows = data.map(row => columns.map(col => row[col.key] ?? ''));

    exportToExcel({ headers, rows, filename });
}
