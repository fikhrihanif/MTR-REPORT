import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { formatDeviceSummary } from "@/lib/format";
import fs from "fs";
import path from "path";

function formatIndonesianDate(dateStrOrObj: string | Date) {
  const date = typeof dateStrOrObj === "string" ? new Date(dateStrOrObj) : dateStrOrObj;
  const validDate = isNaN(date.getTime()) ? new Date() : date;

  const hariList = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const bulanList = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const hari = hariList[validDate.getDay()];
  const tgl = validDate.getDate();
  const bulan = bulanList[validDate.getMonth()];
  const tahun = validDate.getFullYear();
  return {
    hari,
    tglFull: `${tgl} ${bulan} ${tahun}`,
    hariTglFull: `${hari} Tanggal ${tgl} ${bulan} ${tahun}`
  };
}

function getLogoBase64(): string {
  try {
    const logoPath = path.join(process.cwd(), "public", "logo-bank-nagari.png");
    if (fs.existsSync(logoPath)) {
      const buffer = fs.readFileSync(logoPath);
      return `data:image/png;base64,${buffer.toString("base64")}`;
    }
  } catch (e) {
    console.error("Gagal konversi logo ke base64:", e);
  }
  return "/logo-bank-nagari.png";
}

interface BeritaAcaraPayload {
  cabang: string;
  tgl: string;
  diserahkanOleh: string;
  jabatanDiserahkan: string;
  diterimaOleh: string;
  diterimaPic: string;
  deviceList: Array<{ id: string; namaPerangkat: string; sn: string; wsMerekKomputer?: string }>;
  format?: string;
  noTiket?: string;
}

function generateBeritaAcaraHtml(payload: BeritaAcaraPayload): string {
  const dateFormatted = formatIndonesianDate(payload.tgl);
  const logoBase64 = getLogoBase64();

  const deviceSummaryText = formatDeviceSummary(payload.deviceList);

  const cabangText = payload.cabang.startsWith("Cabang")
    ? payload.cabang
    : `Cabang ${payload.cabang}`;

  const format = payload.format ?? "word";

  return `<!DOCTYPE html>
<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>BERITA ACARA SERAH TERIMA PERANGKAT - ${payload.noTiket || payload.cabang}</title>
<!--[if gte mso 9]>
<xml>
 <w:WordDocument>
  <w:View>Print</w:View>
  <w:Zoom>100</w:Zoom>
  <w:DoNotOptimizeForBrowser/>
 </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page Section1 {
    size: 210mm 297mm;
    margin: 20mm 20mm 20mm 20mm;
    mso-header-margin: 35.4pt;
    mso-footer-margin: 35.4pt;
    mso-paper-source: 0;
  }
  div.Section1 {
    page: Section1;
  }
  body {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 12pt;
    line-height: 1.5;
    color: #000000;
    background-color: #ffffff;
    margin: 0 auto;
    padding: ${format === 'print' ? '20px' : '0'};
    max-width: 680px;
  }
  .header-logo {
    text-align: left;
    margin-bottom: 20px;
  }
  .title-section {
    text-align: center;
    margin: 20px 0;
  }
  .title-section h1 {
    font-size: 15pt;
    font-weight: bold;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-family: Arial, sans-serif;
  }
  .title-section h2 {
    font-size: 13pt;
    font-weight: bold;
    margin: 3px 0 0 0;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-family: Arial, sans-serif;
  }
  .intro-paragraph {
    margin-bottom: 16px;
    text-align: justify;
    line-height: 1.5;
    font-size: 12pt;
    font-family: Arial, sans-serif;
  }
  .closing-paragraph {
    margin-top: 16px;
    margin-bottom: 16px;
    text-align: justify;
    font-size: 12pt;
    font-family: Arial, sans-serif;
  }
  .location-date {
    text-align: center;
    margin: 16px 0 12px 0;
    font-size: 12pt;
    font-weight: normal;
    font-family: Arial, sans-serif;
  }
  .print-btn-bar {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: #00569E;
    color: #fff;
    padding: 10px 20px;
    border-radius: 30px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    cursor: pointer;
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 8px;
    z-index: 9999;
  }
  @media print {
    .print-btn-bar { display: none !important; }
  }
</style>
</head>
<body>
<div class="Section1">
  ${format === 'print' ? `
    <div class="print-btn-bar" onclick="window.print()">
      🖨️ Cetak Dokumentasi / Simpan ke PDF
    </div>
  ` : ''}

  <!-- LOGO BANK NAGARI -->
  <div class="header-logo" align="left" style="margin-bottom: 20px;">
    <img src="${logoBase64}" height="40" alt="Logo Bank Nagari" style="height: 40px; width: auto; max-height: 40px; object-fit: contain; display: block;" />
  </div>

  <!-- JUDUL BERITA ACARA -->
  <div class="title-section" align="center" style="text-align: center; margin: 20px 0;">
    <h1 align="center" style="font-size: 15pt; font-weight: bold; margin: 0; text-transform: uppercase; text-align: center; font-family: Arial, sans-serif;">BERITA ACARA</h1>
    <h2 align="center" style="font-size: 13pt; font-weight: bold; margin: 3px 0 0 0; text-transform: uppercase; text-align: center; font-family: Arial, sans-serif;">SERAH TERIMA PERANGKAT</h2>
  </div>

  <!-- PARAGRAF PENYERAHAN -->
  <p class="intro-paragraph" style="margin-bottom: 16px; text-align: justify; line-height: 1.5; font-size: 12pt; font-family: Arial, sans-serif;">
    Pada hari ini <strong>${dateFormatted.hari}</strong> Tanggal <strong>${dateFormatted.tglFull}</strong> telah di lakukan penyerahan <strong>${deviceSummaryText}</strong> milik <strong>${cabangText}</strong> dengan detail sebagai berikut:
  </p>

  <!-- TABEL PERANGKAT (RINGKAS & COMPACT, FONT 11PT) -->
  <table border="1" cellspacing="0" cellpadding="4" style="width: 100%; border-collapse: collapse; border: 1px solid #000000; margin: 12px 0; font-size: 11pt; font-family: Arial, sans-serif;">
    <thead>
      <tr bgcolor="#99CCFF" style="background-color: #99CCFF;">
        <th border="1" style="border: 1px solid #000000; padding: 5px 8px; text-align: center; width: 10%; font-weight: bold; font-size: 11pt;">No</th>
        <th border="1" style="border: 1px solid #000000; padding: 5px 8px; text-align: center; width: 60%; font-weight: bold; font-size: 11pt;">Nama Perangkat</th>
        <th border="1" style="border: 1px solid #000000; padding: 5px 8px; text-align: center; width: 30%; font-weight: bold; font-size: 11pt;">S/N</th>
      </tr>
    </thead>
    <tbody>
      ${payload.deviceList.map((item, idx) => `
        <tr>
          <td border="1" style="border: 1px solid #000000; padding: 5px 8px; text-align: center; font-size: 11pt;">${idx + 1}</td>
          <td border="1" style="border: 1px solid #000000; padding: 5px 8px; font-size: 11pt;">${item.namaPerangkat}</td>
          <td border="1" style="border: 1px solid #000000; padding: 5px 8px; text-align: center; font-size: 11pt;">${item.sn}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <!-- PARAGRAF PENUTUP -->
  <p class="closing-paragraph" style="margin-top: 16px; margin-bottom: 16px; text-align: justify; font-size: 12pt; font-family: Arial, sans-serif;">
    Demikianlah tanda terima ini dibuat rangkap 2 (dua) untuk dapat digunakan sebagaimana mestinya.
  </p>

  <!-- LOKASI & TANGGAL -->
  <div class="location-date" align="center" style="text-align: center; margin: 16px 0 12px 0; font-size: 12pt; font-family: Arial, sans-serif;">
    Padang, ${dateFormatted.tglFull}
  </div>

  <!-- KOTAK TANDA TANGAN 2 KOLOM DENGAN SPACER 60PX (NAMA ANCHORED DI PALING BAWAH) -->
  <table border="1" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border: 1px solid #000000; margin-top: 12px; font-size: 11pt; font-family: Arial, sans-serif;">
    <tr>
      <td width="50%" style="width: 50%; border: 1px solid #000000; vertical-align: top; padding: 0;">
        <table border="0" cellspacing="0" cellpadding="0" style="width: 100%;">
          <tr>
            <td valign="top" style="padding: 10px 12px 0 12px; vertical-align: top;">
              <div style="font-size: 11pt; font-family: Arial, sans-serif; color: #000000;">Diserahkan oleh:</div>
              <div style="font-size: 10pt; color: #374151; font-family: Arial, sans-serif;">${payload.jabatanDiserahkan}</div>
            </td>
          </tr>
          <tr>
            <td height="60" style="height: 60px; font-size: 1px; line-height: 1px;">&nbsp;</td>
          </tr>
          <tr>
            <td valign="bottom" style="padding: 0 12px 10px 12px; vertical-align: bottom;">
              <div style="font-size: 11pt; font-weight: bold; text-decoration: underline; text-transform: uppercase; font-family: Arial, sans-serif; color: #000000;">${payload.diserahkanOleh}</div>
              <div style="font-size: 10pt; color: #4B5563; font-family: Arial, sans-serif;">Staff</div>
            </td>
          </tr>
        </table>
      </td>
      <td width="50%" style="width: 50%; border: 1px solid #000000; vertical-align: top; padding: 0;">
        <table border="0" cellspacing="0" cellpadding="0" style="width: 100%;">
          <tr>
            <td valign="top" style="padding: 10px 12px 0 12px; vertical-align: top;">
              <div style="font-size: 11pt; font-family: Arial, sans-serif; color: #000000;">Diterima oleh:</div>
              <div style="font-size: 10pt; color: #374151; font-family: Arial, sans-serif;">${payload.diterimaOleh}</div>
            </td>
          </tr>
          <tr>
            <td height="60" style="height: 60px; font-size: 1px; line-height: 1px;">&nbsp;</td>
          </tr>
          <tr>
            <td valign="bottom" style="padding: 0 12px 10px 12px; vertical-align: bottom;">
              <div style="font-size: 11pt; font-weight: bold; text-decoration: underline; text-transform: uppercase; font-family: Arial, sans-serif; color: #000000;">${payload.diterimaPic || "........................"}</div>
              <div style="font-size: 10pt; color: #4B5563; font-family: Arial, sans-serif;">Penerima Cabang</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</div>
</body>
</html>`;
}

/** POST /api/reports/berita-acara — Menerima data form & deviceList dinamis untuk download Word / Print */
export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const body = (await req.json()) as BeritaAcaraPayload;

    if (!body.cabang || !body.deviceList || body.deviceList.length === 0) {
      return NextResponse.json({ error: "Data cabang dan list perangkat wajib diisi." }, { status: 400 });
    }

    const htmlContent = generateBeritaAcaraHtml(body);
    const format = body.format ?? "word";

    if (format === "print") {
      return new Response(htmlContent, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    const filename = `BERITA_ACARA_${body.cabang.replace(/\s+/g, "_")}.doc`;
    return new Response(htmlContent, {
      headers: {
        "Content-Type": "application/msword; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("[POST /api/reports/berita-acara]", error);
    return NextResponse.json({ error: "Gagal membuat dokumen berita acara." }, { status: 500 });
  }
}

/** GET /api/reports/berita-acara — Fallback membaca dari database tiket */
export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get("ticketId");
    const format = searchParams.get("format") ?? "word";

    if (!ticketId) {
      return NextResponse.json({ error: "Parameter ticketId wajib diisi." }, { status: 400 });
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        owner: { select: { nama: true } },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Tiket tidak ditemukan." }, { status: 404 });
    }

    const merekKomputer = ticket.wsMerekKomputer || "";
    const namaMerekPerangkatStr = merekKomputer.replace(/^\[.*?\]\s*/, "") || "Perangkat Workstation";

    const payload: BeritaAcaraPayload = {
      cabang: ticket.wsCabang || "Utama",
      tgl: ticket.wsTanggalMasuk ? new Date(ticket.wsTanggalMasuk).toISOString() : new Date().toISOString(),
      diserahkanOleh: (ticket.owner?.nama || session.username || "DIMAS TEGUH PRIBADI").toUpperCase(),
      jabatanDiserahkan: "Staff Bagian Infrastruktur Divisi T&D",
      diterimaOleh: `Cabang ${ticket.wsCabang || "Utama"}`,
      diterimaPic: ticket.wsPicTerima ? ticket.wsPicTerima.toUpperCase() : "",
      deviceList: [
        {
          id: ticket.id,
          namaPerangkat: namaMerekPerangkatStr,
          sn: ticket.wsSnKomputer || "-",
          wsMerekKomputer: merekKomputer,
        },
      ],
      format,
      noTiket: ticket.noTiket,
    };

    const htmlContent = generateBeritaAcaraHtml(payload);

    if (format === "print") {
      return new Response(htmlContent, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    const filename = `BERITA_ACARA_${ticket.noTiket.replace(/[^a-zA-Z0-9-]/g, "_")}.doc`;
    return new Response(htmlContent, {
      headers: {
        "Content-Type": "application/msword; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("[GET /api/reports/berita-acara]", error);
    return NextResponse.json({ error: "Gagal membuat dokumen berita acara." }, { status: 500 });
  }
}
