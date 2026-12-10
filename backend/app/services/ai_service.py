import json
import os

from google import genai


ROLE_INSTRUCTIONS = {
    1: "Пользователь — администратор Service Desk. Помогай с вопросами по работе службы поддержки, организации обработки заявок и администрированию. Не утверждай, что можешь менять данные системы.",
    2: "Пользователь — специалист технической поддержки. Помогай диагностировать инциденты, предлагай безопасные шаги проверки, формулировать ответы заявителям и анализировать типовые причины. Не утверждай, что можешь менять данные системы.",
    3: "Пользователь — заявитель. Объясняй простыми словами, задавай уточняющие вопросы и предлагай безопасные шаги самостоятельной диагностики. Не проси пароли, коды подтверждения или другие секреты. Не утверждай, что можешь создать заявку или изменить данные системы.",
}


def _get_client_and_model():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("ИИ-помощник не настроен: отсутствует GEMINI_API_KEY")
    return genai.Client(api_key=api_key), os.getenv("GEMINI_MODEL", "gemini-2.5-flash")


def generate_assistant_reply(messages: list[dict[str, str]], role_id: int) -> str:
    client, model = _get_client_and_model()
    system_instruction = (
        "Ты — ИИ-помощник корпоративной системы Service Desk. "
        "Отвечай на русском языке, структурированно и по существу. "
        "Если информации недостаточно, задай уточняющий вопрос. "
        "Не выдумывай факты о конкретной организации, оборудовании или заявках. "
        "Не запрашивай пароли, API-ключи и другие секреты. "
        + ROLE_INSTRUCTIONS.get(role_id, ROLE_INSTRUCTIONS[3])
    )

    conversation = "\n".join(
        f"{'Пользователь' if item['role'] == 'user' else 'Ассистент'}: {item['content']}"
        for item in messages
    )
    response = client.models.generate_content(
        model=model,
        contents=f"{system_instruction}\n\nИстория диалога:\n{conversation}\n\nОтветь на последнее сообщение пользователя.",
    )
    reply = (response.text or "").strip()
    if not reply:
        raise RuntimeError("ИИ-модель не вернула текстовый ответ")
    return reply


def generate_ticket_draft(
    messages: list[dict[str, str]],
    categories: list[dict],
    priorities: list[dict],
) -> dict:
    client, model = _get_client_and_model()
    category_options = json.dumps(categories, ensure_ascii=False)
    priority_options = json.dumps(priorities, ensure_ascii=False)
    conversation = "\n".join(
        f"{'Пользователь' if item['role'] == 'user' else 'ИИ-помощник'}: {item['content']}"
        for item in messages
    )
    prompt = f"""
Ты помогаешь подготовить черновик заявки для корпоративной системы Service Desk.
Извлеки из переписки конкретную техническую проблему. Не добавляй неподтверждённые факты,
не включай пароли, токены и другие секреты. Описание должно быть понятным специалисту поддержки.
Выбери ровно одну категорию и один приоритет ТОЛЬКО из переданных справочников.
Приоритет оценивай по влиянию и срочности: не завышай его без оснований.
Если точных сведений мало, всё равно подготовь аккуратный черновик и укажи это в explanation.
Верни только JSON-объект со строковыми title, description, explanation и числовыми category_id, priority_id.
Не добавляй Markdown и текст вне JSON.

Доступные категории: {category_options}
Доступные приоритеты: {priority_options}

Переписка:
{conversation}
"""
    response = client.models.generate_content(
        model=model,
        contents=prompt,
        config={"response_mime_type": "application/json"},
    )
    raw = (response.text or "").strip()
    if not raw:
        raise RuntimeError("ИИ-модель не вернула данные черновика заявки")
    try:
        draft = json.loads(raw)
        draft["category_id"] = int(draft["category_id"])
        draft["priority_id"] = int(draft["priority_id"])
        draft["title"] = str(draft["title"]).strip()
        draft["description"] = str(draft["description"]).strip()
        draft["explanation"] = str(draft.get("explanation", "")).strip()
    except (ValueError, TypeError, KeyError, json.JSONDecodeError) as exc:
        raise RuntimeError("ИИ вернул некорректный формат черновика заявки") from exc

    category_by_id = {item["id"]: item for item in categories}
    priority_by_id = {item["id"]: item for item in priorities}
    if (
        len(draft["title"]) < 3
        or not draft["description"]
        or draft["category_id"] not in category_by_id
        or draft["priority_id"] not in priority_by_id
    ):
        raise RuntimeError("ИИ выбрал некорректные данные для черновика заявки")

    draft["category_name"] = category_by_id[draft["category_id"]]["name"]
    draft["priority_name"] = priority_by_id[draft["priority_id"]]["name"]
    return draft
