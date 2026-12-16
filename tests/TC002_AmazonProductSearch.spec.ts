import { test, expect } from "../fixtures/amazon.fixture";

test.describe("Amazon Product Search", () => {
    test("Search for iPhone Duo", async ({ amazonSearchPage }) => {
        await amazonSearchPage.open();

        const searchQuery = await amazonSearchPage.searchFor("iPhone Duo");

        expect(searchQuery).toBe("iPhone Duo");
    });
});
