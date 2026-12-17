export async function browseCategories(page, categories) {
  for (const category of categories) {
    await Promise.all([
      page.waitForNavigation(),
      page
        .getByRole('link', {
          name: `Picture for category ${category}`,
          exact: true,
        })
        .click(),
    ]);
  }
}

export async function openProductDetails(page, productName) {
  await Promise.all([
    page.waitForNavigation(),
    page
      .getByRole('link', { name: productName, exact: true })
      .click(),
  ]);

  return page
    .getByRole('heading', { name: productName, exact: true })
    .isVisible();
}
