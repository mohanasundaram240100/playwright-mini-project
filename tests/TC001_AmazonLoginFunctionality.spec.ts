import {test, expect, Locator} from "@playwright/test";

test.describe("Amazon Login Functionality", () => {

    test("Login with valid credentials", async ({page}) =>{
        await page.goto("https://www.amazon.com/");

    });

});