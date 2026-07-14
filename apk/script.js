// ====== GSAP PREMIUM TIMELINE ANIMATION ======
window.addEventListener('DOMContentLoaded', () => {
    // Default Date Set
    document.getElementById('bill-date').value = new Date().toISOString().substring(0, 10);
    // Automatic Invoice ID generation
    document.getElementById('invoice-num').value = 'AC-' + Math.floor(100000 + Math.random() * 900000);

    // Create GSAP Timeline
    const tl = gsap.timeline();

    // 1. Text fades in and moves slightly up
    tl.to(".animate-text", { opacity: 1, y: -10, duration: 0.8, ease: "power2.out" })
      // 2. Subtitle pops up
      .to(".animate-subtext", { opacity: 1, y: -5, duration: 0.6, ease: "power2.out" }, "-=0.3")
      // 3. Loading container shows up
      .to(".loading-bar-container", { opacity: 1, duration: 0.4 })
      // 4. Loading indicator progress simulation
      .to(".loading-bar", { width: "100%", duration: 1.5, ease: "power1.inOut" })
      // 5. Loading screen zooms out and disappears smoothly
      .to("#animation-screen", { opacity: 0, scale: 1.1, duration: 0.6, ease: "power2.inOut" })
      // Hide the loader from pointer events
      .set("#animation-screen", { display: "none" })
      // 6. Reveal the main Invoice web app with a crisp drop effect
      .set(".app-container", { visibility: "visible" })
      .from(".invoice-box", { opacity: 0, y: 30, duration: 0.8, ease: "back.out(1.7)" }, "-=0.2");
});


// ====== INVOICE APPLICATION OPERATIONS ======

function addRow() {
    const tableBody = document.getElementById("bill-table").getElementsByTagName('tbody')[0];
    const newRow = tableBody.insertRow();
    newRow.innerHTML = `
        <td><input type="text" class="input-field item-desc" placeholder="Enter Item Description"></td>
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
        alert("Bill me kam se kam ek product ka hona zaroori hai!");
    }
}

function calculateTotal() {
    const rows = document.querySelectorAll("#bill-table tbody tr");
    let grandTotal = 0;

    rows.forEach(row => {
        const qty = parseFloat(row.querySelector(".item-qty").value) || 0;
        const price = parseFloat(row.querySelector(".item-price").value) || 0;
        const total = qty * price;
        
        row.querySelector(".item-total-val").innerText = total.toFixed(2);
        grandTotal += total;
    });

    document.getElementById("grand-total").innerText = grandTotal.toFixed(2);
}

function saveInvoice() {
    const invoiceData = {
        invoiceNum: document.getElementById('invoice-num').value,
        date: document.getElementById('bill-date').value,
        customerName: document.getElementById('cust-name').value,
        customerPhone: document.getElementById('cust-phone').value,
        customerAddress: document.getElementById('cust-address').value,
        paymentMode: document.getElementById('payment-mode').value,
        totalAmount: document.getElementById('grand-total').innerText
    };
    
    // LocalStorage management
    let savedInvoices = JSON.parse(localStorage.getItem('advance_computer_db')) || [];
    savedInvoices.push(invoiceData);
    localStorage.setItem('advance_computer_db', JSON.stringify(savedInvoices));
    
    alert("Invoice successfully browser storage me save ho gaya! Invoice No: " + invoiceData.invoiceNum);
}

// ====== AUTOMATIC PDF DOWNLOAD FUNCTION ======
function downloadPDF() {
    const element = document.getElementById('invoice-to-print');
    const invoiceNum = document.getElementById('invoice-num').value || 'Invoice';

    // PDF configuration options
    const opt = {
        margin:       10,
        filename:     `${invoiceNum}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Download start hone se pehle design print format me convert karne ke liye inline class toggle
    document.body.classList.add('printing-pdf');

    html2pdf().set(opt).from(element).save().then(() => {
        // Download hone ke baad wapas normal UI setup restore karne ke liye
        document.body.classList.remove('printing-pdf');
    });
}