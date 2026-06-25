import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST || "sandbox.smtp.mailtrap.io";
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "2525");
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM = process.env.SMTP_FROM || "no-reply@maskapai-flight.com";

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465, // true for 465, false for other ports
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

export async function sendVerificationEmail(to: string, name: string, token: string) {
  // In a real application, this would be a link like http://localhost:3000/verify?token=XYZ
  // Or we can just send an OTP (One-Time Password) code. Let's support both.
  // The PRD mentions Link / OTP. Let's send an email containing a 6-digit OTP code or verification link.
  // Let's generate a 6-digit OTP for verifications, as it's easier to enter in a form.
  const verificationLink = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/verify?token=${token}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; rounded: 8px;">
      <h2 style="color: #0f172a; margin-bottom: 16px;">Verifikasi Akun Penerbangan Anda</h2>
      <p style="color: #475569; font-size: 16px; line-height: 24px;">Halo ${name},</p>
      <p style="color: #475569; font-size: 16px; line-height: 24px;">Terima kasih telah mendaftar di Sistem Informasi Maskapai Penerbangan. Silakan klik tombol di bawah ini untuk memverifikasi alamat email Anda dan mengaktifkan akun Anda:</p>
      <div style="margin: 24px 0;">
        <a href="${verificationLink}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Verifikasi Akun</a>
      </div>
      <p style="color: #475569; font-size: 14px; line-height: 20px;">Atau buka link berikut di browser Anda:</p>
      <p style="color: #2563eb; font-size: 14px; word-break: break-all;"><a href="${verificationLink}">${verificationLink}</a></p>
      <hr style="border: 0; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="color: #94a3b8; font-size: 12px;">Jika Anda tidak mendaftar akun ini, silakan abaikan email ini.</p>
    </div>
  `;

  await transporter.sendMail({
    from: SMTP_FROM,
    to,
    subject: "Verifikasi Alamat Email - Maskapai Flight",
    html,
  });
}

export async function sendTicketEmail(to: string, name: string, booking: any) {
  const flight = booking.flight;
  const passengersHtml = booking.passengers
    .map(
      (p: any) => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #e4e4e7; font-size: 14px; color: #3f3f46;">${p.full_name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e4e4e7; font-size: 14px; color: #3f3f46; text-transform: uppercase;">${p.gender === "male" ? "Laki-laki" : "Perempuan"}</td>
      <td style="padding: 8px; border-bottom: 1px solid #e4e4e7; font-size: 14px; color: #18181b; font-weight: bold; text-align: right;">${p.seat_number}</td>
    </tr>
  `
    )
    .join("");

  const formattedDate = new Date(flight.departure_time).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formattedTime = new Date(flight.departure_time).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const ticketLink = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/eticket/${booking.booking_code}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; border-radius: 12px; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
      <div style="background: linear-gradient(135deg, #2563eb, #4f46e5); color: white; padding: 20px; border-radius: 8px; margin-bottom: 24px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 0.5px;">E-Ticket Penerbangan Anda Terbit!</h1>
        <p style="margin: 8px 0 0 0; font-size: 14px; opacity: 0.9;">Kode PNR Booking: <strong style="font-size: 16px; text-decoration: underline; font-family: monospace;">${booking.booking_code}</strong></p>
      </div>

      <div style="margin-bottom: 24px; border: 1px dashed #cbd5e1; padding: 16px; border-radius: 8px; background-color: #f8fafc;">
        <h3 style="margin-top: 0; color: #1e293b; font-size: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">Detail Penerbangan</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 4px 0; font-size: 13px; color: #64748b;">Maskapai</td>
            <td style="padding: 4px 0; font-size: 13px; color: #0f172a; font-weight: bold; text-align: right;">${flight.airline.name} (${flight.flight_number})</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; font-size: 13px; color: #64748b;">Rute Perjalanan</td>
            <td style="padding: 4px 0; font-size: 13px; color: #0f172a; font-weight: bold; text-align: right;">${flight.departure_airport.city} (${flight.departure_airport.iata_code}) &rarr; ${flight.arrival_airport.city} (${flight.arrival_airport.iata_code})</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; font-size: 13px; color: #64748b;">Tanggal & Waktu</td>
            <td style="padding: 4px 0; font-size: 13px; color: #0f172a; font-weight: bold; text-align: right;">${formattedDate} pukul ${formattedTime} WIB</td>
          </tr>
        </table>
      </div>

      <div style="margin-bottom: 24px;">
        <h3 style="margin-top: 0; color: #1e293b; font-size: 15px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px; margin-bottom: 12px;">Daftar Penumpang & Kursi</h3>
        <table style="width: 100%; border-collapse: collapse; text-align: left;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="padding: 8px; font-size: 12px; color: #475569; font-weight: bold; border-bottom: 2px solid #cbd5e1;">Nama Lengkap</th>
              <th style="padding: 8px; font-size: 12px; color: #475569; font-weight: bold; border-bottom: 2px solid #cbd5e1;">Gender</th>
              <th style="padding: 8px; font-size: 12px; color: #475569; font-weight: bold; border-bottom: 2px solid #cbd5e1; text-align: right;">Kursi</th>
            </tr>
          </thead>
          <tbody>
            ${passengersHtml}
          </tbody>
        </table>
      </div>

      <div style="text-align: center; margin: 30px 0 20px 0;">
        <a href="${ticketLink}" style="background-color: #10b981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 15px; box-shadow: 0 4px 6px -1px rgb(16 185 129 / 0.2); display: inline-block;">
          Buka E-Ticket Digital (QR Code)
        </a>
      </div>

      <hr style="border: 0; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="color: #94a3b8; font-size: 11px; text-align: center; line-height: 16px; margin: 0;">
        Ini adalah email otomatis dari Sistem Booking Penerbangan Maskapai local. Silakan tunjukkan QR Code pada E-Ticket digital saat check-in di loket bandara keberangkatan.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: SMTP_FROM,
    to,
    subject: `E-Ticket Resmi ${flight.flight_number} [PNR: ${booking.booking_code}] - Maskapai Flight`,
    html,
  });
}
