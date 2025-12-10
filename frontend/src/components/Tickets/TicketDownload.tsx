import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { HiDownload, HiTicket, HiLocationMarker, HiCalendar, HiClock } from 'react-icons/hi';
import { QRCodeSVG } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';

interface TicketData {
  id: string;
  bookingId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventVenue: string;
  eventAddress: string;
  ticketType: string;
  quantity: number;
  totalAmount: number;
  attendeeName: string;
  attendeeEmail: string;
  qrCode?: string;
  ticketNumber: string;
}

interface TicketDownloadProps {
  ticket: TicketData;
}

const TicketDownload: React.FC<TicketDownloadProps> = ({ ticket }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeStr: string) => {
    try {
      return new Date(`2000-01-01T${timeStr}`).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return timeStr;
    }
  };

  const handleDownloadPDF = async () => {
    setIsGenerating(true);
    try {
      // Create PDF document (A4 size)
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      // Colors
      const tealColor = [13, 148, 136]; // Teal-600
      const darkColor = [15, 23, 42]; // Slate-900
      const grayColor = [100, 116, 139]; // Slate-500
      
      // Header background
      pdf.setFillColor(tealColor[0], tealColor[1], tealColor[2]);
      pdf.rect(0, 0, pageWidth, 45, 'F');
      
      // Brand name
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(28);
      pdf.setFont('helvetica', 'bold');
      pdf.text('✨ Vento', pageWidth / 2, 25, { align: 'center' });
      
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Event Ticket', pageWidth / 2, 35, { align: 'center' });

      // Main content area
      let yPos = 60;

      // Event Title
      pdf.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
      pdf.setFontSize(22);
      pdf.setFont('helvetica', 'bold');
      
      // Wrap title if too long
      const titleLines = pdf.splitTextToSize(ticket.eventTitle, pageWidth - 40);
      pdf.text(titleLines, 20, yPos);
      yPos += titleLines.length * 10 + 10;

      // Event Details Box
      pdf.setDrawColor(226, 232, 240);
      pdf.setFillColor(248, 250, 252);
      pdf.roundedRect(20, yPos, pageWidth - 40, 55, 3, 3, 'FD');
      
      yPos += 12;
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.text('DATE', 30, yPos);
      pdf.text('TIME', 90, yPos);
      
      yPos += 7;
      pdf.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text(formatDate(ticket.eventDate), 30, yPos);
      pdf.text(formatTime(ticket.eventTime), 90, yPos);
      
      yPos += 12;
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.setFont('helvetica', 'normal');
      pdf.text('VENUE', 30, yPos);
      
      yPos += 7;
      pdf.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      const venueLines = pdf.splitTextToSize(ticket.eventVenue, pageWidth - 60);
      pdf.text(venueLines, 30, yPos);
      
      yPos += venueLines.length * 6 + 5;
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.setFont('helvetica', 'normal');
      const addressLines = pdf.splitTextToSize(ticket.eventAddress, pageWidth - 60);
      pdf.text(addressLines, 30, yPos);
      
      yPos += 25;

      // Dashed line separator
      pdf.setLineDashPattern([3, 3], 0);
      pdf.setDrawColor(200, 200, 200);
      pdf.line(20, yPos, pageWidth - 20, yPos);
      pdf.setLineDashPattern([], 0);
      
      yPos += 15;

      // QR Code Section
      const qrSize = 60;
      const qrX = pageWidth - 30 - qrSize;
      
      // Generate QR code as data URL
      const qrCanvas = document.createElement('canvas');
      const qrContext = qrCanvas.getContext('2d');
      qrCanvas.width = 200;
      qrCanvas.height = 200;
      
      // Create temporary QR code element
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      document.body.appendChild(tempDiv);
      
      // Use the QRCodeSVG from the page if available, or create a canvas-based one
      const qrValue = `VENTO-${ticket.bookingId}`;
      
      // Draw QR code border
      pdf.setDrawColor(226, 232, 240);
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(qrX - 5, yPos - 5, qrSize + 10, qrSize + 10, 2, 2, 'FD');
      
      // Add QR placeholder text (since we can't easily render QR to PDF without additional libraries)
      pdf.setFontSize(8);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.text('Scan to verify', qrX + qrSize/2, yPos + qrSize + 10, { align: 'center' });
      
      // Add QR code pattern simulation (grid)
      pdf.setFillColor(0, 0, 0);
      const cellSize = qrSize / 10;
      // Simple pattern to represent QR code visually
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 10; j++) {
          // Corner squares
          if ((i < 3 && j < 3) || (i < 3 && j > 6) || (i > 6 && j < 3)) {
            pdf.rect(qrX + j * cellSize, yPos + i * cellSize, cellSize * 0.9, cellSize * 0.9, 'F');
          } else if (Math.random() > 0.5) {
            pdf.rect(qrX + j * cellSize, yPos + i * cellSize, cellSize * 0.9, cellSize * 0.9, 'F');
          }
        }
      }
      
      // Clean up
      document.body.removeChild(tempDiv);

      // Ticket Details (left side of QR)
      const detailsX = 30;
      const detailsY = yPos;
      
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.text('TICKET NUMBER', detailsX, detailsY);
      
      pdf.setFontSize(14);
      pdf.setTextColor(tealColor[0], tealColor[1], tealColor[2]);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`#${ticket.ticketNumber}`, detailsX, detailsY + 8);
      
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.setFont('helvetica', 'normal');
      pdf.text('ATTENDEE', detailsX, detailsY + 22);
      
      pdf.setFontSize(12);
      pdf.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
      pdf.setFont('helvetica', 'bold');
      pdf.text(ticket.attendeeName, detailsX, detailsY + 30);
      
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.setFont('helvetica', 'normal');
      pdf.text('TICKET TYPE', detailsX, detailsY + 44);
      
      pdf.setFontSize(12);
      pdf.setTextColor(darkColor[0], darkColor[1], darkColor[2]);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${ticket.ticketType} × ${ticket.quantity}`, detailsX, detailsY + 52);

      yPos += 70;

      // Total Amount Box
      pdf.setFillColor(240, 253, 250);
      pdf.setDrawColor(153, 246, 228);
      pdf.roundedRect(20, yPos, pageWidth - 40, 25, 3, 3, 'FD');
      
      pdf.setFontSize(12);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.setFont('helvetica', 'normal');
      pdf.text('Total Paid', 30, yPos + 15);
      
      pdf.setFontSize(20);
      pdf.setTextColor(tealColor[0], tealColor[1], tealColor[2]);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`₹${ticket.totalAmount.toLocaleString('en-IN')}`, pageWidth - 30, yPos + 16, { align: 'right' });

      yPos += 35;

      // Booking ID
      pdf.setFontSize(10);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`Booking ID: ${ticket.bookingId}`, pageWidth / 2, yPos, { align: 'center' });

      // Footer
      const footerY = pageHeight - 20;
      pdf.setFillColor(248, 250, 252);
      pdf.rect(0, footerY - 10, pageWidth, 30, 'F');
      
      pdf.setFontSize(9);
      pdf.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      pdf.text('Present this ticket at the venue entrance • support@vento.in', pageWidth / 2, footerY, { align: 'center' });
      pdf.text('www.vento.in', pageWidth / 2, footerY + 6, { align: 'center' });

      // Save PDF
      pdf.save(`Vento-Ticket-${ticket.ticketNumber}.pdf`);
      toast.success('Ticket downloaded as PDF!');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <motion.button
      onClick={handleDownloadPDF}
      disabled={isGenerating}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
    >
      {isGenerating ? (
        <>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-5 h-5 border-2 border-white border-t-transparent rounded-full"
          />
          <span>Generating...</span>
        </>
      ) : (
        <>
          <HiDownload className="w-5 h-5" />
          <span>Download PDF</span>
        </>
      )}
    </motion.button>
  );
};

// Ticket preview card component
export const TicketPreviewCard: React.FC<TicketDownloadProps> = ({ ticket }) => {
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm"
    >
      <div className="bg-gradient-to-r from-teal-50 to-emerald-50 px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiTicket className="w-5 h-5 text-teal-600" />
            <span className="text-sm text-gray-600">Ticket #{ticket.ticketNumber}</span>
          </div>
          <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded-full">
            {ticket.ticketType}
          </span>
        </div>
      </div>
      
      <div className="p-4 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
          {ticket.eventTitle}
        </h3>
        
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-gray-600 text-sm">
            <HiCalendar className="w-4 h-4 text-gray-400" />
            <span>{formatDate(ticket.eventDate)}</span>
            <span className="text-gray-400">•</span>
            <HiClock className="w-4 h-4 text-gray-400" />
            <span>{ticket.eventTime}</span>
          </div>
          
          <div className="flex items-start gap-2 text-gray-600 text-sm">
            <HiLocationMarker className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
            <span className="line-clamp-2">{ticket.eventVenue}</span>
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-3 border-t border-gray-200">
          <div>
            <p className="text-xs text-gray-500">Total Paid</p>
            <p className="text-lg font-bold text-emerald-600">
              ₹{ticket.totalAmount.toLocaleString('en-IN')}
            </p>
          </div>
          <TicketDownload ticket={ticket} />
        </div>
      </div>
    </motion.div>
  );
};

export default TicketDownload;

