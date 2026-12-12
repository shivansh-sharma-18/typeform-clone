from typing import Any

from fastapi import HTTPException, status


def _is_answered(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return value.strip() != ""
    return True


def _to_float(value: Any) -> float | None:
    if isinstance(value, bool) or value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def evaluate_condition(
    condition: dict[str, Any], answers_by_id: dict[str, Any]
) -> bool:
    source_id = condition.get("sourceQuestionId", "")
    operator = condition.get("operator", "")
    expected = condition.get("value")
    actual = answers_by_id.get(source_id)

    if operator == "is_answered":
        return _is_answered(actual)
    if operator == "is_not_answered":
        return not _is_answered(actual)

    if not _is_answered(actual):
        return False

    actual_str = str(actual).strip()
    expected_str = str(expected or "").strip()

    if operator == "equals":
        return actual_str.lower() == expected_str.lower()
    if operator == "not_equals":
        return actual_str.lower() != expected_str.lower()
    if operator == "contains":
        return expected_str.lower() in actual_str.lower()

    actual_num = _to_float(actual)
    expected_num = _to_float(expected)
    if actual_num is None or expected_num is None:
        return False

    if operator == "greater_than":
        return actual_num > expected_num
    if operator == "less_than":
        return actual_num < expected_num

    return False


def evaluate_rule(
    rule: dict[str, Any], answers_by_id: dict[str, Any]
) -> bool:
    conditions = rule.get("conditions") or []
    if not conditions:
        return False
    combinator = rule.get("combinator", "AND")
    if combinator == "OR":
        return any(evaluate_condition(c, answers_by_id) for c in conditions)
    return all(evaluate_condition(c, answers_by_id) for c in conditions)


def validate_logic_rules(
    questions: list[dict[str, Any]], rules: list[dict[str, Any]]
) -> None:
    index_by_id = {
        q["id"]: idx
        for idx, q in enumerate(questions)
        if isinstance(q, dict) and "id" in q
    }

    for rule in rules:
        target_id = rule.get("targetQuestionId", "")
        action = rule.get("action", "")
        conditions = rule.get("conditions") or []

        if target_id not in index_by_id:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Logic rule references unknown target question '{target_id}'.",
            )

        target_idx = index_by_id[target_id]
        for cond in conditions:
            source_id = cond.get("sourceQuestionId", "")
            if source_id not in index_by_id:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail=f"Logic condition references unknown source question '{source_id}'.",
                )
            source_idx = index_by_id[source_id]
            if action in {"show", "hide"} and source_idx >= target_idx:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail="Visibility rules must reference an earlier question to prevent circular dependencies.",
                )
            if action == "jump_to" and target_idx <= source_idx:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                    detail="Branching jump targets must appear after the source question to prevent loops.",
                )


def is_question_visible(
    question_id: str,
    rules: list[dict[str, Any]],
    answers_by_id: dict[str, Any],
) -> bool:
    targeting = [
        r
        for r in rules
        if r.get("targetQuestionId") == question_id
        and r.get("action") in {"show", "hide"}
    ]
    if not targeting:
        return True

    show_rules = [r for r in targeting if r.get("action") == "show"]
    hide_rules = [r for r in targeting if r.get("action") == "hide"]

    if any(evaluate_rule(r, answers_by_id) for r in hide_rules):
        return False

    if show_rules:
        return any(evaluate_rule(r, answers_by_id) for r in show_rules)

    return True


def evaluate_reachable_question_ids(
    questions: list[dict[str, Any]],
    rules: list[dict[str, Any]],
    answers_by_id: dict[str, Any],
) -> set[str]:
    """Traverse visible questions in order, respecting jump_to branching."""
    index_by_id = {q["id"]: i for i, q in enumerate(questions) if "id" in q}
    reachable: set[str] = set()
    visited_indices: set[int] = set()
    effective_answers: dict[str, Any] = {}

    idx = 0
    while 0 <= idx < len(questions):
        if idx in visited_indices:
            break
        visited_indices.add(idx)

        q = questions[idx]
        q_id = q["id"]
        if not is_question_visible(q_id, rules, effective_answers):
            idx += 1
            continue

        reachable.add(q_id)
        if q_id in answers_by_id:
            effective_answers[q_id] = answers_by_id[q_id]

        # Check forward jump_to rules triggered by this question
        jumped = False
        for rule in rules:
            if rule.get("action") != "jump_to":
                continue
            conditions = rule.get("conditions") or []
            if not any(c.get("sourceQuestionId") == q_id for c in conditions):
                continue
            if evaluate_rule(rule, effective_answers):
                target_id = rule.get("targetQuestionId", "")
                target_idx = index_by_id.get(target_id)
                if (
                    target_idx is not None
                    and target_idx > idx
                    and is_question_visible(target_id, rules, effective_answers)
                ):
                    idx = target_idx
                    jumped = True
                    break

        if not jumped:
            idx += 1

    return reachable
