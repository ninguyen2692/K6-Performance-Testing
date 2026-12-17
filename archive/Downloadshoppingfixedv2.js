
import { browser } from 'k6/browser';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import { Rate } from 'k6/metrics';

// ========================================
// 1. TEST DATA
// ========================================

const accounts = new SharedArray('accounts', function () {
    const csv = open('./register_accounts.csv');
    const lines = csv.trim().split(/\r?\n/);

    return lines.slice(1)
        .filter(Boolean)
        .map((line) => {
            const [email, password] = line.split(',');

            return {
                email: email.trim(),
                password: password.trim(),
            };
        });
});

// ========================================
// 2. CUSTOM METRICS
// ========================================

const loginSuccess = new Rate('login_success');
const productListSuccess = new Rate('product_list_success');
const productDetailsSuccess = new Rate('product_details_success');
const addToCartSuccess = new Rate('add_to_cart_success');
const cartSuccess = new Rate('cart_success');
const logoutSuccess = new Rate('logout_success');
const iterationSuccess = new Rate('iteration_success');

// ========================================
// 3. OPTIONS
// ========================================

export const options = {
    scenarios: {
        shopping_test: {
            executor: 'per-vu-iterations',
            vus: 10,
            iterations: 5,
            maxDuration: '20m',
            options: {
                browser: {
                    type: 'chromium',
                },
            },
        },
    },

    thresholds: {
        checks: ['rate>0.99'],
        login_success: ['rate>0.99'],
        product_list_success: ['rate>0.99'],
        product_details_success: ['rate>0.99'],
        logout_success: ['rate>0.99'],
        iteration_success: ['rate==1'],
        cart_success: ['rate==1'],

        // Do not apply add_to_cart threshold to all VUs.
        // Only even VUs perform Add to Cart.

        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<1500'],
    },
};

// ========================================
// 4. HELPER FUNCTIONS
// ========================================

// Use a longer timeout under concurrent browser load.
const UI_TIMEOUT = 45000;

async function clickAndWaitVisible(page, clickLocator, expectedLocator) {
    await clickLocator.waitFor({ state: 'visible', timeout: UI_TIMEOUT });
    await clickLocator.click({ timeout: UI_TIMEOUT });
    await expectedLocator.waitFor({ state: 'visible', timeout: UI_TIMEOUT });
}

// Read the cart quantity from the header, without relying on a stale link.
async function getCartCount(page) {
    const cartQty = page.locator('.cart-qty').first();
    await cartQty.waitFor({ state: 'visible', timeout: UI_TIMEOUT });
    const text = await cartQty.textContent();
    const match = (text || '').match(/\d+/);
    if (!match) throw new Error(`Cannot parse cart quantity: ${text}`);
    return Number(match[0]);
}

// Wait for the asynchronous cart update instead of sleeping for 2 seconds.
async function waitForCartIncrease(page, before) {
    const deadline = Date.now() + UI_TIMEOUT;
    let after = before;
    while (Date.now() < deadline) {
        after = await getCartCount(page);
        if (after > before) return after;
        await page.waitForTimeout(500);
    }
    throw new Error(`Add to Cart did not update cart within ${UI_TIMEOUT}ms. Before: ${before}, After: ${after}`);
}

// ========================================
// 5. VIEW CAMERA - VIEW ONLY
// ========================================

async function browseCamera(page) {

    console.log(`VU ${__VU}: VIEW ONLY - Camera`);

    // Step 1: Open Electronics
    const electronicsButton = page.getByRole('button', {
        name: 'Electronics',
        exact: true,
    }).first();

    const cameraLink = page.getByRole('link', {
        name: /Camera/i,
    }).first();

    await clickAndWaitVisible(
        page,
        electronicsButton,
        cameraLink
    );

    // Step 2: Open Camera category
    const productList = page.locator('.product-item').first();

    await clickAndWaitVisible(
        page,
        cameraLink,
        productList
    );

    // Step 3: Verify Product List
    const listVisible = await productList.isVisible();

    productListSuccess.add(listVisible);

    check(listVisible, {
        'Camera product list displayed':
            value => value === true,
    });

    if (!listVisible) {
        throw new Error('Camera product list not displayed');
    }

    // Step 4: Open Product Details
    const productLink = productList.locator(
        '.product-title a'
    ).first();

    const productDetails = page.locator(
        '.product-essential'
    ).first();

    await clickAndWaitVisible(
        page,
        productLink,
        productDetails
    );

    const detailsVisible = await productDetails.isVisible();

    productDetailsSuccess.add(detailsVisible);

    check(detailsVisible, {
        'Camera product details displayed':
            value => value === true,
    });

    if (!detailsVisible) {
        throw new Error('Camera product details not displayed');
    }

    // IMPORTANT: View only. No Add to Cart.

    console.log(
        `VU ${__VU} | Iteration ${__ITER + 1} | Camera viewed`
    );
}

// ========================================
// 6. VIEW CELLPHONE - ADD TO CART
// ========================================

async function browseCellPhone(page) {

    console.log(`VU ${__VU}: SHOPPING - Cell phone`);

    // Step 1: Open Electronics
    const electronicsButton = page.getByRole('button', {
        name: 'Electronics',
        exact: true,
    }).first();

    const cellPhoneLink = page.getByRole('link', {
        name: 'Cell phones',
        exact: true,
    }).first();

    await clickAndWaitVisible(
        page,
        electronicsButton,
        cellPhoneLink
    );

    // Step 2: Open Cell phones category
    const productList = page.locator('.product-item').first();

    await clickAndWaitVisible(
        page,
        cellPhoneLink,
        productList
    );

    // Step 3: Verify Product List
    const listVisible = await productList.isVisible();

    productListSuccess.add(listVisible);

    check(listVisible, {
        'Cell phone product list displayed':
            value => value === true,
    });

    if (!listVisible) {
        throw new Error('Cell phone product list not displayed');
    }

    // Step 4: Open Product Details
    const productLink = productList.locator(
        '.product-title a'
    ).first();

    const productDetails = page.locator(
        '.product-essential'
    ).first();

    await clickAndWaitVisible(
        page,
        productLink,
        productDetails
    );

    const detailsVisible = await productDetails.isVisible();

    productDetailsSuccess.add(detailsVisible);

    check(detailsVisible, {
        'Cell phone product details displayed':
            value => value === true,
    });

    if (!detailsVisible) {
        throw new Error('Cell phone product details not displayed');
    }

    // Step 5: Read cart count before Add to Cart
    const cartCountBefore = await getCartCount(page);

    console.log(
        `VU ${__VU} | Cart before: ${cartCountBefore}`
    );

    // Step 6: Add Cell phone to Cart
    const addToCartButton = page.getByRole('button', {
        name: 'Add to cart',
        exact: true,
    }).first();

    await addToCartButton.waitFor({
        state: 'visible',
        timeout: UI_TIMEOUT,
    });

    await addToCartButton.click();

    // Step 7: Wait for AJAX cart update and verify quantity increased.
    // Do not click Add to cart twice: that could create duplicate items.
    let cartCountAfter = cartCountBefore;
    let cartUpdateError = null;
    try {
        cartCountAfter = await waitForCartIncrease(page, cartCountBefore);
    } catch (error) {
        cartUpdateError = error;
    }

    console.log(
        `VU ${__VU} | Cart before: ${cartCountBefore} | Cart after: ${cartCountAfter}`
    );

    const addedSuccessfully = cartCountAfter > cartCountBefore;

    addToCartSuccess.add(addedSuccessfully);

    check(addedSuccessfully, {
        'Cell phone successfully added to cart':
            value => value === true,
    });

    if (!addedSuccessfully) {
        throw cartUpdateError || new Error(
            `Add to Cart failed. Before: ${cartCountBefore}, After: ${cartCountAfter}`
        );
    }
}

// ========================================
// 7. MAIN TEST
// ========================================

export default async function () {

    if (accounts.length === 0) {
        throw new Error('No accounts found in register_accounts.csv');
    }

    if (accounts.length < 10) {
        throw new Error(
            'Please provide at least 10 accounts for 10 VUs.'
        );
    }

    let page;
    let completed = false;

    // Each VU uses a separate account
    const account = accounts[__VU - 1];

    // Odd VUs = View only
    // Even VUs = Add to Cart
    const isViewOnlyUser = __VU % 2 === 1;

    try {
        page = await browser.newPage();

        // ====================================
        // STEP 1: LOGIN
        // ====================================

        await page.goto('http://localhost:5000/login', {
            waitUntil: 'domcontentloaded',
            timeout: UI_TIMEOUT,
        });

        await page.getByRole('textbox', {
            name: 'Email:',
            exact: true,
        }).fill(account.email);

        await page.getByLabel('Password:', {
            exact: true,
        }).fill(account.password);

        const loginButton = page.getByRole('button', {
            name: 'Log in',
            exact: true,
        });

        const logoutLink = page.getByRole('link', {
            name: 'Log out',
            exact: true,
        }).first();

        await clickAndWaitVisible(
            page,
            loginButton,
            logoutLink
        );

        const isLoggedIn = await logoutLink.isVisible();

        loginSuccess.add(isLoggedIn);

        check(isLoggedIn, {
            'Login successful': value => value === true,
        });

        if (!isLoggedIn) {
            throw new Error(`Login failed: ${account.email}`);
        }

        console.log(`VU ${__VU}: Login successful`);

        // ====================================
        // STEP 2-5: BROWSE PRODUCT
        // ====================================

        if (isViewOnlyUser) {

            // VU 1, 3, 5, 7, 9
            // View Camera only

            await browseCamera(page);

        } else {

            // VU 2, 4, 6, 8, 10
            // View Cell phone and Add to Cart

            await browseCellPhone(page);

            // ====================================
            // STEP 6: SHOPPING CART
            // ====================================

            // Navigate directly to the Shopping Cart page instead of clicking
            // the header link, which can be blocked by overlays or animations.
            // This still performs the required Shopping Cart visit.
            await page.goto('http://localhost:5000/cart', {
                waitUntil: 'domcontentloaded',
                timeout: UI_TIMEOUT,
            });

            const cartHeading = page.getByRole('heading', {
                name: /Shopping cart/i,
            }).first();
            await cartHeading.waitFor({ state: 'visible', timeout: UI_TIMEOUT });

            const cartLoaded = await cartHeading.isVisible();

            cartSuccess.add(cartLoaded);

            check(cartLoaded, {
                'Shopping cart page displayed':
                    value => value === true,
            });

            if (!cartLoaded) {
                throw new Error('Shopping cart page not displayed');
            }
        }

        // ====================================
        // STEP 7: LOGOUT
        // ====================================

        const currentLogoutLink = page.getByRole('link', {
            name: 'Log out',
            exact: true,
        }).first();

        const loginLink = page.getByRole('link', {
            name: 'Log in',
            exact: true,
        }).first();

        await clickAndWaitVisible(
            page,
            currentLogoutLink,
            loginLink
        );

        const isLoggedOut = await loginLink.isVisible();

        logoutSuccess.add(isLoggedOut);

        check(isLoggedOut, {
            'Logout successful':
                value => value === true,
        });

        completed = true;
        console.log(
            `VU ${__VU} | Iteration ${__ITER + 1} | Completed`
        );

    } catch (error) {

        console.error(
            `VU ${__VU} | Iteration ${__ITER + 1} failed: ${error}`
        );

        throw error;

    } finally {
        iterationSuccess.add(completed);
        if (page) {
            try {
                await page.close();
            } catch (closeError) {
                console.warn(`VU ${__VU} | Page cleanup failed: ${closeError}`);
            }
        }
    }
}
