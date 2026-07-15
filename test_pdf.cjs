const { jsPDF } = require("jspdf");
require("jspdf-autotable");
const doc = new jsPDF();
doc.text("Hello", 10, 10);
doc.autoTable({ head: [["A"]], body: [["B"]] });
console.log("Success");
