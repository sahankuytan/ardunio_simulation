"""python test.py (Playwright ve Chromium gerekir)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil

from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0), Handler)
Thread(target=server.serve_forever,daemon=True).start()
root=f"http://127.0.0.1:{server.server_port}"
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    for width in (375, 1280):
        page.set_viewport_size(dict(width=width, height=820))
        for k in 'led trafik rgb pot button ldr smart buzzer servo sensor quiz'.split():
            page.goto(f'{root}/{k}.html')
            page.wait_for_timeout(80)
            assert not errors, (k, errors)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,k)
            page.wait_for_function("document.querySelector('#code').textContent.length>0",timeout=2000)
            assert page.text_content('#pins'),k

            assert page.evaluate("""() => {
              for(const fault of [
                b=>b.wires.pop(),
                b=>b.wires.push(['5V','GND']),
                b=>b.wires.push(['f2','f2']),
                b=>b.parts[0].pins.reverse(),
                b=>b.paths[0].nodes.splice(1,0,'j22')
              ]){
                const b=layout(kind)
                fault(b)
                try{ inspect(kind,b);return false }catch{}
              }
              const net=RoboBreadboard.validate([],[])
              return net.connected('a1','e1')&&!net.connected('e1','f1')&&
                !net.connected('a1','a2')&&net.connected('+1','+22')&&
                !net.connected('+1','-1')&&!RoboBreadboard.validate([['5V','a1'],['e1','GND']],[]).ok
            }"""),k
            def set_value(id, v):
                page.locator('#'+id).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input"))}',v)
            if k in ('led','trafik'):
                page.click('#play')
                page.click('#reset')
                page.uncheck('#show')
                assert not page.is_visible('#strips')
                set_value('r',25)
                page.wait_for_function("document.querySelector('#code').textContent.includes('20000')")
                set_value('r',0)
                page.click('#play')
                page.wait_for_function("document.querySelector('#status').textContent.includes('"+('LOW' if k=='led' else 'D10')+"')",timeout=3000)
            elif k=='rgb':
                page.click('[data-rgb="255,255,0"]')
                page.click('#check')
                assert 'Doğru' in page.inner_text('#feedback')
                for id in 'rgb':
                    for n in (0,127,255):
                        set_value(id,n)
                        assert f'analogWrite({9+"rgb".index(id)}, {n})' in page.inner_text('#code')
            else:
                if k=='button':
                    page.click('#press')
                    assert page.inner_text('#out')=='255'
                if k=='buzzer':page.click('#sound')
                default=page.get_attribute('#v','value')
                cases={'sensor':[(2,255),(19,255),(20,0),(200,0)],
                       'button':[(0,0),(1,255)],'servo':[(0,0),(90,90),(180,180)],
                       'buzzer':[(0,0),(1,31),(2000,2000)]}
                for v,n in cases.get(k,[(0,0),(512,127),(1023,255)] if k in ['quiz','pot'] else [(0,255),(399,255),(400,0),(1023,0)]):
                    set_value('v',v)
                    assert page.inner_text('#out')==str(n),(k,v)
                    if n in [0,255] and page.locator('#flow0').count():
                        assert page.get_attribute('#flow0','visibility')==('visible' if n else 'hidden')
                if k=='smart':
                    set_value('v',410)
                    set_value('limit',411)
                    assert page.inner_text('#out')=='255' and '<411' in page.inner_text('#code')
                page.click('#pause')
                page.click('#reset')
                assert page.input_value('#v')==default
                if k=='buzzer':page.click('#sound')
                if k=='quiz':
                    for i in [1,0,1,2,1,0]:
                        page.locator('#test button').nth(i).click()
                        page.locator('#test button').last.click()
                    assert '6 / 6' in page.inner_text('#test')
                    page.click('#test button')
            assert not errors, (k,errors)
            print(width,k,'OK')
        page.goto(root+'/index.html')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.locator('[data-sim]').count()==11
        page.fill('#search','buzzer')
        assert page.locator('[data-sim]').count()==1
        page.fill('#search','')
        for key in page.locator('[data-sim]').evaluate_all('(all)=>all.map(el=>el.dataset.sim)'):
            page.click(f'[data-sim="{key}"]')
            frame=page.frame_locator('#frame')
            frame.locator('#board').wait_for()
            assert frame.locator('body').get_attribute('data-kind')==('trafik' if key=='traffic' else key)
            assert frame.locator('#pins').text_content()
            page.click('#close')
        assert not errors, errors
        print(width,'index OK')
    browser.close()
