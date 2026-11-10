import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Generates formatted date string YYYY-MM-DD for filenames
 */
function getFormattedDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Sanitizes and maps raw customer objects into clean, non-sensitive export records
 */
export function prepareCustomerExportData(customers = []) {
  return customers.map((c) => {
    const dateObj = c.created_at ? new Date(c.created_at) : null;
    const formattedDate = dateObj && !isNaN(dateObj)
      ? dateObj.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
      : '—';

    return {
      'Customer ID': String(c.id ?? ''),
      'Full Name': String(c.full_name ?? '(No name)'),
      'Email Address': String(c.email ?? '—'),
      'Phone Number': String(c.phone ?? '—'),
      'Role': String(c.role ?? 'customer'),
      'Member Since': formattedDate,
      'Total Orders': Number(c.order_count ?? 0),
      'Total Spent (INR)': `₹${Number(c.total_spent ?? 0).toLocaleString('en-IN')}`,
    };
  });
}

/**
 * Helper to trigger browser download for a Blob
 */
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 1. Export Customers as CSV
 */
export function exportCustomersToCSV(customers = []) {
  const data = prepareCustomerExportData(customers);
  if (!data.length) {
    throw new Error('No customer records available to export.');
  }

  const headers = Object.keys(data[0]);
  
  // Build CSV lines with proper quote escaping
  const csvRows = [];
  
  // Header row
  csvRows.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','));
  
  // Data rows
  data.forEach((row) => {
    const values = headers.map((header) => {
      const val = row[header] ?? '';
      const strVal = String(val).replace(/"/g, '""');
      return `"${strVal}"`;
    });
    csvRows.push(values.join(','));
  });

  // Include UTF-8 BOM \uFEFF for Excel compatibility
  const csvContent = '\uFEFF' + csvRows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const filename = `starx-labs-customers-${getFormattedDate()}.csv`;
  
  triggerDownload(blob, filename);
}

/**
 * 2. Export Customers as Excel (.xlsx)
 */
export function exportCustomersToExcel(customers = []) {
  const data = prepareCustomerExportData(customers);
  if (!data.length) {
    throw new Error('No customer records available to export.');
  }

  const worksheet = XLSX.utils.json_to_sheet(data);

  // Set explicit column widths for readability
  worksheet['!cols'] = [
    { wch: 36 }, // Customer ID
    { wch: 24 }, // Full Name
    { wch: 32 }, // Email Address
    { wch: 16 }, // Phone Number
    { wch: 12 }, // Role
    { wch: 16 }, // Member Since
    { wch: 14 }, // Total Orders
    { wch: 18 }, // Total Spent
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');

  const filename = `starx-labs-customers-${getFormattedDate()}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

/**
 * 3. Export Customers as PDF (.pdf)
 */
export function exportCustomersToPDF(customers = []) {
  const data = prepareCustomerExportData(customers);
  if (!data.length) {
    throw new Error('No customer records available to export.');
  }

  // Create landscape PDF for optimal table width fitting
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(23, 35, 48); // #172330
  doc.text('STARX LABS', 14, 16);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(111, 118, 88); // #6F7658
  doc.text('CUSTOMER DIRECTORY REPORT', 14, 23);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(107, 114, 128); // #6B7280
  doc.text(`Export Date: ${formattedDate}  •  Total Records: ${data.length}`, 14, 29);

  // Table Columns & Rows
  const headers = [['Customer ID', 'Full Name', 'Email Address', 'Phone', 'Role', 'Member Since', 'Orders', 'Total Spent']];
  const tableRows = data.map((row) => [
    row['Customer ID'],
    row['Full Name'],
    row['Email Address'],
    row['Phone Number'],
    row['Role'],
    row['Member Since'],
    row['Total Orders'],
    row['Total Spent (INR)'],
  ]);

  // autoTable generation
  autoTable(doc, {
    startY: 34,
    head: headers,
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [23, 35, 48], // #172330
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left',
    },
    bodyStyles: {
      textColor: [31, 41, 51], // #1F2933
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [247, 247, 244], // #F7F7F4
    },
    columnStyles: {
      0: { cellWidth: 55, font: 'courier' }, // Customer ID
      1: { cellWidth: 40 }, // Name
      2: { cellWidth: 55 }, // Email
      3: { cellWidth: 30 }, // Phone
      4: { cellWidth: 20 }, // Role
      5: { cellWidth: 25 }, // Member Since
      6: { cellWidth: 18, halign: 'center' }, // Orders
      7: { cellWidth: 25, halign: 'right' }, // Total Spent
    },
    didDrawPage: (dataArg) => {
      // Footer page numbering
      const totalPages = doc.internal.getNumberOfPages();
      const currentPage = dataArg.pageNumber;
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(156, 163, 175);
      doc.text(
        `STARX LABS Confidential Admin Report  |  Page ${currentPage} of ${totalPages}`,
        dataArg.settings.margin.left,
        doc.internal.pageSize.height - 8
      );
    },
  });

  const filename = `starx-labs-customers-${getFormattedDate()}.pdf`;
  doc.save(filename);
}
