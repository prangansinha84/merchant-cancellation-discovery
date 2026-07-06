export default {

    HEADLESS: true,

    TIMEOUT: 30000,

    // Top N URLs to keep per query after domain filtering.
    MAX_RESULTS_PER_QUERY: 4,

    // Keep only results on the merchant's own domain.
    RESTRICT_TO_DOMAIN: true,

    // 0 = only fetch the top search-result URLs themselves.
    // Increase to 1 or 2 to crawl deeper into each site.
    MAX_DEPTH: 0,
    WORKERS: 3,
    MAX_PAGES_PER_MERCHANT: 40,

    OUTPUT_DIR: "output",
    CACHE_DIR: "cache",
    LOG_DIR: "logs"

};
