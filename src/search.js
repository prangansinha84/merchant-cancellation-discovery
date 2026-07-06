import * as cheerio from "cheerio";
import { log, getBaseDomain, sameDomain } from "./utils.js";
import config from "./config.js";

/**
 * Search public result pages without requiring stored credentials.
 * Results are filtered to the merchant's own domain, de-duplicated, and capped.
 */

export function activeProvider() {
    return "bing";
}

export function extractSiteDomain(query) {
    const match = query.match(/site:(\S+)/i);
    return match ? match[1] : null;
}

export function filterToDomain(results, domain) {
    if (!domain || !config.RESTRICT_TO_DOMAIN) return results;
    const base = getBaseDomain(domain);
    return results.filter(result => sameDomain(result.url, base));
}

function dedupeAndCap(results) {
    const seen = new Set();
    const out = [];
    for (const result of results) {
        if (!result.url || seen.has(result.url)) continue;
        seen.add(result.url);
        out.push(result);
    }
    return out.slice(0, config.MAX_RESULTS_PER_QUERY);
}

async function fetchText(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.TIMEOUT);
    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                ...(options.headers || {})
            }
        });
        const text = await response.text();
        return { ok: response.ok, status: response.status, text };
    } catch (err) {
        return { ok: false, status: 0, text: String(err.message || err) };
    } finally {
        clearTimeout(timer);
    }
}

function parseBingResults(html) {
    const $ = cheerio.load(html);
    const results = [];

    $("li.b_algo").each((_, element) => {
        const link = $(element).find("h2 a").first();
        const url = link.attr("href") || "";
        const title = link.text().trim();
        const snippet = $(element).find(".b_caption p").first().text().trim();

        if (url.startsWith("http")) {
            results.push({ title, url, snippet });
        }
    });

    return results;
}

async function bingSearch(query) {
    log("Bing:", query);
    const url = "https://www.bing.com/search?q=" + encodeURIComponent(query);
    const { ok, status, text } = await fetchText(url);

    if (!ok) {
        log("Bing search error:", status, (text || "").slice(0, 200));
        return [];
    }

    return parseBingResults(text);
}

export async function search(query, targetDomain = null) {
    const domain = targetDomain || extractSiteDomain(query);
    const results = await bingSearch(query);
    return dedupeAndCap(filterToDomain(results, domain));
}

export async function searchQueries(queries) {
    const output = [];
    for (const query of queries) {
        const results = await search(query);
        output.push({ query, results });
    }
    return output;
}
