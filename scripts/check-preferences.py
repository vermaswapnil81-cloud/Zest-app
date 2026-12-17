import os
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'))
    page=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(os.getenv('BASE_URL','http://localhost:3000/').rstrip('/') + '/welcome')
    page.wait_for_timeout(1000)
    page.get_by_text('Use text instead').click()
    for i,answer in enumerate(['English','I’m a beginner','Vegan','No known allergies','None','Yes, that’s right']):
        page.get_by_text('“'+answer+'”',exact=True).wait_for()
        page.get_by_text('“'+answer+'”',exact=True).click()
    page.locator('main[aria-busy=false]').wait_for()
    page.get_by_role('button',name='Explore',exact=True).click()
    expect(page.get_by_text('Matar Paneer',exact=True)).to_have_count(0)
    page.get_by_role('button',name='Profile').click()
    page.get_by_text('Clear cooking preferences').click()
    page.get_by_role('button',name='Close',exact=True).click()
    expect(page.get_by_text('Matar Paneer',exact=True)).to_be_visible()
    assert not errors,errors
    print('PASS guest setup', flush=True)
