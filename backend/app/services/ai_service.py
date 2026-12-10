import os

from google import genai


ROLE_INSTRUCTIONS = {
    1: "Пользователь — администратор Service Desk. Помогай с вопросами по работе службы поддержки, организации обработки заявок и администрированию. Не утверждай, что можешь менять данные системы.",
    2: "Пользователь — специалист технической поддержки. Помогай диагностировать инциденты, предлагай безопасные шаги проверки, формулировать ответы заявителям и анализировать типовые причины. Не утверждай, что можешь менять данные системы.",
    3: "Пользователь — заявитель. Объясняй простыми словами, задавай уточняющие вопросы и предлагай безопасные шаги самостоятельной диагностики. Не проси пароли, коды подтверждения или другие секреты. Не утверждай, что можешь создать заявку или изменить данные системы.",
}


def generate_assistant_reply(messages: list[dict[str, str]], role_id: int) -> str:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("ИИ-помощник не настроен: отсутствует GEMINI_API_KEY")

    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    client = genai.Client(api_key=api_key)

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
