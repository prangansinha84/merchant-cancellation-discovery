import * as cheerio from "cheerio";
import crypto from "crypto";
import fs from "fs-extra";
import path from "path";
import { getPage } from "./browser.js";
import { sleep, log } from "./utils.js";
import config from "./config.js";

const MAX_TEXT_LENGTH = 20000;

function cacheFileFor(url) {
    const hash = crypto.createHash("md5").update(url).digest("hex");
    return path.join(config.CACHE_DIR, hash + ".html");
}

/**
 * Downloads a page and extracts useful information.
 * Caches raw HTML in CACHE_DIR so re-runs / repeated URLs don't refetch.
 */
export async function extractPage(url) {

    // Serve from cache when available.
    try {
        const cacheFile = cacheFileFor(url);
        if (await fs.pathExists(cacheFile)) {
            log("Cache hit:", url);
            const html = await fs.readFile(cacheFile, "utf8");
            return parseHTML(html, url);
        }
    } catch {
        // ignore cache errors and fetch live
    }

    const page = await getPage();

    try {

        log("Visiting:", url);

        await page.goto(url, {
            waitUntil: "domcontentloaded"
        });

        await sleep(1500);

        const html = await page.content();

        await page.close();

        // Write to cache (best effort).
        try {
            await fs.ensureDir(config.CACHE_DIR);
            await fs.writeFile(cacheFileFor(url), html, "utf8");
        } catch {
            // non-fatal
        }

        return parseHTML(html, url);

    } catch (err) {

        log("Failed to extract:", url, "-", err.message);

        try {
            await page.close();
        } catch {}

        return null;
    }
}

/**
 * Parse HTML using Cheerio
 */
function parseHTML(html, url) {

    const $ = cheerio.load(html);

    $("script").remove();
    $("style").remove();
    $("noscript").remove();
    $("svg").remove();

    // Capture links before stripping nav/header/footer, otherwise we throw away
    // most of the navigation links the crawler relies on to find subpages.
    const links = [];

    $("a").each((i, el) => {

        const href = $(el).attr("href");
        const text = $(el).text().trim();

        if (!href) return;

        links.push({ text, href });
    });

    $("footer").remove();
    $("nav").remove();
    $("header").remove();

    const title = $("title").text().trim();

    const headings = [];

    $("h1,h2,h3").each((i, el) => {
        const text = $(el).text().trim();
        if (text.length > 0) {
            headings.push(text);
        }
    });

    let bodyText = $("body")
        .text()
        .replace(/\s+/g, " ")
        .trim();

    if (bodyText.length > MAX_TEXT_LENGTH) {
        bodyText = bodyText.slice(0, MAX_TEXT_LENGTH) + " …[truncated]";
    }

    return {
        url,
        title,
        headings,
        links,
        text: bodyText
    };
}
