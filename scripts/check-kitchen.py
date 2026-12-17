import os
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'))
    for width in [412, 1366]:
        page = b.new_page(viewport={'width': width, 'height': 860}, has_touch=True)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://localhost:3000/')
        page.locator('main[aria-busy=false]').wait_for()

        def click(label):
            page.get_by_role('button', name=label, exact=True).first.click()

        def check(label):
            expect(page.locator('body')).to_contain_text(label)

        def swipe(sel):
            el = page.locator(sel).bounding_box()
            x, y = (el['x'] + el['width'] * 0.7, el['y'] + el['height'] * 0.5)
            if width == 412:
                cdp = page.context.new_cdp_session(page)
                for event, dx in [('touchStart', 0), ('touchMove', 50), ('touchMove', 100), ('touchEnd', 100)]:
                    cdp.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': [] if event == 'touchEnd' else [{'x': x - dx, 'y': y}]})
                cdp.detach()
                return
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x - 100, y, steps=8)
            page.mouse.up()
        swipe('.feature')
        expect(page.locator('.feature h2')).to_have_text('Peanut Sesame Noodles')
        click('Previous recipe')
        click('Save Crispy Chickpea Bowl')
        click('Try this recipe')
        click('Increase servings')
        check('360 g cooked chickpeas')
        click('Add unchecked')
        click('Add to plan')
        page.get_by_role('dialog').get_by_text('Add to plan', exact=True).click()
        check('3 servings')
        click('My Kitchen')
        click('Shopping list')
        check('360 g cooked chickpeas')
        page.get_by_role('checkbox').first.check()
        click('Clear purchased')
        click('Pantry')
        page.get_by_label('New item').fill('chickpeas')
        click('Add item')
        click('Find recipes')
        assert page.locator('.card').count() == 2
        click('Saved recipes')
        page.locator('.card').first.click()
        click('Start cooking')
        swipe('.steps')
        check('Step 2 of 5')
        click('Set timer')
        click('Start timer')
        expect(page.get_by_role('timer')).to_be_visible()
        click('Pause timer')
        click('Resume timer')
        click('Dismiss timer')
        click('I’m stuck')
        check('crowding')
        page.get_by_role('dialog').get_by_role('textbox').fill('My sauce is too salty')
        click('Send question')
        check('unsalted')
        click('Close')
        for i in range(3):
            click('Next step')
        click('Finish cooking')
        click('View cooked recipes')
        check('Crispy Chickpea Bowl')
        page.reload()
        page.locator('main[aria-busy=false]').wait_for()
        click('Meal Plan')
        check('3 servings')
        click('Explore')
        page.get_by_label('Search recipes').fill('basil')
        check('Zucchini Basil Soup')
        click('Sira')
        click('A quick dinner for two')
        check('Start cooking')
        assert not errors, errors
        print('PASS', width, flush=True)
