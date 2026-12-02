import { expect, test } from "@playwright/test";

test.describe("login experience", () => {
  test("shows the login form and browser-required fields", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    const email = page.getByLabel("Correo electrónico");
    const password = page.getByLabel("Contraseña");
    await expect(email).toBeVisible();
    await expect(password).toBeVisible();
    await expect(email).toHaveAttribute("required", "");
    await expect(password).toHaveAttribute("required", "");
  });

  test("keeps the form usable without horizontal overflow", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    const viewportWidth = page.viewportSize()?.width;
    const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(viewportWidth).toBeDefined();
    expect(documentWidth).toBeLessThanOrEqual(viewportWidth!);
    await expect(page.getByLabel("Correo electrónico")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ingresar" })).toBeVisible();
  });

  test("explains invalid credentials and marks the email field", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Ingresar" }).click();

    await expect(page.locator('p[role="alert"]')).toContainText(
      "Revisa los campos indicados",
    );
    await expect(page.getByLabel("Correo electrónico")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  test("returns from signup to the sign-in flow", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "¿Eres nuevo? Crear cuenta" }).click();
    await expect(page.getByRole("heading", { name: "Crear una cuenta" })).toBeVisible();
    await page.getByRole("button", { name: "Ya tengo cuenta" }).click();
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });
});
