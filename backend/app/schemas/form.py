from datetime import datetime, timezone
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

FormStatus = Literal["draft", "published", "unpublished"]

QuestionType = Literal[
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
]


class QuestionOptionSchema(BaseModel):
    id: str
    label: str


class RatingConfigSchema(BaseModel):
    min: int = Field(default=1, ge=0, le=1)
    max: int = Field(default=5, ge=3, le=10)
    minLabel: str | None = None
    maxLabel: str | None = None


class QuestionSchema(BaseModel):
    id: str
    type: QuestionType
    title: str
    description: str | None = None
    placeholder: str | None = None
    required: bool = False
    options: list[QuestionOptionSchema] | None = None
    ratingConfig: RatingConfigSchema | None = None


ThemePreset = Literal["minimal", "light", "dark", "professional", "colorful"]
ThemeFont = Literal["inter", "serif", "mono", "plus_jakarta"]
ThemeButtonStyle = Literal["filled", "outline", "soft"]
ThemeBorderRadius = Literal["none", "sm", "md", "lg", "full"]
ThemeGradient = Literal[
    "none", "warm_sunset", "cool_mist", "midnight", "mint"
]

_HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


class FormThemeSchema(BaseModel):
    preset: ThemePreset = "minimal"
    backgroundColor: str = "#F7F7F7"
    accentColor: str = "#262627"
    textColor: str = "#262627"
    fontFamily: ThemeFont = "inter"
    buttonStyle: ThemeButtonStyle = "filled"
    borderRadius: ThemeBorderRadius = "md"
    backgroundGradient: ThemeGradient = "none"
    backgroundImageUrl: str | None = None

    @field_validator("backgroundColor", "accentColor", "textColor", mode="after")
    @classmethod
    def validate_hex_color(cls, value: str) -> str:
        cleaned = value.strip()
        if not _HEX_COLOR_RE.match(cleaned):
            raise ValueError("Color must be a 6-digit hex code like #262627.")
        return cleaned.upper()

    @field_validator("backgroundImageUrl", mode="after")
    @classmethod
    def validate_image_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (
            cleaned.startswith("https://") or cleaned.startswith("http://")
        ):
            raise ValueError(
                "Background image URL must start with https:// or http://."
            )
        return cleaned


class WelcomeScreenSchema(BaseModel):
    enabled: bool = True
    heading: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=500)
    buttonText: str = Field(default="Start", min_length=1, max_length=40)


class ThankYouScreenSchema(BaseModel):
    enabled: bool = True
    heading: str = Field(default="Thank you!", min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=500)
    buttonText: str = Field(
        default="Back to start", min_length=1, max_length=40
    )


LogicOperator = Literal[
    "equals",
    "not_equals",
    "contains",
    "greater_than",
    "less_than",
    "is_answered",
    "is_not_answered",
]
LogicCombinator = Literal["AND", "OR"]
LogicActionType = Literal["show", "hide", "jump_to"]


class LogicConditionSchema(BaseModel):
    id: str = Field(..., min_length=1)
    sourceQuestionId: str = Field(..., min_length=1)
    operator: LogicOperator
    value: str | None = None


class LogicRuleSchema(BaseModel):
    id: str = Field(..., min_length=1)
    combinator: LogicCombinator = "AND"
    conditions: list[LogicConditionSchema] = Field(default_factory=list)
    action: LogicActionType
    targetQuestionId: str = Field(..., min_length=1)


class FormCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    status: FormStatus = "draft"
    accent_color: str = "#262627"
    questions: list[QuestionSchema] = Field(default_factory=list)
    theme: FormThemeSchema = Field(default_factory=FormThemeSchema)
    welcome_screen: WelcomeScreenSchema = Field(
        default_factory=WelcomeScreenSchema
    )
    thank_you_screen: ThankYouScreenSchema = Field(
        default_factory=ThankYouScreenSchema
    )
    logic: list[LogicRuleSchema] = Field(default_factory=list)


class FormUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    status: FormStatus | None = None
    accent_color: str | None = None
    questions: list[QuestionSchema] | None = None
    theme: FormThemeSchema | None = None
    welcome_screen: WelcomeScreenSchema | None = None
    thank_you_screen: ThankYouScreenSchema | None = None
    logic: list[LogicRuleSchema] | None = None


class FormRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str | None = None
    status: FormStatus
    accent_color: str
    questions: list[QuestionSchema]
    theme: FormThemeSchema = Field(default_factory=FormThemeSchema)
    welcome_screen: WelcomeScreenSchema = Field(
        default_factory=WelcomeScreenSchema
    )
    thank_you_screen: ThankYouScreenSchema = Field(
        default_factory=ThankYouScreenSchema
    )
    logic: list[LogicRuleSchema] = Field(default_factory=list)
    question_count: int
    response_count: int
    view_count: int = 0
    start_count: int = 0
    has_unpublished_changes: bool = False
    published_version_id: str | None = None
    published_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    @field_validator("created_at", "updated_at", "published_at", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime | None) -> datetime | None:
        """Attach UTC tzinfo when SQLite returns naive UTC datetimes."""
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class PublicEventRequest(BaseModel):
    event: Literal["view", "start"]
    visit_id: str | None = Field(default=None, max_length=64)


class PublicFormRead(BaseModel):
    """Minimal form payload exposed to unauthenticated respondents."""

    id: str
    title: str
    description: str | None = None
    questions: list[QuestionSchema]
    theme: FormThemeSchema = Field(default_factory=FormThemeSchema)
    welcome_screen: WelcomeScreenSchema = Field(
        default_factory=WelcomeScreenSchema
    )
    thank_you_screen: ThankYouScreenSchema = Field(
        default_factory=ThankYouScreenSchema
    )
    logic: list[LogicRuleSchema] = Field(default_factory=list)
