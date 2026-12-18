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
    page.get_by_role('button', name='Enable microphone').click()
    dialog = page.get_by_role('dialog')
    dialog.get_by_text('Test microphone').click()
    expect(page.get_by_text('Sound detected.', exact=False)).to_be_visible(timeout=11000)
    assert page.evaluate("tracks.length===1 && tracks.every(t=>t.readyState==='ended')")
    dialog.get_by_role('button', name='Enable microphone').click()
    def say(text, expected=None):
        page.wait_for_function('!!window.listener')
        index = page.evaluate('spoken.length')
        page.evaluate('text => input(text)',text)
        if expected:
            page.wait_for_function('n=>spoken.length>n',arg=index)
            reply = page.evaluate('spoken.at(-1)')
            assert expected.lower() in reply.lower(), (text, reply)
    say('Check microphone','hear you')
    say('Something with paneer','two ideas')
    say('One','butter masala')
    say('Save this recipe','saved')
    say('Add ingredients to my shopping list','shopping list')
    say('Plan for tomorrow dinner','planned')
    say('Start cooking','tomatoes')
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
    say('Mute')
    page.wait_for_timeout(500)
    assert page.evaluate("!window.listener && tracks.every(t=>t.readyState==='ended')")
    assert not errors, errors
    print('PASS synthetic input, speech controls, standby, swipes, spoken guidance and mute')
    page.reload()
    page.locator('main[aria-busy=false]').wait_for()
    page.context.clear_permissions()
    page.evaluate("() => { navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')} }")
    page.get_by_role('button', name='Enable microphone').click()
    dialog.get_by_role('button',name='Enable microphone').click()
    expect(dialog.get_by_role('alert')).to_contain_text('permission')
    assert not errors, errors
    print('PASS permission denial fallback')
