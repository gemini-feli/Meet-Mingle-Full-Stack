export function isVolunteerEvent(event) {
  const category = String(event?.category || "").trim().toLowerCase();
  return category === "volunteer" || event?.volunteers === true;
}

export function isMainEvent(event) {
  return !isVolunteerEvent(event);
}

export function eventImageSrc(event, apiRoot, fallback = "/event1.jpg") {
  if (!event?.image) return fallback;
  return event.image.startsWith("/uploads") ? `${apiRoot}${event.image}` : event.image;
}

export function eventDateLabel(event) {
  if (!event?.date) return "TBD";
  const date = new Date(event.date);
  return Number.isNaN(date.getTime()) ? "TBD" : date.toLocaleDateString();
}

export function remainingSpots(event) {
  const participants = event?.participants?.length || 0;
  const needed = Number(event?.volunteersNeeded) || 0;
  const capacity = Number(event?.capacity) || 0;
  if (needed > 0) return Math.max(0, needed - participants);
  if (capacity > 0) return Math.max(0, capacity - participants);
  return null;
}

export function sortEventsByCurrentDate(events = []) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayTime = startOfToday.getTime();
  const timeValue = (event) => {
    const date = new Date(event?.date || 0);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
  };
  return [...events].sort((a, b) => {
    const aTime = timeValue(a);
    const bTime = timeValue(b);
    const aPast = aTime < todayTime;
    const bPast = bTime < todayTime;
    if (aPast !== bPast) return aPast ? 1 : -1;
    return aPast ? bTime - aTime : aTime - bTime;
  });
}

export function ownerId(item) {
  const creator = item?.createdBy;
  if (!creator) return "";
  return typeof creator === "string" ? creator : creator._id || "";
}

export function isCreatedByCurrentUser(item, user) {
  return Boolean(user?._id && ownerId(item) === user._id);
}
