// Grand Vista is in Ghana, which uses GMT (UTC+0) all year with no daylight
// saving. Times typed into the app are read as Ghana time.
export const TIME_ZONE = "Africa/Accra";
const UTC_OFFSET = "+00:00";

const money = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  currencyDisplay: "code",
  minimumFractionDigits: 2,
});

export function formatMoney(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  return money.format(Number(value)).replace("GHS", "GHC");
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "2027-01-10T14:00" from a datetime-local input -> ISO string in Ghana time. */
export function localInputToIso(value: string) {
  return new Date(`${value}:00${UTC_OFFSET}`).toISOString();
}

/** ISO timestamp -> "2027-01-10T14:00" for a datetime-local input. */
export function isoToLocalInput(value: string | null | undefined) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 16);
}

export function bookingRef(no: number | string) {
  return `GV-${String(no).padStart(4, "0")}`;
}

export function labelize(value: string) {
  return value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/** Current month as "YYYY-MM" in Ghana time. */
export function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}
