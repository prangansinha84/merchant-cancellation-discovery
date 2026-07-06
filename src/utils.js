import { URL } from "url";
import fs from "fs";
import path from "path";
import config from "./config.js";

/**
 * Sleep helper
 */
export function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Remove duplicate values
 */
export function unique(arr) {

    const seen = new Set();

    return arr.filter(item => {

        const key =
            typeof item === "string"
                ? item
                : JSON.stringify(item);

        if (seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

/**
 * Normalize URLs
 */
export function normalizeUrl(url) {

    try {

        const u = new URL(url);

        u.hash = "";

        if (u.pathname.endsWith("/") && u.pathname !== "/") {
            u.pathname = u.pathname.slice(0, -1);
        }

        return u.toString();

    } catch {
        return url;
    }
}

/**
 * Extract the registrable base domain from a URL/hostname,
 * e.g. https://help.netflix.com/foo -> netflix.com
 *
 * This is a pragmatic "last two labels" heuristic. It is good enough for
 * keeping a crawl on the same site without bundling a full public-suffix list.
 */
export function getBaseDomain(urlOrHost) {

    let hostname = urlOrHost;

    try {
        hostname = new URL(urlOrHost).hostname;
    } catch {
        // assume a bare hostname was passed in
    }

    if (!hostname) return null;

    hostname = hostname.replace(/^www\./, "").toLowerCase();

    const parts = hostname.split(".");

    if (parts.length <= 2) {
        return hostname;
    }

    return parts.slice(-2).join(".");
}

/**
 * Check if a URL belongs to the same site as `domain`.
 *
 * `domain` is expected to be a base domain (see getBaseDomain). We match on the
 * hostname ending in ".domain" or being exactly "domain", which avoids the old
 * `hostname.includes(domain)` bug that both (a) rejected sibling subdomains and
 * (b) accepted spoofed hosts like "netflix.com.evil.com".
 */
export function sameDomain(url, domain) {

    if (!domain) return false;

    try {

        const hostname = new URL(url).hostname.toLowerCase();

        return (
            hostname === domain ||
            hostname.endsWith("." + domain)
        );

    } catch {
        return false;
    }
}

/**
 * Extract hostname (minus www) from URL
 */
export function extractDomain(url) {

    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return null;
    }
}

/**
 * Merchant -> probable domain
 */
export function merchantToDomain(merchant) {

    if (!merchant) return "";

    return merchant
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/[^a-z0-9]/g, "") + ".com";
}

/**
 * Keep only useful links
 */
export function isRelevantLink(url) {

    const good = [
        "cancel", "subscription", "subscriptions", "billing", "account",
        "support", "help", "membership", "manage", "plan", "plans",
        "renew", "renewal", "payment", "payments", "faq", "article",
        "knowledge", "customer"
    ];

    const bad = [
        "career", "careers", "privacy", "press", "news", "blog",
        "developer", "api", "linkedin", "facebook", "instagram",
        "twitter", "youtube", "cookie"
    ];

    const lower = url.toLowerCase();

    for (const x of bad) {
        if (lower.includes(x)) return false;
    }

    for (const x of good) {
        if (lower.includes(x)) return true;
    }

    return false;
}

/**
 * Safe filename
 */
export function safeFilename(name) {
    return name.replace(/[<>:"/\\|?*]/g, "_").trim();
}

/**
 * Logger — prints to console and appends to a log file in LOG_DIR.
 */
let logStream = null;

function getLogStream() {
    if (logStream) return logStream;
    try {
        fs.mkdirSync(config.LOG_DIR, { recursive: true });
        const file = path.join(config.LOG_DIR, "crawler.log");
        logStream = fs.createWriteStream(file, { flags: "a" });
    } catch {
        logStream = null;
    }
    return logStream;
}

export function log(...args) {

    const stamp = `[${new Date().toLocaleTimeString()}]`;

    console.log(stamp, ...args);

    const stream = getLogStream();
    if (stream) {
        stream.write(
            stamp + " " + args.map(a =>
                typeof a === "string" ? a : JSON.stringify(a)
            ).join(" ") + "\n"
        );
    }
}
