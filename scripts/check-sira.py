"""Exercise the real bundled semantic model and multi-turn conversation."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'))
    page = browser.new_page(viewport={'width': 375, 'height': 812}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(os.getenv('BASE_URL', 'http://localhost:3000/'))
    page.locator('main[aria-busy=false]').wait_for()
    page.get_by_role('button', name='Not now',exact=True).click()
    with page.expect_response(lambda r: 'potion-base' in r.url and r.ok):
        page.get_by_role('button', name='Talk to Sira').click()

    dialog = page.get_by_role('dialog')
    cases = [
        ('I have noodles and 20 minutes', 'Peanut Sesame Noodles'),
        ('Another option', 'last match'),
        ('Ingredients for four', '360 g wheat noodles'),
        ('What can I substitute for paneer?', 'tofu'),
        ('My sauce is too salty', 'unsalted'),
        ('How do I fix a split sauce?', 'Whisk'),
        ('I have noodles and 30 minutes', 'Peanut Sesame Noodles'),
        ('Another option', 'Miso Egg Ramen'),
    ]
    for i, (question, expected) in enumerate(cases):
        dialog.get_by_role('textbox').fill(question)
        dialog.get_by_role('textbox').press('Enter')
        expect(dialog.locator('.response').nth(i)).to_contain_text(expected, timeout=12000)

    expect(dialog.get_by_text('Sira · Recipe finder')).to_be_visible()
    dialog.get_by_text('New chat').click()
    expect(dialog.locator('.exchange')).to_have_count(0)
    assert not errors, errors
    print('PASS local model, follow-ups, servings, substitutions, troubleshooting and reset')
