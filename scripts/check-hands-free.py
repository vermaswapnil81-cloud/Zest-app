"""Use Chromium synthetic mic audio. Stub only recognition transcripts and speech playback."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv('BASE_URL', 'http://localhost:3000/')
speech = """
window.spoken = []
window.tracks = []
const capture = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
navigator.mediaDevices.getUserMedia = async (...args) => {
    const stream = await capture(...args)
    window.tracks.push(...stream.getTracks())
    return stream
}
window.SpeechRecognition = class {
    start() { window.listener=this; this.onstart?.() }
    abort() { if (window.listener===this) window.listener=null }
}
window.input = text => {
    const target=window.listener
    window.listener=null
    if (text) target.onresult({results:[[{transcript:text}]]})
    else target.onerror({error:'no-speech'})
    target.onend()
}
speechSynthesis.speak = u => { spoken.push(u.text); setTimeout(()=>u.onend?.(),20) }
"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),
                          args=['--use-fake-device-for-media-stream'])
    page = b.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce',
                      permissions=['microphone'], has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(speech)
    page.set_default_timeout(10000)
    page.goto(base)
    page.locator('main[aria-busy=false]').wait_for()
    dialog=page.get_by_role('dialog')
    expect(dialog).to_contain_text('Let Sira hear you')
    assert page.evaluate('tracks.length===0')
    dialog.get_by_role('button', name='Enable microphone').click()
    page.wait_for_function('!!window.listener')
    assert page.evaluate("tracks.length===1 && tracks.every(t=>t.readyState==='ended')")
    def say(text, expected=None):
        page.wait_for_function('!!window.listener')
        index = page.evaluate('spoken.length')
        page.evaluate('text => input(text)',text)
        if expected:
            page.wait_for_function('n=>spoken.length>n',arg=index)
            reply = page.evaluate('spoken.at(-1)')
            assert expected.lower() in reply.lower(), (text, reply)
    say('Check microphone','hear you')
    say('What can I say','open saved recipes')
    say('Close','closed')
    say('Search for noodles','peanut sesame')
    say('Open the first one','peanut sesame')
    say('Go back','recipes')
    say('Go home','Sira')
    say('Something with paneer','two ideas')
    say('One','butter masala')
    say('Set servings to four','500 g paneer')
    say('Check paneer','checked')
    say('Uncheck paneer','unchecked')
    say('Save this recipe','saved')
    say('Add ingredients to my shopping list','shopping list')
    say('Plan for tomorrow dinner','planned')
    say('Start cooking','tomatoes')
    say('What should it look like?', 'smooth pink-red')
    expect(dialog.locator('.stepArt')).to_have_attribute('src','/assets/steps/butter-paneer-1.webp')
    say('Close','closed')
    say('Set a timer for one minute and thirty seconds','1 minute and 30 seconds')
    say('Pause the timer','paused')
    say('Resume timer','running')
    say('Cancel timer','stopped')
    say('',None)
    say('Hey Sira, next step','ginger')
    say('Repeat','ginger')
    say('I’m stuck','bubbles')
    say('पिछला स्टेप','tomatoes')
    page.wait_for_function('!!window.listener')
    box = page.locator('.steps').bounding_box()
    cdp = page.context.new_cdp_session(page)
    for event, x in [('touchStart',310),('touchMove',230),('touchMove',150),('touchEnd',150)]:
        cdp.send('Input.dispatchTouchEvent', {'type':event,'touchPoints':[] if event=='touchEnd'
                                             else [{'x':x,'y':box['y']+40}]})
    expect(page.get_by_text('Step 2 of 5')).to_be_visible()
    assert 'ginger' in page.evaluate('spoken.at(-1)')
    say('Exit cooking','saved your place')
    say('Resume cooking','ginger')
    say('Open saved recipes','butter masala')
    say('Plan my week','proposed')
    say('Shuffle','confirm plan')
    say('Confirm plan','added')
    say('Show Monday','lunch')
    say('Add breakfast','number')
    say('One','added')
    say('Remove breakfast','removed')
    say('Shop this week','groceries')
    say('Open my shopping list','opening')
    say('Check item one','checked')
    say('Move purchased to pantry','purchases')
    say('Add chickpeas to my pantry','pantry')
    say('Find recipes from my pantry','number')
    say('Open the second one','start cooking')
    say('Go home','Sira')
    say('Update preferences')
    page.wait_for_url('**/welcome')
    page.wait_for_function('!!window.listener && spoken.at(-1).includes("Hinglish")')
    for answer in ['English','Beginner','Vegetarian','I am allergic to milk','Mushrooms and onions','Confirm']:
        say(answer)
    page.wait_for_url(base.rstrip('/')+'/')
    page.wait_for_function('!!window.listener && spoken.at(-1).includes("Welcome back")')
    expect(page.locator('.foodNotice')).to_be_visible()
    say('Search for paneer','no matches')
    say('Go home','Sira')
    say('Recommend a recipe','start cooking')
    say('Go home','Sira')
    say('')
    say('Mute')
    page.wait_for_timeout(500)
    assert page.evaluate("!window.listener && tracks.every(t=>t.readyState==='ended')")
    assert not errors, errors
    print('PASS synthetic input, speech controls, standby, swipes, spoken guidance and mute')
    page.get_by_role('button', name='Enable microphone').click()
    dialog.get_by_text('Test microphone').click()
    expect(page.get_by_text('Sound detected.',exact=False)).to_be_visible(timeout=11000)
    assert page.evaluate("tracks.length===2 && tracks.every(t=>t.readyState==='ended')")
    page.reload()
    page.locator('main[aria-busy=false]').wait_for()
    page.context.clear_permissions()
    page.evaluate("() => { navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')} }")
    dialog.get_by_role('button',name='Enable microphone').click()
    expect(dialog.get_by_role('alert')).to_contain_text('permission')
    assert not errors, errors
    print('PASS permission denial fallback')
    page.context.grant_permissions(['microphone'])
    page.reload()
    dialog.get_by_role('button',name='Enable microphone').click()
    page.wait_for_function('!!window.listener')
    page.evaluate("""() => {
        Object.defineProperty(document, 'hidden', {configurable:true, value:true})
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    page.wait_for_function('!window.listener')
    page.evaluate("""() => {
        delete document.hidden
        document.dispatchEvent(new Event('visibilitychange'))
    }""")
    page.wait_for_timeout(800)
    assert page.evaluate("!window.listener && tracks.every(t=>t.readyState==='ended')")
    assert not errors, errors
    print('PASS hiding the tab stops recognition and returning leaves it muted')
