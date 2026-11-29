const QRCode = require('qrcode');
const env = require('../config/environment');

class QRService {
  /**
   * Generate QR Code as base64 Data URL for a verified offer token
   */
  static async generateVerificationQR(token, host = null) {
    try {
      const baseUrl = host || env.FRONTEND_URL;
      const verificationUrl = `${baseUrl}/verification/verify.html?token=${encodeURIComponent(token)}`;

      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        margin: 2,
        color: {
          dark: '#0f172a', // Navy dark
          light: '#ffffff', // Clean white
        },
        width: 300,
      });

      return {
        qrDataUrl,
        verificationUrl,
      };
    } catch (err) {
      console.error('[QRService] Failed to generate QR code:', err.message);
      throw err;
    }
  }
}

module.exports = QRService;
