import { input, confirm } from '@inquirer/prompts';
import QRCode from 'qrcode';
import sharp from 'sharp';
import fs from 'fs';

async function main() {
  try {
    // Ask for basic QR code info
    const url = await input({ message: 'Enter the URL to encode:' });
    const filename = await input({ message: 'Enter output filename:', default: 'qr.png' });
    const widthStr = await input({ message: 'Enter QR code width (px):', default: '500' });
    const width = parseInt(widthStr, 10) || 500;

    // Ask if user wants a logo
    const wantLogo = await confirm({ message: 'Do you want to add a logo?', default: false });

    // Generate QR code buffer
    const qrBuffer = await QRCode.toBuffer(url, {
      width,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    let finalImage;

    if (wantLogo) {
      // Ask for logo path or URL
      const logoSource = await input({
        message: 'Enter logo (local path or image URL):',
        default: 'logo.png'
      });

      // Load QR image
      const qrImage = sharp(qrBuffer);
      const metadata = await qrImage.metadata();

      // Load logo (local or remote)
      let logoBuffer;
      if (logoSource.startsWith('http://') || logoSource.startsWith('https://')) {
        const res = await fetch(logoSource);
        if (!res.ok) throw new Error(`Failed to fetch logo: ${res.statusText}`);
        logoBuffer = Buffer.from(await res.arrayBuffer());
      } else {
        logoBuffer = fs.readFileSync(logoSource);
      }

      // Resize logo to ~20% of QR width
      const logoSize = Math.floor(metadata.width / 5);
      const logoResized = await sharp(logoBuffer)
        .resize(logoSize, logoSize, { fit: 'contain' })
        .png()
        .toBuffer();

      // Composite logo in center
      finalImage = await qrImage
        .composite([{ input: logoResized, gravity: 'center' }])
        .png()
        .toBuffer();
    } else {
      // No logo → just use QR buffer
      finalImage = qrBuffer;
    }

    // Save final image
    fs.writeFileSync(filename, finalImage);

    console.log(
      `✅ QR code saved as ${filename}, width=${width}px${wantLogo ? ' with logo' : ''}`
    );
  } catch (err) {
    console.error('❌ Error generating QR code:', err);
  }
}

main();
