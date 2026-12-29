var pricing = require('./pricing');

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function round2(n) {
  return Math.round((Number(n) + 1e-9) * 100) / 100;
}

// Ticket 1: an invoice must show exactly what the customer was billed.
// Do not recompute totals here with separate (divergent) rules for HSN
// GST slabs, coupons and rounding; delegate to pricing.computeTotals,
// the same calculation used at checkout. That applies the discount
// (including coupon caps/minimums/active checks) before tax, taxes each
// line at its HSN slab on its discounted share, and splits GST into
// CGST/SGST with the same rounding as the billed total.
exports.computeInvoiceFigures = function (order) {
  var items = order.items || [];
  var totals = pricing.computeTotals(items, order.coupon);
  var lineRows = items.map(function (it, i) {
    var line = totals.lines[i] || {};
    return {
      name: it.name,
      sku: it.sku || '-',
      hsn: it.hsn || '-',
      qty: it.qty,
      price: it.price,
      gstPercent: line.gstPercent,
      line: round2(line.gross),
      lineTax: round2(line.tax)
    };
  });
  return {
    subtotal: totals.subtotal,
    discount: totals.discount,
    taxable: totals.taxable,
    tax: totals.tax,
    cgst: totals.cgst,
    sgst: totals.sgst,
    total: totals.total,
    rows: lineRows
  };
};

exports.render = function (order) {
  var calc = exports.computeInvoiceFigures(order);
  var rowsHtml = '';
  calc.rows.forEach(function (r) {
    rowsHtml += '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.sku) + '</td><td>' + esc(r.hsn) +
      '</td><td>' + r.qty + '</td><td>Rs. ' + r.price + '</td><td>' + r.gstPercent +
      '%</td><td>Rs. ' + r.line.toFixed(2) + '</td><td>Rs. ' + r.lineTax.toFixed(2) + '</td></tr>';
  });

  return '<!doctype html><html><head><title>Tax Invoice ' + esc(order.id) + '</title></head><body>' +
    '<h1>ShopLedger - Tax Invoice</h1>' +
    '<p>Invoice: ' + esc(order.id) + '<br>Customer: ' + esc(order.customer) +
    '<br>Date: ' + esc(order.date) + '</p>' +
    '<table border="1" cellspacing="0" cellpadding="6">' +
    '<tr><th>Item</th><th>SKU</th><th>HSN</th><th>Qty</th><th>Price</th><th>GST</th><th>Amount</th><th>GST Amt</th></tr>' +
    rowsHtml + '</table>' +
    '<p>Subtotal: Rs. ' + calc.subtotal.toFixed(2) + '<br>' +
    'Discount: Rs. ' + calc.discount.toFixed(2) + '<br>' +
    'CGST: Rs. ' + calc.cgst.toFixed(2) + '<br>' +
    'SGST: Rs. ' + calc.sgst.toFixed(2) + '<br>' +
    '<b>Total: Rs. ' + calc.total.toFixed(2) + '</b></p>' +
    '</body></html>';
};
