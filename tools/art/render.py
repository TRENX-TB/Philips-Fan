"""Render the pictures in public/ from their vector sources, with Chrome (needs playwright and Pillow).

  python3 render.py ../../public

- icon.svg: the Home Screen icon and favicons
- fan.svg:  fan.webp, the picture of the fan. Run `npm run build` afterwards, so the page asks for the new one
"""
import asyncio
import io
import pathlib
import sys

from PIL import Image
from playwright.async_api import async_playwright

out, here = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent
icon, fan = (here / 'icon.svg').read_text(), (here / 'fan.svg').read_text()
# maskable: the fan at 80 % so it stays inside the safe circle; the tab icon: the fan larger on the same ground
at = '<g id="fan" transform="translate(0 27)">'
maskable = icon.replace(at, '<g id="fan" transform="translate(512 512) scale(.78) translate(-512 -485)">')
tab = icon.replace(at, '<g id="fan" transform="translate(512 512) scale(1.16) translate(-512 -485)">')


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
        (await render(fan, 485, 1600)).save(out / 'fan.webp', quality=90, method=6)
        await browser.close()

asyncio.run(main())
