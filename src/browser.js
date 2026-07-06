import puppeteer from "puppeteer";
import config from "./config.js";

let browser = null;

const USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
];

function randomUserAgent() {
    return USER_AGENTS[
        Math.floor(Math.random() * USER_AGENTS.length)
    ];
}

export async function getBrowser() {

    if (browser) {
        return browser;
    }

    const launchOptions = {

        // Respect the config flag. Hard-coding `false` (headful) crashes on any
        // machine without a display ("Missing X server"), which is most servers
        // and CI environments.
        headless: config.HEADLESS,

        // Renamed from the deprecated `ignoreHTTPSErrors` in Puppeteer v22+.
        acceptInsecureCerts: true,

        defaultViewport: {
            width: 1440,
            height: 1000
        },

        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-blink-features=AutomationControlled"
        ]
    };

    // `--start-maximized` only makes sense in headful mode and conflicts with a
    // fixed viewport, so only add it when we are actually running headful.
    if (!config.HEADLESS) {
        launchOptions.args.push("--start-maximized");
    }

    // Allow pointing at a system / pre-downloaded Chrome when the bundled one
    // is unavailable (e.g. restricted networks that can't download Chromium).
    if (process.env.CHROME_PATH) {
        launchOptions.executablePath = process.env.CHROME_PATH;
    }

    browser = await puppeteer.launch(launchOptions);

    return browser;
}

export async function getPage() {

    const browser = await getBrowser();

    const page = await browser.newPage();

    await page.setUserAgent(
        randomUserAgent()
    );

    page.setDefaultNavigationTimeout(
        config.TIMEOUT
    );

    await page.setViewport({
        width: 1440,
        height: 1000
    });

    return page;
}

export async function closeBrowser() {

    if (browser) {

        await browser.close();

        browser = null;

    }
}
