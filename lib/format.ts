// Format tanggal/waktu — WIB (Asia/Jakarta), Bahasa Indonesia.
const TZ = "Asia/Jakarta";

function toDate(d: Date | string): Date {
  return typeof d === "string" ? new Date(d) : d;
}

export function fmtDateTime(d: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TZ,
  }).format(toDate(d));
}

export function fmtDate(d: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: TZ,
  }).format(toDate(d));
}

export function fmtTime(d: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(toDate(d));
}

/** Kunci tanggal YYYY-MM-DD di zona WIB (untuk pengelompokan kalender). */
export function fmtDateKey(d: Date | string): string {
  // en-CA menghasilkan format YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TZ,
  }).format(toDate(d));
}

/** Nilai untuk <input type="datetime-local"> ("YYYY-MM-DDTHH:mm") dalam jam dinding WIB. */
export function toWibInputValue(d: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(toDate(d));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** Ubah nilai datetime-local (dianggap WIB / UTC+7) menjadi ISO instant. */
export function wibInputToISO(v: string): string {
  return new Date(`${v}:00+07:00`).toISOString();
}

export interface DeviceSummaryItem {
  namaPerangkat: string;
  wsMerekKomputer?: string;
}

export function getDeviceCategoryLabel(item: DeviceSummaryItem): string {
  const str = `${item.wsMerekKomputer || ""} ${item.namaPerangkat || ""}`.toLowerCase();

  if (str.includes("edc")) {
    return "Mesin EDC";
  }
  if (str.includes("aio") || str.includes("all in one") || str.includes("all-in-one")) {
    return "Komputer All in One";
  }
  if (str.includes("laptop")) {
    return "Komputer Laptop";
  }
  if (str.includes("mini pc") || str.includes("minipc")) {
    return "Komputer Mini PC";
  }
  return "Komputer Desktop";
}

/** Formats device list into Indonesian summary sentence e.g. "2 unit perangkat Komputer Desktop dan 1 unit perangkat Mesin EDC" */
export function formatDeviceSummary(deviceList: DeviceSummaryItem[]): string {
  if (!deviceList || deviceList.length === 0) {
    return "0 unit perangkat";
  }

  const countsMap = new Map<string, number>();
  for (const item of deviceList) {
    const category = getDeviceCategoryLabel(item);
    countsMap.set(category, (countsMap.get(category) ?? 0) + 1);
  }

  const parts: string[] = [];
  for (const [category, count] of countsMap.entries()) {
    parts.push(`${count} unit perangkat ${category}`);
  }

  if (parts.length === 1) {
    return parts[0];
  }
  if (parts.length === 2) {
    return `${parts[0]} dan ${parts[1]}`;
  }

  const last = parts.pop();
  return `${parts.join(", ")} dan ${last}`;
}

