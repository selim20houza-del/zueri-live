/**
 * Nur Adressen der bekannten Push-Dienste annehmen (Chrome/Android, Firefox, Safari/iPhone, Edge).
 * Sonst könnte jemand eine fremde Adresse eintragen, an die unser Server dann Anfragen schickt.
 * Gleiche Liste wie private.is_push_endpoint() in Migration 0021_push_endpoint.sql.
 */
const PUSH_ENDPOINT = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

export const isPushEndpoint = (url: string) => url.length <= 1000 && PUSH_ENDPOINT.test(url);

/** Höchstens so lange auf einen Push-Dienst warten, damit ein langsamer Empfänger nicht alle aufhält */
export const PUSH_TIMEOUT_MS = 5000;
