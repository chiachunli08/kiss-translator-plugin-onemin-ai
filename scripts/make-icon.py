#!/usr/bin/env python3
"""產生外掛圖示 (128x128 PNG)：藍綠漸層圓角方塊 + 白色 1min AI 字樣。"""
from PIL import Image, ImageDraw, ImageFont

S = 512  # 超取樣後縮小，邊緣更平滑
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
grad = Image.new("RGBA", (S, S))
gd = ImageDraw.Draw(grad)
c1, c2 = (37, 99, 235), (6, 182, 212)  # #2563EB -> #06B6D4
for y in range(S):
    for_x = y / (S - 1)
    for x in range(0, S, 8):
        t = (x / (S - 1) + for_x) / 2
        col = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,)
        gd.rectangle([x, y, x + 7, y], fill=col)

mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=112, fill=255)
img.paste(grad, (0, 0), mask)

d = ImageDraw.Draw(img)
# 左上柔光
glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse([-140, -180, 360, 260], fill=(255, 255, 255, 42))
img.alpha_composite(Image.composite(glow, Image.new("RGBA", (S, S), (0, 0, 0, 0)), mask))

bold = "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
f_main = ImageFont.truetype(bold, 168)
f_sub = ImageFont.truetype(bold, 92)

def center_text(text, font, cy, fill=(255, 255, 255, 255)):
    box = d.textbbox((0, 0), text, font=font)
    w, h = box[2] - box[0], box[3] - box[1]
    d.text((S / 2 - w / 2 - box[0], cy - h / 2 - box[1]), text, font=font, fill=fill)

center_text("1min", f_main, 208)
# 底部小膠囊 AI
pill_w, pill_h = 190, 92
px, py = (S - pill_w) // 2, 336
d.rounded_rectangle([px, py, px + pill_w, py + pill_h], radius=46, fill=(255, 255, 255, 38))
d.rounded_rectangle([px, py, px + pill_w, py + pill_h], radius=46, outline=(255, 255, 255, 150), width=4)
box = d.textbbox((0, 0), "AI", font=f_sub)
d.text((S / 2 - (box[2] - box[0]) / 2 - box[0], py + pill_h / 2 - (box[3] - box[1]) / 2 - box[1]), "AI", font=f_sub, fill=(255, 255, 255, 255))

out = img.resize((128, 128), Image.LANCZOS)
out.save("src/assets/icon.png", "PNG", optimize=True)
print("icon written:", out.size)
