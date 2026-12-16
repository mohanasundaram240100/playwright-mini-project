import { Page } from "@playwright/test";

export class AmazonSearchPage {
    private readonly searchInput = this.page
        .locator(
            '#twotabsearchtextbox, input[name="field-keywords"]:not([type="hidden"]), input[aria-label*="Search"]'
        )
        .first();
    private readonly continueShoppingButton = this.page
        .locator(
            'button:has-text("Continue shopping"), input[type="submit"][value="Continue shopping"], [role="button"]:has-text("Continue shopping")'
        )
        .first();

    constructor(private readonly page: Page) {}

    async open(): Promise<void> {
        await this.page.goto("https://www.amazon.in/");

        if (await this.continueShoppingButton.isVisible()) {
            await this.continueShoppingButton.click();
        }
    }

    async searchFor(query: string): Promise<string | null> {
        await this.searchInput.fill(query);
        await this.searchInput.press("Enter");
        await this.page.waitForURL(/amazon\.in\/s(?:\?|$)/);

        return new URL(this.page.url()).searchParams.get("k");
    }
}
