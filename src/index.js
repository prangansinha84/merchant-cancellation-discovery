import fs from "fs";
import csv from "csv-parser";
import pLimit from "p-limit";

import { generateQueries } from "./queryGenerator.js";
import { searchQueries, activeProvider } from "./search.js";
import { crawl } from "./crawler.js";
import { saveMerchantReport, saveSummary } from "./formatter.js";
import { log, normalizeUrl, unique } from "./utils.js";
import { closeBrowser } from "./browser.js";
import config from "./config.js";

const merchants = [];

/**
 * Read CSV.
 *
 * Supports an optional `domain` column. When present it is used verbatim for
 * the `site:` search (e.g. ChatGPT -> openai.com). When absent, the domain is
 * guessed from the merchant name (Spotify -> spotify.com), which is fine for
 * most consumer brands but wrong for some (ChatGPT, Apollo, ...), so prefer
 * filling in the column for those.
 */
function loadCSV(filePath) {

    return new Promise((resolve, reject) => {

        fs.createReadStream(filePath)
            .pipe(csv())
            .on("data", (row) => {

                const name =
                    row.merchant ||
                    row.Merchant ||
                    row.name ||
                    row.Name;

                const domain =
                    row.domain ||
                    row.Domain ||
                    null;

                if (name) {
                    merchants.push({
                        name: name.trim(),
                        domain: domain ? domain.trim() : null
                    });
                }
            })
            .on("end", resolve)
            .on("error", reject);
    });
}

/**
 * Main
 */
async function main() {

    log(`Using ${activeProvider()} for search`);

    const inputFile = process.argv[2] || "input/merchants.csv";

    log("Loading CSV...");

    await loadCSV(inputFile);

    log(`Loaded ${merchants.length} merchants`);

    const summary = [];

    for (const { name, domain } of merchants) {

        console.log("\n==============================");
        console.log(`Processing ${name}${domain ? " (" + domain + ")" : ""}`);
        console.log("==============================\n");

        const queries = generateQueries(name, domain);

        const searchResults = await searchQueries(queries);

        const rawUrls = [];
        for (const search of searchResults) {
            for (const result of search.results) {
                if (result.url) rawUrls.push(normalizeUrl(result.url));
            }
        }
        const urls = unique(rawUrls);

        log(`Crawling ${urls.length} unique URLs (budget ${config.MAX_PAGES_PER_MERCHANT})`);

        const visited = new Set();
        const pages = [];

        const limit = pLimit(config.WORKERS);

        await Promise.all(
            urls.map(url =>
                limit(async () => {
                    if (pages.length >= config.MAX_PAGES_PER_MERCHANT) return;
                    try {
                        await crawl(url, visited, pages, config.MAX_PAGES_PER_MERCHANT);
                    } catch (err) {
                        log("Crawl error:", url, "-", err.message);
                    }
                })
            )
        );

        const topUrls = searchResults
            .flatMap(s => s.results)
            .map((result, i) => ({
                rank: i + 1,
                url: result.url,
                title: result.title,
                snippet: result.snippet
            }));
        summary.push({ merchant: name, domain: domain || "", urls: topUrls });

        await saveMerchantReport(name, searchResults, pages);
    }

    await saveSummary(summary);

    await closeBrowser();

    console.log("\nDone.\n");
}

main().catch(async err => {
    console.error(err);
    await closeBrowser();
    process.exit(1);
});
