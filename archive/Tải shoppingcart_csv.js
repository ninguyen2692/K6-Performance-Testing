import { browser } from 'k6/browser';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import { Rate } from 'k6/metrics';

// ========================================
// 1. TEST DATA
// ========================================

const accounts = new SharedArray('accounts', function () {
    const csv = open('./register_accounts.csv').replace(/^\uFEFF/, '');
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

// ========================================
// 3. OPTIONS
// ========================================

const VUS = 4; // Tối ưu cho k6/browser chạy trên máy local Windows

export const options = {
    scenarios: {
        shopping_test: {
            executor: 'per-vu-iterations',
            vus: VUS,
            iterations: 5,
            maxDuration: '10m',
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

        // Không áp dụng add_to_cart threshold cho toàn bộ VU
        // vì chỉ các VU chẵn mới thực hiện Add to Cart.

        http_req_failed: ['rate<0.01'],
        http_req_duration: ['p(95)<1500'],
    },
};

// ========================================
// 4. HELPER FUNCTIONS
// ========================================

async function clickAndWaitVisible(page, clickLocator, expectedLocator) {
    await clickLocator.waitFor({
        state: 'visible',
        timeout: 15000,
    });

    await clickLocator.click();

    await expectedLocator.waitFor({
        state: 'visible',
        timeout: 15000,
    });
}

// Dùng selector chuẩn của nopCommerce để đọc số lượng giỏ hàng
async function getCartCount(page) {
    const cartLink = page.locator('a.ico-cart').first();

    await cartLink.waitFor({
        state: 'visible',
        timeout: 15000,
    });

    const cartText = await cartLink.textContent();
    const match = (cartText || '').match(/\(\s*(\d+)\s*\)/);

    return match ? Number(match[1]) : 0;
}

// Đóng thanh thông báo (#bar-notification) để tránh che nút Shopping cart trên header
async function closeNotificationIfVisible(page) {
    const closeButton = page.locator('#bar-notification .close').first();

    if (await closeButton.isVisible()) {
        await closeButton.click();
        await page.locator('#bar-notification .bar-notification').first().waitFor({
            state: 'hidden',
            timeout: 5000,
        });
    }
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

    await clickAndWaitVisible(page, electronicsButton, cameraLink);

    // Step 2: Open Camera category
    const productList = page.locator('.product-item').first();

    await clickAndWaitVisible(page, cameraLink, productList);

    // Step 3: Verify Product List
    const listVisible = await productList.isVisible();
    productListSuccess.add(listVisible);

    check(listVisible, {
        'Camera product list displayed': (value) => value === true,
    });

    if (!listVisible) {
        throw new Error('Camera product list not displayed');
    }

    // Step 4: Open Product Details
    const productLink = productList.locator('.product-title a').first();
    const productDetails = page.locator('.product-essential').first();

    await clickAndWaitVisible(page, productLink, productDetails);

    const detailsVisible = await productDetails.isVisible();
    productDetailsSuccess.add(detailsVisible);

    check(detailsVisible, {
        'Camera product details displayed': (value) => value === true,
    });

    if (!detailsVisible) {
        throw new Error('Camera product details not displayed');
    }

    console.log(`VU ${__VU} | Iteration ${__ITER + 1} | Camera viewed`);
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

    await clickAndWaitVisible(page, electronicsButton, cellPhoneLink);

    // Step 2: Open Cell phones category
    const productList = page.locator('.product-item').first();

    await clickAndWaitVisible(page, cellPhoneLink, productList);

    // Step 3: Verify Product List
    const listVisible = await productList.isVisible();
    productListSuccess.add(listVisible);

    check(listVisible, {
        'Cell phone product list displayed': (value) => value === true,
    });

    if (!listVisible) {
        throw new Error('Cell phone product list not displayed');
    }

    // Step 4: Open Product Details
    const productLink = productList.locator('.product-title a').first();
    const productDetails = page.locator('.product-essential').first();

    await clickAndWaitVisible(page, productLink, productDetails);

    const detailsVisible = await productDetails.isVisible();
    productDetailsSuccess.add(detailsVisible);

    check(detailsVisible, {
        'Cell phone product details displayed': (value) => value === true,
    });

    if (!detailsVisible) {
        throw new Error('Cell phone product details not displayed');
    }

    // Step 5: Read cart count before Add to Cart
    const cartCountBefore = await getCartCount(page);
    console.log(`VU ${__VU} | Cart before: ${cartCountBefore}`);

    // Step 6: Add Cell phone to Cart và đợi AJAX hoàn tất
    const addToCartButton = page.getByRole('button', {
        name: 'Add to cart',
        exact: true,
    }).first();

    await addToCartButton.waitFor({
        state: 'visible',
        timeout: 15000,
    });

    await addToCartButton.click();

    // Đợi thanh thông báo thành công của nopCommerce xuất hiện thay cho waitForTimeout cứng
    const successBar = page.locator('#bar-notification .bar-notification.success').first();
    await successBar.waitFor({
        state: 'visible',
        timeout: 15000,
    });

    // Step 7: Verify cart count increased
    const cartCountAfter = await getCartCount(page);
    console.log(`VU ${__VU} | Cart before: ${cartCountBefore} | Cart after: ${cartCountAfter}`);

    const addedSuccessfully = cartCountAfter > cartCountBefore;
    addToCartSuccess.add(addedSuccessfully);

    check(addedSuccessfully, {
        'Cell phone successfully added to cart': (value) => value === true,
    });

    if (!addedSuccessfully) {
        throw new Error(`Add to Cart failed. Before: ${cartCountBefore}, After: ${cartCountAfter}`);
    }

    // Đóng thanh notification ngay sau khi xác nhận để không che header
    await closeNotificationIfVisible(page);
}

// ========================================
// 7. MAIN TEST
// ========================================

export default async function () {
    if (accounts.length === 0) {
        throw new Error('No accounts found in register_accounts.csv');
    }

    if (accounts.length < VUS) {
        throw new Error(`Please provide at least ${VUS} accounts for ${VUS} VUs.`);
    }

    const page = await browser.newPage();

    // Mỗi VU dùng một tài khoản riêng
    const account = accounts[__VU - 1];

    // VU lẻ = Chỉ xem Camera | VU chẵn = Xem Cell phone & Add to Cart
    const isViewOnlyUser = __VU % 2 === 1;

    try {
        // ====================================
        // STEP 1: LOGIN
        // ====================================

        await page.goto('http://localhost:5000/login');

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

        await clickAndWaitVisible(page, loginButton, logoutLink);

        const isLoggedIn = await logoutLink.isVisible();
        loginSuccess.add(isLoggedIn);

        check(isLoggedIn, {
            'Login successful': (value) => value === true,
        });

        if (!isLoggedIn) {
            throw new Error(`Login failed: ${account.email}`);
        }

        console.log(`VU ${__VU}: Login successful`);

        // ====================================
        // STEP 2-5: BROWSE PRODUCT
        // ====================================

        if (isViewOnlyUser) {
            await browseCamera(page);
        } else {
            await browseCellPhone(page);

            // ====================================
            // STEP 6: SHOPPING CART
            // ====================================

            // Đảm bảo thanh thông báo đã đóng trước khi click giỏ hàng
            await closeNotificationIfVisible(page);

            const cartLink = page.locator('a.ico-cart').first();
            const cartHeading = page.getByRole('heading', {
                name: /Shopping cart/i,
            }).first();

            await clickAndWaitVisible(page, cartLink, cartHeading);

            const cartLoaded = await cartHeading.isVisible();
            cartSuccess.add(cartLoaded);

            check(cartLoaded, {
                'Shopping cart page displayed': (value) => value === true,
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

        await clickAndWaitVisible(page, currentLogoutLink, loginLink);

        const isLoggedOut = await loginLink.isVisible();
        logoutSuccess.add(isLoggedOut);

        check(isLoggedOut, {
            'Logout successful': (value) => value === true,
        });

        console.log(`VU ${__VU} | Iteration ${__ITER + 1} | Completed`);
    } catch (error) {
        console.error(`VU ${__VU} | Iteration ${__ITER + 1} failed: ${error}`);
        throw error;
    } finally {
        await page.close();
    }
}