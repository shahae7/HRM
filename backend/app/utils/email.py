from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from app.core.config import settings
from pathlib import Path
from jinja2 import Environment, FileSystemLoader, select_autoescape


conf = ConnectionConfig(
    MAIL_USERNAME=settings.MAIL_USERNAME,
    MAIL_PASSWORD=settings.MAIL_PASSWORD,
    MAIL_FROM=settings.MAIL_FROM,
    MAIL_PORT=settings.MAIL_PORT,
    MAIL_SERVER=settings.MAIL_SERVER,
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False
)

_TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates" / "emails"
_env = Environment(
    loader=FileSystemLoader(str(_TEMPLATES_DIR)),
    autoescape=select_autoescape([])
)


def render_email_template(template_name: str, context: dict) -> str:
    return _env.get_template(template_name).render(**context)


async def send_email(email: str, subject: str, body: str, subtype: str = "plain"):

    message = MessageSchema(
        subject=subject,
        recipients=[email],
        body=body,
        subtype=subtype
    )

    fm = FastMail(conf)

    await fm.send_message(message)


async def send_email_template(email: str, subject: str, template_name: str, context: dict, subtype: str = "html"):
    body = render_email_template(template_name, context)
    await send_email(email, subject, body, subtype=subtype)
