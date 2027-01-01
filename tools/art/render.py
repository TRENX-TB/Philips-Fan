"""Render the pictures in public/ from their vector sources, with Chrome (needs playwright and Pillow).

  python3 render.py ../../public

- icon.svg: the Home Screen icon and favicons, and docs/icon.png
- fan.svg:  fan.webp, the picture of the fan. Run `npm run build` afterwards, so the page asks for the new one
"""
import asyncio
import io
import pathlib
import sys

from PIL import Image, ImageDraw
from playwright.async_api import async_playwright

out, here = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent
icon, fan = (here / 'icon.svg').read_text(), (here / 'fan.svg').read_text()
# maskable: smaller, so the fan stays inside the safe circle; the tab icon: larger on the same ground
at = '<g id="fan">'
assert at in icon
maskable = icon.replace(at, '<g id="fan" transform="translate(512 512) scale(.8) translate(-512 -503)">')
tab = icon.replace(at, '<g id="fan" transform="translate(512 512) scale(1.12) translate(-512 -503)">')


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome')

        async def render(svg, w, h):
            page = await browser.new_page(viewport={'width': w, 'height': h})
            await page.set_content(f'<style>html,body{{margin:0;background:none}}svg{{display:block;width:{w}px;height:{h}px}}</style>{svg}')
            png = await page.screenshot(omit_background=True)
            await page.close()
            return Image.open(io.BytesIO(png))

        for name, svg, px in [('apple-touch-icon', icon, 180), ('icon-192', icon, 192), ('icon-512', icon, 512), ('icon-maskable-512', maskable, 512), ('favicon-32', tab, 32)]:
            (await render(svg, px, px)).convert('RGB').save(out / f'{name}.png', optimize=True)
        (await render(tab, 256, 256)).convert('RGB').save(out / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
# the README's: the same with round corners
        big, corners = await render(icon, 512, 512), Image.new('L', (2048, 2048))
        ImageDraw.Draw(corners).rounded_rectangle((0, 0, 2047, 2047), 460, fill=255)
        big.putalpha(corners.resize((512, 512), Image.LANCZOS))
        big.save(out.parent / 'docs' / 'icon.png', optimize=True)
        (await render(fan, 485, 1600)).save(out / 'fan.webp', quality=90, method=6)
        await browser.close()

asyncio.run(main())
