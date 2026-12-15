from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("path", type=Path, nargs="?", default=Path("dist/HemAgain.html"))
parser.add_argument("--channel")
parser.add_argument("--screens", type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=args.channel)
    page = browser.new_page(offline=True, viewport={"width": 1400, "height": 950})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(args.path.resolve().as_uri())
    loc = page.locator
    for width in (1400, 1024, 820, 320, 390):
        page.set_viewport_size({"width":width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if args.screens and width in (1400,390):
            args.screens.mkdir(exist_ok=True, parents=True)
            img = "preview.png" if width == 1400 else "mobile.png"
            page.screenshot(path=args.screens / img, full_page=True)
    assert "270" in loc("#counts").inner_text()
    loc("#unpick").click()
    assert loc("#list .row").count() == 6
    assert "276" in loc("#list .row").first.inner_text()
    loc("#sequence .close").click()
    loc("#primary").click()
    assert "I3" in loc("#current").locator("..").locator("..").inner_text()
    loc("#primary").click()
    assert "271" in loc("#counts").inner_text()
    assert loc("#front").get_attribute("aria-pressed") == "true"
    loc("#flip").check()
    loc("#undo").click()
    loc("#primary").click()
    assert loc("#back").get_attribute("aria-pressed") == "true"
    loc("#view").click()
    assert loc("#list .row").count() == 340
    loc("#sequence .close").click()
    loc("#preview").click()
    assert "返回" in loc("#preview").inner_text()
    loc("#preview").click()
    loc("#colors button").nth(2).click()
    with page.expect_download() as download:
        loc("#save").click()
    exported = download.value.path()
    record = json.loads(exported.read_text(encoding="utf8"))
    assert record["floss"] == 2 and len(record["path"]) == 272
    page.set_viewport_size(dict(width=1200,height=900))
    loc("#pattern").select_option("2")
    loc("#replace").click()
    assert "雪花" in loc("#title").inner_text()
    loc("#design").click()
    loc("#new").click()
    def plot(x,y):
        box=loc("#cloth").bounding_box()
        loc("#cloth").click(position=dict(x=(80+82*x)/1800*box["width"],y=(80+82*y)/1464*box["height"]))
    plot(2,2)
    plot(3,2)
    plot(5,5)
    plot(5,6)
    loc("#accept").click()
    assert "不连通" in loc("#warning").inner_text()
    loc("#penUndo").click()
    loc("#accept").click()
    assert "2 针" in loc("#counts").inner_text()
    plot(3,2)
    loc("#primary").click()
    assert "已完成" in loc("#headline").inner_text()
    loc("#file").set_input_files(exported)
    loc("#replace").click()
    assert "271" in loc("#counts").inner_text()
    page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
    page.emulate_media(media="print")
    assert loc("#paper .row").count() == 340
    assert loc("#paper img").is_visible() and not loc("main").is_visible()
    assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")
    assert not errors, errors
    browser.close()
    print("PASS offline desktop, mobile, interactions and exports")
