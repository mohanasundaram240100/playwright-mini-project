import { test as base } from "@playwright/test";
import { AmazonSearchPage } from "../pages/amazonSearchPage";

type AmazonFixtures = {
    amazonSearchPage: AmazonSearchPage;
};

export const test = base.extend<AmazonFixtures>({
    amazonSearchPage: async ({ page }, use) => {
        await use(new AmazonSearchPage(page));
    },
});

export { expect } from "@playwright/test";
