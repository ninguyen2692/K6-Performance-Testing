
import { browser } from 'k6/browser';
import { SharedArray } from 'k6/data';
import { check, sleep } from 'k6';
import { Counter, Trend, Rate } from 'k6/metrics';
import exec from 'k6/execution';

// ========================================
// 1. LOAD TEST ACCOUNTS
// ========================================

const accounts = new SharedArray('accounts', function () {
    const content = open('./register_accounts.csv');
    const lines = content.trim().split(/\r?\n/);

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

    const emailIndex = headers.indexOf('email');
    const passwordIndex = headers.indexOf('password');

    if (emailIndex === -1 || passwordIndex === -1) {
        throw new Error('CSV must contain email,password columns');
    }

    return lines.slice(1)
        .filter(line => line.trim() !== '')
        .map(line => {
            const columns = line.split(',');

            return {
                email: columns[emailIndex].trim(),
                password: columns[passwordIndex].trim(),
            };
        });
});

// ========================================
// 2. CUSTOM METRICS
// ========================================

const journeyDuration = new Trend('shopping_journey_duration');
const loginDuration = new Trend('login_duration');
const browseDuration = new Trend('browse_duration');
const productDuration = new Trend('product_details_duration');

const addToCartCount = new Counter('add_to_cart_count');
const viewOnlyCount = new Counter('view_only_count');

const journeyFailureRate = new Rate('journey_failure_rate');

// ========================================
// 3. PERFORMANCE CONFIGURATION
// ========================================

export const options = {
    scenarios: {
        ecommerce_test: {
            executor: 'shared-iterations',
            vus: 10,
            iterations: 50,
            gracefulStop: '30s',

            options: {
                browser: {
                    type: 'chromium',
                },
            },
        },
    },

    thresholds: {
        shopping_journey_duration: [
            'p(95)<15000',
        ],

        login_duration: [
            'p(95)<5000',
        ],

        browse_duration: [
            'p(95)<8000',
        ],

        product_details_duration: [
            'p(95)<8000',
        ],

        journey_failure_rate: [
            'rate<0.05',
        ],

        checks: [
            'rate>0.95',
        ],
    },
};

// ========================================
// 4. MAIN TEST FLOW
// ========================================

export default async function () {

    if (accounts.length === 0) {
        throw new Error('No accounts found in register_accounts.csv');
    }

    // Assign account to each iteration
    const accountIndex =
        exec.scenario.iterationInTest % accounts.length;

    const account = accounts[accountIndex];

    const page = await browser.newPage();

    const journeyStart = Date.now();

    let journeyFailed = false;

    try {

        // ========================================
        // STEP 1: LOGIN
        // ========================================

        let stepStart = Date.now();

        await page.goto('http://localhost:5000/login');

        await page
            .getByRole('textbox', {
                name: 'Email:',
                exact: true,
            })
            .fill(account.email);

        await page
            .getByLabel('Password:', {
                exact: true,
            })
            .fill(account.password);

        await Promise.all([
            page.waitForNavigation(),
            page.getByRole('button', {
                name: 'Log in',
                exact: true,
            }).click(),
        ]);

        const loginPassed = check(page, {
            'Login: user successfully logged in': async () =>
                !page.url().includes('/login'),
        });

        loginDuration.add(Date.now() - stepStart);

        if (!loginPassed) {
            throw new Error('Login failed: ' + account.email);
        }

        console.log(`VU ${__VU} | Login successful`);

        // ========================================
        // STEP 2: BROWSE CATEGORIES
        // Electronics -> Camera & photo
        // ========================================

        stepStart = Date.now();

        await Promise.all([
            page.waitForNavigation(),
            page.getByRole('link', {
                name: 'Picture for category Electronics',
                exact: true,
            }).click(),
        ]);

        await Promise.all([
            page.waitForNavigation(),
            page.getByRole('link', {
                name: 'Picture for category Camera & photo',
                exact: true,
            }).click(),
        ]);

        const categoryPassed = check(page, {
            'Browse Categories: Camera & photo opened': async () =>
                page.url().toLowerCase().includes('camera'),
        });

        browseDuration.add(Date.now() - stepStart);

        if (!categoryPassed) {
            throw new Error('Category navigation failed');
        }

        console.log(`VU ${__VU} | Browse Categories completed`);

        // ========================================
        // STEP 3: VIEW PRODUCT LIST
        // ========================================

        const productListPassed = check(page, {
            'Product List: Apple iCam is displayed': async () =>
                await page.getByRole('link', {
                    name: 'Apple iCam',
                    exact: true,
                }).isVisible(),
        });

        if (!productListPassed) {
            throw new Error('Product list not displayed');
        }

        console.log(`VU ${__VU} | Product List displayed`);

        // ========================================
        // STEP 4: VIEW PRODUCT DETAILS
        // ========================================

        stepStart = Date.now();

        await Promise.all([
            page.waitForNavigation(),
            page.getByRole('link', {
                name: 'Apple iCam',
                exact: true,
            }).click(),
        ]);

        const detailsPassed = check(page, {
            'Product Details: Apple iCam is displayed': async () =>
                await page.getByRole('heading', {
                    name: 'Apple iCam',
                    exact: true,
                }).isVisible(),
        });

        productDuration.add(Date.now() - stepStart);

        if (!detailsPassed) {
            throw new Error('Product details not displayed');
        }

        console.log(`VU ${__VU} | Product Details displayed`);

        // ========================================
        // STEP 5: RANDOM ADD TO CART
        // 50% Add to Cart
        // 50% View Only
        // ========================================

        const randomAction = Math.random() < 0.5;

        if (randomAction) {

            const addToCartButton = page.getByRole('button', {
                name: /Add to cart/i,
            });

            await addToCartButton.click();

            const cartActionPassed = check(page, {
                'Add to Cart: button clicked': async () =>
                    await addToCartButton.isVisible(),
            });

            if (!cartActionPassed) {
                throw new Error('Add to Cart failed');
            }

            addToCartCount.add(1);

            console.log(
                `VU ${__VU} | Add to Cart`
            );

        } else {

            viewOnlyCount.add(1);

            console.log(
                `VU ${__VU} | View Only`
            );
        }

        // Mark successful journey
        journeyFailureRate.add(0);

        console.log(
            `VU ${__VU} | Iteration ${exec.scenario.iterationInTest} | Completed`
        );

    } catch (error) {

        journeyFailed = true;

        journeyFailureRate.add(1);

        console.error(
            `VU ${__VU} | Iteration failed: ${error.message}`
        );

        throw error;

    } finally {

        journeyDuration.add(Date.now() - journeyStart);

        await page.close();
    }
}
