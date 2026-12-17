export interface CourtMeta {
  slug: string;
  name: string;
  shortName: string;
  sportType: string;
  zoneMeshName: string;
  povImage: string;
  description: string;
}

export const COURTS_META: CourtMeta[] = [
  {
    slug: "basketball",
    name: "Basketball Court",
    shortName: "Basketball",
    sportType: "Basketball",
    zoneMeshName: "Zone_Basketball",
    povImage: "/images/courts/pov_basketball.png",
    description: "Full-size indoor court with competition hoops.",
  },
  {
    slug: "futsal",
    name: "Futsal Court",
    shortName: "Futsal",
    sportType: "Futsal",
    zoneMeshName: "Zone_Futsal",
    povImage: "/images/courts/pov_futsal.png",
    description: "Convertible multipurpose futsal pitch with goals.",
  },
  {
    slug: "volleyball",
    name: "Volleyball Court",
    shortName: "Volleyball",
    sportType: "Volleyball",
    zoneMeshName: "Zone_Volleyball",
    povImage: "/images/courts/pov_volleyball.png",
    description: "Regulation indoor net and court markings.",
  },
  {
    slug: "badminton-a",
    name: "Badminton Court A",
    shortName: "Badminton A",
    sportType: "Badminton",
    zoneMeshName: "Zone_Badminton_A",
    povImage: "/images/courts/pov_badminton_a.png",
    description: "West-side badminton court inside Multipurpose Hall.",
  },
  {
    slug: "badminton-b",
    name: "Badminton Court B",
    shortName: "Badminton B",
    sportType: "Badminton",
    zoneMeshName: "Zone_Badminton_B",
    povImage: "/images/courts/pov_badminton_b.png",
    description: "East-side badminton court inside Multipurpose Hall.",
  },
];

export const OPERATING_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

/**
 * Returns current date (YYYY-MM-DD) and hour (0..23) in Asia/Jakarta (WIB, UTC+7)
 */
export function getJakartaNow(): { dateStr: string; hour: number; minute: number } {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  const rawHour = parseInt(get("hour"), 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = parseInt(get("minute"), 10);

  return { dateStr, hour, minute };
}

export function getGreetingJakarta(): string {
  const { hour } = getJakartaNow();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatTimeRange(startHour: number, endHour: number): string {
  return `${formatHour(startHour)} – ${formatHour(endHour)}`;
}

export function formatDateReadable(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export function getUpcomingDates(days = 7): {
  dateStr: string;
  weekday: string;
  dayNum: string;
  monthLabel: string;
}[] {
  const { dateStr } = getJakartaNow();
  const [y, m, d] = dateStr.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  return Array.from({ length: days }, (_, i) => {
    const dt = new Date(base.getTime() + i * 86400000);
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    return {
      dateStr: `${yyyy}-${mm}-${dd}`,
      weekday: new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }).format(dt),
      dayNum: dd,
      monthLabel: new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(dt),
    };
  });
}

export function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BS-${year}-${rand}`;
}

export function generateJoinCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `JOIN-${suffix}`;
}

export function purposeLabel(purpose: string): string {
  switch (purpose) {
    case "ACADEMIC":
      return "Academic";
    case "EXTRACURRICULAR":
      return "Extracurricular";
    default:
      return "Student Activity";
  }
}

export function roleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "STAFF":
      return "Staff";
    default:
      return "Student";
  }
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
