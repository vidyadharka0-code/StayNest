import PDFDocument from "pdfkit";

export interface ReceiptData {
  paymentId: number;
  receiptNumber: string;
  propertyName: string;
  propertyAddress: string;
  memberName: string;
  memberPhone: string;
  roomNumber: string;
  bedCode: string;
  billingPeriod: string;
  totalRentDue: number;
  paymentAmount: number;
  paymentMethod: string;
  transactionReference: string | null;
  paymentDate: string;
  amountPaidSoFar: number;
  remainingBalance: number;
  rentStatus: string;
  isReversed: boolean;
  reversedAt: string | null;
  reversalReason: string | null;
  recordedByUserName: string;
  generatedAt: string;
}

export function formatInr(amount: number): string {
  return `INR ${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function generatePaymentReceiptPdf(data: ReceiptData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 45 });
      const chunks: Buffer[] = [];

      doc.on("data", (chunk) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err) => reject(err));

      // Header Banner
      doc.rect(45, 45, 505, 75).fill("#1E293B");

      doc.fillColor("#FFFFFF").fontSize(20).font("Helvetica-Bold");
      doc.text("StayNest", 65, 60);

      doc.fontSize(10).font("Helvetica");
      doc.text("Single-Property PG Management & Operations", 65, 85);
      doc.text(`${data.propertyName} · Bengaluru, Karnataka`, 65, 98);

      doc.fontSize(16).font("Helvetica-Bold").fillColor("#38BDF8");
      doc.text("PAYMENT RECEIPT", 360, 65, { align: "right", width: 175 });

      doc.fontSize(10).font("Helvetica").fillColor("#94A3B8");
      doc.text(`Receipt #: ${data.receiptNumber}`, 360, 88, { align: "right", width: 175 });
      doc.text(`Date: ${data.paymentDate}`, 360, 100, { align: "right", width: 175 });

      // Watermark if REVERSED
      if (data.isReversed) {
        doc.save();
        doc.rotate(-30, { origin: [300, 400] });
        doc.fontSize(55).font("Helvetica-Bold").fillColor("#EF4444", 0.18);
        doc.text("REVERSED / CANCELLED", 50, 380, { align: "center", width: 500 });
        doc.restore();
      }

      // Reversal notice banner
      let currentY = 135;
      if (data.isReversed) {
        doc.rect(45, currentY, 505, 36).fill("#FEE2E2");
        doc.fillColor("#B91C1C").fontSize(10).font("Helvetica-Bold");
        doc.text(`STATUS: PAYMENT REVERSED ON ${data.reversedAt || "N/A"}`, 60, currentY + 8);
        doc.font("Helvetica").fontSize(9);
        doc.text(`Reason: ${data.reversalReason || "Unspecified"}`, 60, currentY + 21);
        currentY += 46;
      }

      // Member & Room Summary Grid
      doc.rect(45, currentY, 245, 100).strokeColor("#CBD5E1").stroke();
      doc.rect(305, currentY, 245, 100).strokeColor("#CBD5E1").stroke();

      // Tenant details (Left box)
      doc.fillColor("#0F172A").fontSize(11).font("Helvetica-Bold");
      doc.text("TENANT DETAILS", 55, currentY + 10);
      doc.fontSize(10).font("Helvetica").fillColor("#334155");
      doc.text(`Name: ${data.memberName}`, 55, currentY + 30);
      doc.text(`Phone: ${data.memberPhone}`, 55, currentY + 48);
      doc.text(`Room: ${data.roomNumber} (Bed: ${data.bedCode})`, 55, currentY + 66);

      // Billing details (Right box)
      doc.fillColor("#0F172A").fontSize(11).font("Helvetica-Bold");
      doc.text("BILLING CONTEXT", 315, currentY + 10);
      doc.fontSize(10).font("Helvetica").fillColor("#334155");
      doc.text(`Billing Period: ${data.billingPeriod}`, 315, currentY + 30);
      doc.text(`Payment ID: ${data.paymentId}`, 315, currentY + 48);
      doc.text(`Recorded By: ${data.recordedByUserName}`, 315, currentY + 66);

      currentY += 115;

      // Payment Details Table
      doc.rect(45, currentY, 505, 25).fill("#F1F5F9");
      doc.fillColor("#0F172A").fontSize(10).font("Helvetica-Bold");
      doc.text("DESCRIPTION", 55, currentY + 8);
      doc.text("DETAILS / METHOD", 260, currentY + 8);
      doc.text("AMOUNT", 450, currentY + 8, { align: "right", width: 90 });

      currentY += 25;

      // Line 1: Payment Method & Reference
      doc.rect(45, currentY, 505, 30).strokeColor("#E2E8F0").stroke();
      doc.fillColor("#334155").fontSize(10).font("Helvetica");
      doc.text(`Monthly Rent Payment (${data.billingPeriod})`, 55, currentY + 10);
      const refText = data.transactionReference ? `[Ref: ${data.transactionReference}]` : "";
      doc.text(`${data.paymentMethod} ${refText}`, 260, currentY + 10);
      doc.font("Helvetica-Bold").text(formatInr(data.paymentAmount), 450, currentY + 10, {
        align: "right",
        width: 90,
      });

      currentY += 40;

      // Financial Calculation Summary Box (Right aligned)
      const boxX = 305;
      const boxW = 245;
      doc.rect(boxX, currentY, boxW, 110).strokeColor("#CBD5E1").stroke();

      doc.fillColor("#475569").fontSize(10).font("Helvetica");
      doc.text("Total Rent Due:", boxX + 15, currentY + 12);
      doc.text(formatInr(data.totalRentDue), boxX + 130, currentY + 12, { align: "right", width: 95 });

      doc.text("Payment Amount:", boxX + 15, currentY + 32);
      doc.text(formatInr(data.paymentAmount), boxX + 130, currentY + 32, { align: "right", width: 95 });

      doc.text("Total Paid To Date:", boxX + 15, currentY + 52);
      doc.text(formatInr(data.amountPaidSoFar), boxX + 130, currentY + 52, { align: "right", width: 95 });

      doc.rect(boxX + 10, currentY + 70, boxW - 20, 1).fill("#CBD5E1");

      doc.fillColor("#0F172A").fontSize(11).font("Helvetica-Bold");
      doc.text("Outstanding Balance:", boxX + 15, currentY + 82);
      doc.text(formatInr(data.remainingBalance), boxX + 130, currentY + 82, {
        align: "right",
        width: 95,
      });

      // Left Box: Rent Status Badge
      doc.rect(45, currentY, 245, 110).strokeColor("#CBD5E1").stroke();
      doc.fillColor("#0F172A").fontSize(11).font("Helvetica-Bold");
      doc.text("SETTLEMENT STATUS", 55, currentY + 12);

      const statusColor =
        data.rentStatus === "PAID"
          ? "#16A34A"
          : data.rentStatus === "PARTIALLY_PAID"
          ? "#D97706"
          : "#DC2626";

      doc.rect(55, currentY + 35, 140, 26).fill(statusColor);
      doc.fillColor("#FFFFFF").fontSize(11).font("Helvetica-Bold");
      doc.text(data.rentStatus, 60, currentY + 42, { width: 130, align: "center" });

      doc.fillColor("#64748B").fontSize(9).font("Helvetica");
      doc.text(
        data.rentStatus === "PAID"
          ? "Rent fully settled for this billing period."
          : `Balance ${formatInr(data.remainingBalance)} remains due.`,
        55,
        currentY + 72,
        { width: 220 }
      );

      currentY += 130;

      // Footer
      doc.rect(45, 750, 505, 1).fill("#CBD5E1");
      doc.fontSize(8).font("Helvetica").fillColor("#94A3B8");
      doc.text(
        "This is an electronically generated official receipt issued by StayNest PG Management System. No signature required.",
        45,
        760,
        { align: "center", width: 505 }
      );
      doc.text(`Generated at: ${data.generatedAt}`, 45, 772, { align: "center", width: 505 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
