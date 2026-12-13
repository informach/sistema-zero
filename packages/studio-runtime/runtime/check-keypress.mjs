// Extracted unchanged from the executor for a deterministic regression proof.
export async function pressKey(page, key, holdMs, paint) {
  await page.keyboard.down(key)
  try {
    await page.waitForTimeout(holdMs)
  } finally {
    await page.keyboard.up(key)
  }
}
