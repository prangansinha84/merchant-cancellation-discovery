import fs from "fs-extra";
import path from "path";
import config from "./config.js";
import { safeFilename } from "./utils.js";

/**
 * Save a combined, structured summary of every merchant's top URLs.
 * Writes results.json (grouped by merchant) and results.csv (one row per URL).
 */
export async function saveSummary(summary) {

    await fs.ensureDir(config.OUTPUT_DIR);

    // JSON — grouped by merchant.
    const jsonPath = path.join(config.OUTPUT_DIR, "results.json");
    await fs.writeFile(jsonPath, JSON.stringify(summary, null, 2), "utf8");

    // CSV — one row per URL, opens directly in Excel/Sheets.
    const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = "merchant,domain,rank,url,title";
    const rows = [];
    for (const m of summary) {
        for (const item of m.urls) {
            rows.push(
                [m.merchant, m.domain, item.rank, item.url, item.title]
                    .map(esc)
                    .join(",")
            );
        }
    }
    const csvPath = path.join(config.OUTPUT_DIR, "results.csv");
    await fs.writeFile(csvPath, [header, ...rows].join("\n"), "utf8");

    console.log(`\nSaved ${csvPath} and ${jsonPath} (${rows.length} URLs total)`);
}

/**
 * Save one merchant report
 */

export async function saveMerchantReport(

    merchant,
    searchResults,
    crawledPages

) {

    await fs.ensureDir(config.OUTPUT_DIR);

    const filename = path.join(

        config.OUTPUT_DIR,

        `${safeFilename(merchant)}.md`

    );

    let md = "";

    md += `# ${merchant}\n\n`;

    md += `Generated: ${new Date().toString()}\n\n`;

    md += "---\n\n";

    md += "# Search Results\n\n";

    for (const search of searchResults) {

        md += `## Query\n`;

        md += `${search.query}\n\n`;

        if (!search.results.length) {

            md += `No results found.\n\n`;

            continue;

        }

        for (const result of search.results) {

            md += `### ${result.title}\n\n`;

            md += `**URL**\n\n`;

            md += `${result.url}\n\n`;

            if (result.snippet) {

                md += `**Snippet**\n\n`;

                md += `${result.snippet}\n\n`;

            }

            md += "---\n\n";

        }

    }

    md += "\n\n# Crawled Pages\n\n";

    for (const page of crawledPages) {

        md += "=====================================\n\n";

        md += `## ${page.title}\n\n`;

        md += `### URL\n\n`;

        md += `${page.url}\n\n`;

        md += `### Headings\n\n`;

        if (page.headings.length) {

            for (const h of page.headings) {

                md += `- ${h}\n`;

            }

        }

        else {

            md += "None\n";

        }

        md += "\n";

        md += `### Extracted Text\n\n`;

        md += page.text || "";

        md += "\n\n";

    }

    await fs.writeFile(

        filename,

        md,

        "utf8"

    );

    console.log(

        `Saved ${filename}`

    );

}