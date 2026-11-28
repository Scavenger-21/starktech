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
 * Format item variants and customization summary cleanly for CSV export.
 */
function formatOrderItemVariants(item) {
  const parts = [];
  if (item?.selected_variants && typeof item.selected_variants === 'object') {
    for (const [k, v] of Object.entries(item.selected_variants)) {
      if (v) parts.push(`${k}: ${v}`);
    }
  }
  if (item?.customization_summary) {
    parts.push(String(item.customization_summary));
  }
  return parts.join(', ');
}

/**
 * Build one row per order (repeating customer info per order).
 * Customers with zero orders receive a single row with blank order columns.
 */
export function prepareCustomerOrderExportRows(customers = [], ordersByUserId = {}) {
  const rows = [];

  for (const c of customers) {
    const customerId = String(c.id ?? '');
    const customerName = String(c.full_name ?? '');
    const email = String(c.email ?? '');
    const phone = String(c.phone ?? '');
    const customerOrders = Array.isArray(ordersByUserId[customerId])
      ? ordersByUserId[customerId]
      : [];

    if (customerOrders.length === 0) {
      rows.push({
        'Customer ID': customerId,
        'Customer Name': customerName,
        'Email': email,
        'Phone Number': phone,
        'Order ID': '',
        'Order Number': '',
        'Order Date': '',
        'Product Names': '',
        'Product Quantities': '',
        'Product Variants / Customizations': '',
        'Subtotal': '',
        'Total Amount': '',
        'Payment Status': '',
        'Order Status': '',
      });
      continue;
    }

    for (const order of customerOrders) {
      const items = Array.isArray(order.order_items) ? order.order_items : [];
      const orderDateObj = order.created_at ? new Date(order.created_at) : null;
      const orderDate =
        orderDateObj && !isNaN(orderDateObj)
          ? orderDateObj.toISOString().split('T')[0]
          : '';

      const productNames = items.map((it) => String(it.product_name ?? '')).join('; ');
      const productQuantities = items.map((it) => String(it.quantity ?? '')).join('; ');
      const productVariants = items
        .map((it) => {
          const meta = formatOrderItemVariants(it);
          return meta ? `${it.product_name ?? 'Item'}: ${meta}` : '';
        })
        .filter(Boolean)
        .join('; ');

      rows.push({
        'Customer ID': customerId,
        'Customer Name': customerName,
        'Email': email,
        'Phone Number': phone,
        'Order ID': String(order.id ?? ''),
        'Order Number': String(order.order_number ?? ''),
        'Order Date': orderDate,
        'Product Names': productNames,
        'Product Quantities': productQuantities,
        'Product Variants / Customizations': productVariants,
        'Subtotal': order.subtotal != null ? String(Number(order.subtotal)) : '',
        'Total Amount': order.total_amount != null ? String(Number(order.total_amount)) : '',
        'Payment Status': String(order.payment_status ?? ''),
        'Order Status': String(order.status ?? ''),
      });
    }
  }

  return rows;
}

/**
 * Generate RFC-4180 compliant UTF-8 CSV string for customers and their orders.
 */
export function generateCustomersCSVString(customers = [], ordersByUserId = {}) {
  const rows = prepareCustomerOrderExportRows(customers, ordersByUserId);
  if (!rows.length) {
    throw new Error('No customer records available to export.');
  }

  const headers = Object.keys(rows[0]);
  const csvRows = [headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(',')];

  for (const row of rows) {
    const values = headers.map((header) => {
      const val = row[header] ?? '';
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    csvRows.push(values.join(','));
  }

  return '\uFEFF' + csvRows.join('\r\n');
}

/**
 * 1. Export Customers & Orders as CSV
 */
export function exportCustomersToCSV(customers = [], ordersByUserId = {}) {
  const csvContent = generateCustomersCSVString(customers, ordersByUserId);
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
