"""Бот, выдающий сертификаты участникам группы или канала.

Путь человека: подал заявку -> нажал «Хочу сертификат» -> админ принял ->
бот спросил имя и фамилию -> человек подтвердил -> бот прислал сертификат.
"""

import asyncio
import logging
import os
import re
import sqlite3
import unicodedata
from contextlib import suppress
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from aiogram import Bot, Dispatcher, F, Router
from aiogram.exceptions import TelegramAPIError, TelegramBadRequest
from aiogram.filters import JOIN_TRANSITION, ChatMemberUpdatedFilter, Command, CommandStart
from aiogram.types import (
    BufferedInputFile,
    CallbackQuery,
    ChatJoinRequest,
    ChatMemberUpdated,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    Message,
    ReplyKeyboardMarkup,
    ReplyKeyboardRemove,
)

from certificate import render

log = logging.getLogger("certbot")

TOKEN = os.getenv("CERT_BOT_TOKEN")
CHAT_ID = int(os.getenv("CERT_CHAT_ID") or 0)
TIMEZONE = ZoneInfo(os.getenv("CERT_TIMEZONE") or "Europe/Moscow")
DB_PATH = os.getenv("CERT_DB") or str(Path(__file__).with_name("certificates.db"))

# Сколько раз можно получить сертификат: первый и одно исправление опечатки.
MAX_ISSUES = 2

WANT = "Хочу сертификат"
ASK_NAME = (
    "Напишите, пожалуйста, имя и фамилию, чтобы мы оформили вам сертификат. "
    "Например: Алия Каримова"
)
NOT_MEMBER_YET = (
    "Отлично! Как только администратор примет вашу заявку, я напишу. "
    "Если вы ещё не подавали заявку, сначала подайте её."
)
NO_MORE = "Сертификат уже выдан. Если в нём ошибка, напишите администратору."

# Латиница и кириллица (включая казахские буквы), дефис и апострофы внутри слова.
_LETTER = "A-Za-zÀ-ÖØ-öø-ɏЀ-ҁҊ-ԯ"
_WORD = re.compile(rf"^[{_LETTER}]+(?:[-'‘’ʻʼ`][{_LETTER}]*)*$")


def normalize_name(text: str) -> str | None:
    """Приводит имя в порядок или возвращает None, если это не имя и фамилия."""
    words = unicodedata.normalize("NFC", text or "").split()
    name = " ".join(words)
    if not 2 <= len(words) <= 4 or len(name) > 60:
        return None
    if not all(_WORD.match(word) for word in words):
        return None
    if name.islower() or name.isupper():
        name = " ".join("-".join(p.capitalize() for p in w.split("-")) for w in words)
    return name


class Store:
    """Кто что подтверждает и кому сертификат уже выдан. Переживает перезапуск."""

    def __init__(self, path: str):
        self.db = sqlite3.connect(path)
        with self.db:
            self.db.execute(
                "CREATE TABLE IF NOT EXISTS users ("
                "id INTEGER PRIMARY KEY, pending TEXT, message_id INTEGER, "
                "issued INTEGER NOT NULL DEFAULT 0, issued_on TEXT)"
            )

    def issued(self, user_id: int) -> tuple[int, date | None]:
        row = self.db.execute(
            "SELECT issued, issued_on FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if not row:
            return 0, None
        return row[0], date.fromisoformat(row[1]) if row[1] else None

    def set_pending(self, user_id: int, name: str, message_id: int) -> None:
        with self.db:
            self.db.execute(
                "INSERT INTO users (id, pending, message_id) VALUES (?, ?, ?) "
                "ON CONFLICT(id) DO UPDATE SET pending = excluded.pending, "
                "message_id = excluded.message_id",
                (user_id, name, message_id),
            )

    def claim(self, user_id: int, message_id: int) -> str | None:
        """Забирает имя на подтверждение; второе нажатие той же кнопки получит None."""
        row = self.db.execute(
            "SELECT pending FROM users WHERE id = ? AND message_id = ?",
            (user_id, message_id),
        ).fetchone()
        if not row or not row[0]:
            return None
        with self.db:
            self.db.execute("UPDATE users SET pending = NULL WHERE id = ?", (user_id,))
        return row[0]

    def mark_issued(self, user_id: int, day: date) -> None:
        with self.db:
            self.db.execute(
                "UPDATE users SET issued = issued + 1, issued_on = ? WHERE id = ?",
                (day.isoformat(), user_id),
            )


store = Store(DB_PATH)
router = Router()
setup_router = Router()
private = F.chat.type == "private"


async def member_status(bot: Bot, user_id: int) -> str | None:
    """Статус человека в группе; None, если его там нет."""
    try:
        member = await bot.get_chat_member(CHAT_ID, user_id)
    except TelegramBadRequest:
        return None
    if member.status == "restricted":
        return "member" if member.is_member else None
    return member.status if member.status in ("creator", "administrator", "member") else None


@setup_router.my_chat_member()
async def on_added(event: ChatMemberUpdated):
    # Подсказывает ID группы для настройки CERT_CHAT_ID.
    if event.chat.type != "private":
        log.info("Бот в чате «%s», CERT_CHAT_ID=%s", event.chat.title, event.chat.id)


@router.chat_join_request(F.chat.id == CHAT_ID)
async def on_join_request(request: ChatJoinRequest, bot: Bot):
    # Писать первым по user_chat_id можно только 5 минут, поэтому пишем сразу.
    keyboard = ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=WANT)]], resize_keyboard=True
    )
    try:
        await bot.send_message(
            request.user_chat_id,
            "Здравствуйте! Спасибо, что подали заявку, скоро её рассмотрят.\n\n"
            f"Нажмите «{WANT}», чтобы мы прислали его после принятия.",
            reply_markup=keyboard,
        )
    except TelegramAPIError as error:
        log.warning("Не смог написать подавшему заявку %s: %s", request.from_user.id, error)


@router.chat_member(F.chat.id == CHAT_ID, ChatMemberUpdatedFilter(JOIN_TRANSITION))
async def on_joined(event: ChatMemberUpdated, bot: Bot):
    user = event.new_chat_member.user
    if user.is_bot or store.issued(user.id)[0]:
        return
    try:
        await bot.send_message(
            user.id,
            f"Спасибо, что вступили!\n\n{ASK_NAME}",
            reply_markup=ReplyKeyboardRemove(),
        )
    except TelegramAPIError:
        # Человек не нажал кнопку (или заблокировал бота): писать ему нельзя.
        log.info("Принят %s, но написать ему нельзя", user.id)


@router.message(private, CommandStart())
@router.message(private, F.text == WANT)
async def on_start(message: Message, bot: Bot):
    user_id = message.from_user.id
    if not await member_status(bot, user_id):
        await message.answer(NOT_MEMBER_YET, reply_markup=ReplyKeyboardRemove())
        return
    count = store.issued(user_id)[0]
    if count >= MAX_ISSUES:
        text = NO_MORE
    elif count:
        text = (
            "Сертификат уже выдан, он есть выше в этом чате. "
            "Если в имени ошибка, напишите имя и фамилию правильно."
        )
    else:
        text = ASK_NAME
    await message.answer(text, reply_markup=ReplyKeyboardRemove())


@router.message(private, Command("post"))
async def on_post(message: Message, bot: Bot):
    """Админ пишет боту /post — бот публикует в группе сообщение с кнопкой."""
    if await member_status(bot, message.from_user.id) not in ("creator", "administrator"):
        return
    me = await bot.me()
    button = InlineKeyboardButton(
        text="Получить сертификат", url=f"https://t.me/{me.username}?start=cert"
    )
    try:
        await bot.send_message(
            CHAT_ID,
            "Получите свой сертификат участника: нажмите кнопку ниже.",
            reply_markup=InlineKeyboardMarkup(inline_keyboard=[[button]]),
        )
    except TelegramAPIError as error:
        await message.answer(f"Не получилось опубликовать: {error.message}")
        return
    await message.answer("Опубликовал. Теперь закрепите это сообщение.")


@router.message(private, F.text)
async def on_name(message: Message, bot: Bot):
    user_id = message.from_user.id
    if not await member_status(bot, user_id):
        await message.answer(NOT_MEMBER_YET)
        return
    if store.issued(user_id)[0] >= MAX_ISSUES:
        await message.answer(NO_MORE)
        return
    name = normalize_name(message.text)
    if not name:
        await message.answer(
            "Не получилось разобрать. Напишите только имя и фамилию буквами, "
            "например: Алия Каримова"
        )
        return
    buttons = [
        InlineKeyboardButton(text="✅ Всё верно", callback_data="ok"),
        InlineKeyboardButton(text="✏️ Исправить", callback_data="edit"),
    ]
    question = await message.answer(
        f"В сертификате будет: {name}\nВсё верно?",
        reply_markup=InlineKeyboardMarkup(inline_keyboard=[buttons]),
    )
    store.set_pending(user_id, name, question.message_id)


@router.message(private)
async def on_other(message: Message):
    await message.answer("Напишите, пожалуйста, имя и фамилию текстом.")


@router.callback_query(F.data.in_({"ok", "edit"}))
async def on_confirm(callback: CallbackQuery, bot: Bot):
    user_id = callback.from_user.id
    message_id = callback.message.message_id
    name = store.claim(user_id, message_id)
    if not name:
        await callback.answer("Эта кнопка уже не действует")
        return
    await callback.answer()
    with suppress(TelegramAPIError):
        await bot.edit_message_reply_markup(
            chat_id=user_id, message_id=message_id, reply_markup=None
        )

    if callback.data == "edit":
        await bot.send_message(user_id, "Напишите имя и фамилию ещё раз.")
        return
    if not await member_status(bot, user_id):
        await bot.send_message(user_id, NOT_MEMBER_YET)
        return
    count, issued_on = store.issued(user_id)
    if count >= MAX_ISSUES:
        await bot.send_message(user_id, NO_MORE)
        return

    # При исправлении опечатки дата остаётся той же.
    day = issued_on or datetime.now(TIMEZONE).date()
    try:
        picture = await asyncio.to_thread(render, name, day)
        await bot.send_document(
            user_id,
            BufferedInputFile(picture, "certificate.png"),
            caption="Поздравляем! Ваш сертификат 🎉",
        )
    except Exception:
        log.exception("Не удалось выдать сертификат %s", user_id)
        await bot.send_message(
            user_id, "Не получилось сделать сертификат. Напишите имя и фамилию ещё раз."
        )
        return
    store.mark_issued(user_id, day)


def build_dispatcher() -> Dispatcher:
    dispatcher = Dispatcher()
    dispatcher.include_router(setup_router)
    if CHAT_ID:
        dispatcher.include_router(router)
    return dispatcher


async def main():
    logging.basicConfig(level=logging.INFO)
    if not TOKEN:
        raise SystemExit("Задайте переменную CERT_BOT_TOKEN (токен от @BotFather).")
    if not CHAT_ID:
        log.warning(
            "CERT_CHAT_ID не задан: добавьте бота админом в группу, "
            "и здесь появится нужный ID."
        )
    bot = Bot(token=TOKEN)
    dispatcher = build_dispatcher()
    # chat_member Telegram присылает, только если попросить явно.
    updates = dispatcher.resolve_used_update_types()
    await dispatcher.start_polling(bot, allowed_updates=updates)


if __name__ == "__main__":
    asyncio.run(main())
