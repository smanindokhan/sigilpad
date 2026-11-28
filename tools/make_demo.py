"""Builds the in-browser demo of the real app for the website.

    python tools/make_demo.py

Takes src/index.html (the actual app) and writes site/demo/index.html: the same page with a stand-in for the
Tauri calls (site/demo/tauri-shim.js) loaded first, and the window buttons hidden. Run it again after every
change to src/index.html, then commit site/demo/.
"""
import json
import os
import re
import shutil

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = open(os.path.join(root, 'src', 'index.html'), encoding='utf-8').read()
version = json.load(open(os.path.join(root, 'src-tauri', 'tauri.conf.json'), encoding='utf-8'))['version']

head = (
    '<meta name="robots" content="noindex">\n'
    f'<script>window.__DEMO_VERSION__ = "{version}";</script>\n'
    '<script src="tauri-shim.js"></script>\n'
    '<style>#winbtns { display: none !important; }</style>\n'
)
assert src.startswith('<!doctype html>\n<meta charset="utf-8">')
out = src.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + head, 1)
assert 'tauri-shim.js' in out

# The full-size window needs a real window, so in the browser demo its button is locked and says so.
lock_css = '<style>#modeBtn { opacity: .45; cursor: not-allowed; }</style>\n'
lock_js = '''<script>
  modeBtn.onclick = () => toastMsg('The full-size window is available in the desktop app.');
  modeBtn.title = 'Full-size window: available in the desktop app';
</script>
'''
assert out.rstrip().endswith('</script>')
out = out.rstrip('\n') + '\n' + lock_css + lock_js

demo = os.path.join(root, 'site', 'demo')
os.makedirs(demo, exist_ok=True)
open(os.path.join(demo, 'index.html'), 'w', encoding='utf-8', newline='').write(out)
shutil.copy(os.path.join(root, 'src', 'logo.png'), os.path.join(demo, 'logo.png'))
print('site/demo/index.html written for version', version)
