import { merchantToDomain } from "./utils.js";

/**
 * Builds the single search query used for every merchant:
 *
 *     site:<domain> cancel subscription
 *
 * e.g. Spotify -> "site:spotify.com cancel subscription"
 *
 * Returns an array (of length 1) so the rest of the pipeline, which expects a
 * list of queries, keeps working unchanged.
 */
export function generateQueries(merchant, domain = null) {

    if (!merchant) {
        return [];
    }

    merchant = merchant.trim();

    if (!domain) {
        domain = merchantToDomain(merchant);
    }

    return [
        `site:${domain} cancel subscription`
    ];
}
