"""Вписывает имя и дату в шаблон сертификата.

Проверить расположение без Telegram:
    python certificate.py "Алия Каримова"    -> создаст preview.png
"""

import io
import sys
from datetime import date
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = Path(__file__).resolve().parent
TEMPLATE = BASE / "template.png"
FONT = BASE / "fonts" / "DejaVuSerif-Bold.ttf"

# Где и как писать. x, max_width — доли ширины шаблона; y, size — доли высоты.
# Точка (x, y) — середина строки по горизонтали и линия, на которой стоят буквы.
NAME = {"x": 0.5, "y": 0.53, "max_width": 0.72, "size": 0.075, "color": "#5a2d0c"}
DATE = {"x": 0.27, "y": 0.81, "max_width": 0.22, "size": 0.032, "color": "#3b2a1a"}


def _write(image: Image.Image, text: str, spec: dict) -> None:
    draw = ImageDraw.Draw(image)
    size = round(image.height * spec["size"])
    font = ImageFont.truetype(str(FONT), size)
    # Длинное имя уменьшаем, чтобы оно не вылезло за поле.
    while size > 10 and draw.textlength(text, font=font) > image.width * spec["max_width"]:
        size -= 2
        font = ImageFont.truetype(str(FONT), size)
    position = (image.width * spec["x"], image.height * spec["y"])
    draw.text(position, text, font=font, fill=spec["color"], anchor="ms")


def render(name: str, day: date) -> bytes:
    """Возвращает готовый сертификат в формате PNG."""
    with Image.open(TEMPLATE) as template:
        image = template.convert("RGB")
    _write(image, name, NAME)
    _write(image, day.strftime("%d.%m.%Y"), DATE)
    result = io.BytesIO()
    image.save(result, "PNG")
    return result.getvalue()


if __name__ == "__main__":
    sample = sys.argv[1] if len(sys.argv) > 1 else "Алия Каримова"
    (BASE / "preview.png").write_bytes(render(sample, date.today()))
    print(f"Готово: {BASE / 'preview.png'}")
