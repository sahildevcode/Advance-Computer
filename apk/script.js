let currentDocType = document.body.getAttribute('data-doc-type') || 'Invoice';
let storageKey = `advance_computer_db_${currentDocType.toLowerCase()}`;
let currentPreviewBill = null;

window.addEventListener('DOMContentLoaded', () => {
    resetForm();
});

// Auto Generate Numbering starting from 1001 with Prefix
function generateNextNumber() {
    let savedDocs = JSON.parse(localStorage.getItem(storageKey)) || [];
    let prefix = currentDocType === 'Quotation' ? 'Q-' : currentDocType === 'Receipt' ? 'R-' : '';
    
    if (savedDocs.length === 0) {
        document.getElementById('invoice-num').value = prefix + '1001';
    } else {
        let maxNum = 1000;
        savedDocs.forEach(doc => {
            let numOnly = parseInt(doc.invoiceNum.replace(/\D/g, ''));
            if (!isNaN(numOnly) && numOnly > maxNum) {
                maxNum = numOnly;
            }
        });
        document.getElementById('invoice-num').value = prefix + (maxNum + 1);
    }
}

// Clear Form for New Bill
function resetForm() {
    document.getElementById('cust-name').value = '';
    document.getElementById('cust-phone').value = '';
    document.getElementById('cust-address').value = '';
    document.getElementById('payment-mode').selectedIndex = 0;
    document.getElementById('bill-date').value = new Date().toISOString().substring(0, 10);

    // Reset Item Table to 1 blank row
    const tbody = document.getElementById("bill-table").getElementsByTagName('tbody')[0];
    tbody.innerHTML = `
        <tr>
            <td><input type="text" class="input-field item-desc" placeholder="Item / Service Description"></td>
            <td><input type="number" class="input-field item-qty" value="1" min="0" style="text-align: right;" oninput="calculateTotal()"></td>
            <td><input type="number" class="input-field item-price" value="0" min="0" step="0.01" style="text-align: right;" oninput="calculateTotal()"></td>
            <td class="item-total-val">0.00</td>
            <td class="delete-col" style="text-align: center;"><button class="btn btn-delete" onclick="deleteRow(this)">✕</button></td>
        </tr>
    `;
    
    calculateTotal();
    generateNextNumber(); // Auto Increment Invoice Number
}

function addRow() {
    const tableBody = document.getElementById("bill-table").getElementsByTagName('tbody')[0];
    const newRow = tableBody.insertRow();
    newRow.innerHTML = `
        <td><input type="text" class="input-field item-desc" placeholder="Description"></td>
        <td><input type="number" class="input-field item-qty" value="1" min="0" style="text-align: right;" oninput="calculateTotal()"></td>
        <td><input type="number" class="input-field item-price" value="0" min="0" step="0.01" style="text-align: right;" oninput="calculateTotal()"></td>
        <td class="item-total-val">0.00</td>
        <td class="delete-col" style="text-align: center;"><button class="btn btn-delete" onclick="deleteRow(this)">✕</button></td>
    `;
    calculateTotal();
}

function deleteRow(button) {
    const row = button.parentNode.parentNode;
    const tbody = row.parentNode;
    if (tbody.rows.length > 1) {
        row.parentNode.removeChild(row);
        calculateTotal();
    } else {
        alert("At least one line item is required!");
    }
}

// Subtotal + 9% CGST + 9% SGST Calculation
function calculateTotal() {
    const rows = document.querySelectorAll("#bill-table tbody tr");
    let subtotal = 0;

    rows.forEach(row => {
        const qty = parseFloat(row.querySelector(".item-qty").value) || 0;
        const price = parseFloat(row.querySelector(".item-price").value) || 0;
        const total = qty * price;
        row.querySelector(".item-total-val").innerText = total.toFixed(2);
        subtotal += total;
    });

    const cgst = subtotal * 0.09;
    const sgst = subtotal * 0.09;
    const grandTotal = subtotal + cgst + sgst;

    if (document.getElementById("sub-total")) {
        document.getElementById("sub-total").innerText = subtotal.toFixed(2);
    }
    if (document.getElementById("cgst-amt")) {
        document.getElementById("cgst-amt").innerText = cgst.toFixed(2);
    }
    if (document.getElementById("sgst-amt")) {
        document.getElementById("sgst-amt").innerText = sgst.toFixed(2);
    }
    document.getElementById("grand-total").innerText = grandTotal.toFixed(2);
}

function saveDocument() {
    const tableRows = document.querySelectorAll("#bill-table tbody tr");
    const items = [];

    tableRows.forEach(row => {
        const desc = row.querySelector(".item-desc").value;
        const qty = row.querySelector(".item-qty").value;
        const price = row.querySelector(".item-price").value;
        const total = row.querySelector(".item-total-val").innerText;
        if (desc.trim() !== "") items.push({ desc, qty, price, total });
    });

    if (items.length === 0) {
        alert("Kripya kam se kam ek item enter karein!");
        return;
    }

    const subtotal = parseFloat(document.getElementById("sub-total")?.innerText || 0);
    const cgst = parseFloat(document.getElementById("cgst-amt")?.innerText || 0);
    const sgst = parseFloat(document.getElementById("sgst-amt")?.innerText || 0);
    const grandTotal = document.getElementById("grand-total").innerText;

    const docData = {
        docType: currentDocType,
        invoiceNum: document.getElementById('invoice-num').value.trim(),
        date: document.getElementById('bill-date').value,
        customerName: document.getElementById('cust-name').value.trim(),
        customerPhone: document.getElementById('cust-phone').value.trim(),
        customerAddress: document.getElementById('cust-address').value.trim(),
        paymentMode: document.getElementById('payment-mode').value,
        subtotal: subtotal.toFixed(2),
        cgst: cgst.toFixed(2),
        sgst: sgst.toFixed(2),
        grandTotal: grandTotal,
        items: items
    };

    let savedDocs = JSON.parse(localStorage.getItem(storageKey)) || [];
    const index = savedDocs.findIndex(d => d.invoiceNum === docData.invoiceNum);
    
    if (index !== -1) {
        savedDocs[index] = docData;
    } else {
        savedDocs.push(docData);
    }

    localStorage.setItem(storageKey, JSON.stringify(savedDocs));
    alert(`${currentDocType} #${docData.invoiceNum} Successfully Saved!`);
    
    resetForm();
}

function handleSearch() {
    const query = document.getElementById('search-input').value.toLowerCase().trim();
    const dropdown = document.getElementById('search-results-dropdown');
    const savedDocs = JSON.parse(localStorage.getItem(storageKey)) || [];

    if (!query) {
        dropdown.style.display = 'none';
        return;
    }

    const filtered = savedDocs.filter(d => 
        d.customerName.toLowerCase().includes(query) ||
        d.invoiceNum.toLowerCase().includes(query) ||
        d.customerPhone.includes(query)
    );

    if (filtered.length === 0) {
        dropdown.innerHTML = '<div class="dropdown-item" style="color:#999;">No records found</div>';
    } else {
        dropdown.innerHTML = filtered.map(d => `
            <div class="dropdown-item" onclick="previewBill('${d.invoiceNum}')">
                <strong>#${d.invoiceNum}</strong> - ${d.customerName || 'N/A'} (₹${d.grandTotal}) <span style="font-size:8pt; color:#666;">[${d.date}]</span>
            </div>
        `).join('');
    }
    dropdown.style.display = 'block';
}

function previewBill(invoiceNum) {
    const savedDocs = JSON.parse(localStorage.getItem(storageKey)) || [];
    const doc = savedDocs.find(d => d.invoiceNum === invoiceNum);
    if (!doc) return;

    currentPreviewBill = doc;

    let itemsHtml = doc.items.map(it => `
        <tr>
            <td style="padding:6px; border-bottom:1px solid #ddd;">${it.desc}</td>
            <td style="padding:6px; border-bottom:1px solid #ddd; text-align:right;">${it.qty}</td>
            <td style="padding:6px; border-bottom:1px solid #ddd; text-align:right;">₹${it.price}</td>
            <td style="padding:6px; border-bottom:1px solid #ddd; text-align:right;">₹${it.total}</td>
        </tr>
    `).join('');

    const subtotal = doc.subtotal || doc.grandTotal;
    const cgst = doc.cgst || (subtotal * 0.09).toFixed(2);
    const sgst = doc.sgst || (subtotal * 0.09).toFixed(2);

    document.getElementById('preview-bill-render').innerHTML = `
        <div style="padding: 20px; border: 1px solid #ccc; background:#fff;" id="printable-preview-area">
            <div style="display:flex; justify-content:space-between; border-bottom:2px solid #0056b3; padding-bottom:10px;">
                <div>
                    <h2 style="margin:0; color:#0056b3; font-size: 18pt;">ADVANCE COMPUTER</h2>
                    <p style="margin:2px 0; font-size:9pt; font-weight:bold; color:#444;">Complete IT Solutions</p>
                    <p style="margin:2px 0; font-size:8.5pt; color:#555;">📍 Near Fubbara Chowk, In Front of Balaji Sweets, Above Punjab Hotel</p>
                    <p style="margin:2px 0; font-size:8.5pt; color:#555;">✉️ irfan7691@gmail.com | 📞 9179750833, 9713728214</p>
                </div>
                <div style="text-align:right;">
                    <h3 style="margin:0; color:#0056b3;">${doc.docType.toUpperCase()}</h3>
                    <p style="margin:4px 0 0 0; font-weight:bold; font-size:11pt;">#${doc.invoiceNum}</p>
                </div>
            </div>

            <div style="margin:15px 0; font-size:9.5pt; display:flex; justify-content:space-between; background:#f8fafc; padding:10px; border-radius:4px;">
                <div>
                    <strong>Customer Name:</strong> ${doc.customerName || 'N/A'}<br>
                    <strong>Phone:</strong> ${doc.customerPhone || 'N/A'}<br>
                    <strong>Address:</strong> ${doc.customerAddress || 'N/A'}
                </div>
                <div style="text-align:right;">
                    <strong>Date:</strong> ${doc.date}<br>
                    <strong>Payment Mode / Validity:</strong> ${doc.paymentMode}
                </div>
            </div>

            <table style="width:100%; border-collapse:collapse; font-size:9pt; margin-bottom:15px;">
                <thead>
                    <tr style="background:#0056b3; color:#fff;">
                        <th style="padding:6px; text-align:left;">Item / Particulars</th>
                        <th style="padding:6px; text-align:right;">Qty</th>
                        <th style="padding:6px; text-align:right;">Price</th>
                        <th style="padding:6px; text-align:right;">Total</th>
                    </tr>
                </thead>
                <tbody>${itemsHtml}</tbody>
            </table>

            <div style="display:flex; justify-content:space-between; align-items:flex-end;">
                <p style="font-size:8pt; color:#666; margin:0;">
                    * Subject to Jurisdiction of Chhatarpur Court.<br>
                    * Warranty claims require presentation of original invoice.
                </p>
                <div style="text-align:right; font-size:9.5pt; line-height:1.6;">
                    <div>Subtotal: ₹${subtotal}</div>
                    <div>CGST (9%): ₹${cgst}</div>
                    <div>SGST (9%): ₹${sgst}</div>
                    <div style="font-size:13pt; font-weight:bold; color:#0056b3; margin-top:4px;">Grand Total: ₹${doc.grandTotal}</div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('search-results-dropdown').style.display = 'none';
    closeHistoryModal();
    document.getElementById('preview-modal').style.display = 'flex';
}

function closePreviewModal() { document.getElementById('preview-modal').style.display = 'none'; }

function printPreviewBill() {
    const printContents = document.getElementById('printable-preview-area').innerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
}

function openBillInEditor() {
    if (!currentPreviewBill) return;
    const doc = currentPreviewBill;

    document.getElementById('invoice-num').value = doc.invoiceNum;
    document.getElementById('bill-date').value = doc.date;
    document.getElementById('cust-name').value = doc.customerName;
    document.getElementById('cust-phone').value = doc.customerPhone;
    document.getElementById('cust-address').value = doc.customerAddress;
    document.getElementById('payment-mode').value = doc.paymentMode;

    const tbody = document.getElementById("bill-table").getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';

    doc.items.forEach(item => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td><input type="text" class="input-field item-desc" value="${item.desc}"></td>
            <td><input type="number" class="input-field item-qty" value="${item.qty}" min="0" style="text-align: right;" oninput="calculateTotal()"></td>
            <td><input type="number" class="input-field item-price" value="${item.price}" min="0" step="0.01" style="text-align: right;" oninput="calculateTotal()"></td>
            <td class="item-total-val">${item.total}</td>
            <td class="delete-col" style="text-align: center;"><button class="btn btn-delete" onclick="deleteRow(this)">✕</button></td>
        `;
    });

    calculateTotal();
    closePreviewModal();
}

function showHistoryModal() {
    const savedDocs = JSON.parse(localStorage.getItem(storageKey)) || [];
    const tbody = document.getElementById('history-table-body');
    
    if (savedDocs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No saved ${currentDocType}s found.</td></tr>`;
    } else {
        tbody.innerHTML = savedDocs.map(d => `
            <tr>
                <td>${d.date}</td>
                <td><strong>#${d.invoiceNum}</strong></td>
                <td>${d.customerName || '-'}</td>
                <td>₹${d.grandTotal}</td>
                <td>
                    <button class="btn btn-add" style="padding:4px 8px; font-size:8pt;" onclick="previewBill('${d.invoiceNum}')">👁️ View</button>
                    <button class="btn btn-delete" style="padding:4px 8px; font-size:8pt;" onclick="deleteDoc('${d.invoiceNum}')">✕</button>
                </td>
            </tr>
        `).join('');
    }
    document.getElementById('history-modal').style.display = 'flex';
}

function closeHistoryModal() { document.getElementById('history-modal').style.display = 'none'; }

function deleteDoc(invoiceNum) {
    if (confirm(`Delete #${invoiceNum}?`)) {
        let savedDocs = JSON.parse(localStorage.getItem(storageKey)) || [];
        savedDocs = savedDocs.filter(d => d.invoiceNum !== invoiceNum);
        localStorage.setItem(storageKey, JSON.stringify(savedDocs));
        showHistoryModal();
    }
}

function downloadPDF() {
    const element = document.getElementById('invoice-to-print');
    const invoiceNum = document.getElementById('invoice-num').value;
    const opt = {
        margin: [5, 5, 5, 5],
        filename: `${currentDocType}_${invoiceNum}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    document.body.classList.add('printing-pdf');
    html2pdf().set(opt).from(element).save().then(() => {
        document.body.classList.remove('printing-pdf');
    });
}