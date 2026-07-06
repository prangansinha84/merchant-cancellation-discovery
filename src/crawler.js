import { extractPage } from "./extractor.js";
import {
    getBaseDomain,
    isRelevantLink,
    normalizeUrl,
    sameDomain,
    log
} from "./utils.js";

import config from "./config.js";

/**
 * Crawl starting from one URL.
 *
 * `visited` and `pages` can be shared across many start URLs (e.g. all of a
 * merchant's search results) so the same page is never fetched or stored twice.
 * `budget` caps how many pages this whole crawl session will collect.
 */
export async function crawl(startUrl, visited = new Set(), pages = [], budget = config.MAX_PAGES_PER_MERCHANT) {

    const domain = getBaseDomain(startUrl);

    await dfs(startUrl, domain, 0, visited, pages, budget);

    return pages;
}

async function dfs(url, domain, depth, visited, pages, budget) {

    if (depth > config.MAX_DEPTH) return;

    if (pages.length >= budget) return;

    url = normalizeUrl(url);

    if (visited.has(url)) return;

    // Mark visited *before* awaiting so concurrent crawls don't double-fetch.
    visited.add(url);

    log("Depth", depth, url);

    const page = await extractPage(url);

    if (!page) return;

    pages.push(page);

    if (pages.length >= budget) return;

    for (const link of page.links) {

        if (pages.length >= budget) return;

        if (!link.href) continue;

        let href = link.href;

        try {
            href = new URL(href, url).toString();
        } catch {
            continue;
        }

        if (!href.startsWith("http")) continue;

        if (!sameDomain(href, domain)) continue;

        if (!isRelevantLink(href)) continue;

        await dfs(href, domain, depth + 1, visited, pages, budget);
    }
}
