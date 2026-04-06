import argparse
import contextlib
import json
import logging
import os
import sys
import warnings
from typing import Any

JSON_START = "__MF_PADDLEOCR_JSON_START__"
JSON_END = "__MF_PADDLEOCR_JSON_END__"


def parse_bool(value: str) -> bool:
    return str(value).strip().lower() in {"1", "true", "yes", "on"}


def normalize_lang(value: str) -> str:
    lang = (value or "").strip().lower()
    if not lang:
        return "japan"
    aliases = {
        "ja": "japan",
        "jp": "japan",
        "zh": "ch",
        "zh-cn": "ch",
        "zh-hans": "ch",
        "zh-chs": "ch",
        "zh-tw": "chinese_cht",
        "zh-hant": "chinese_cht",
        "cht": "chinese_cht",
    }
    return aliases.get(lang, lang)


def ensure_json_payload(payload: Any) -> dict[str, Any]:
    if isinstance(payload, dict):
        return payload
    if isinstance(payload, str):
        parsed = json.loads(payload)
        if isinstance(parsed, dict):
            return parsed
    raise RuntimeError("PaddleOCR返回结果格式异常,未拿到JSON结果")


def normalize_poly(poly: Any) -> list[list[float]]:
    if not isinstance(poly, list):
        return []
    points: list[list[float]] = []
    for item in poly:
        if isinstance(item, list) and len(item) >= 2:
            try:
                x = float(item[0])
                y = float(item[1])
            except Exception:
                continue
            points.append([x, y])
    return points


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("image_path")
    parser.add_argument("--lang", default="japan")
    parser.add_argument("--device", default="gpu:0")
    parser.add_argument("--ocr-version", default="PP-OCRv5")
    parser.add_argument("--use-textline-orientation", default="true")
    args = parser.parse_args()

    os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
    os.environ.setdefault("PYTHONUTF8", "1")

    logging.disable(logging.CRITICAL)
    warnings.filterwarnings("ignore")

    try:
        from paddleocr import PaddleOCR

        with contextlib.redirect_stdout(sys.stderr):
            ocr = PaddleOCR(
                lang=normalize_lang(args.lang),
                ocr_version=args.ocr_version,
                device=args.device,
                use_doc_orientation_classify=False,
                use_doc_unwarping=False,
                use_textline_orientation=parse_bool(args.use_textline_orientation),
            )
            results = list(ocr.predict(args.image_path))

        first = results[0] if results else None
        if first is None:
            payload = {
                "lang": normalize_lang(args.lang),
                "device": args.device,
                "ocrVersion": args.ocr_version,
                "useTextlineOrientation": parse_bool(args.use_textline_orientation),
                "items": [],
            }
        else:
            raw_json = ensure_json_payload(getattr(first, "json", None))
            res = raw_json.get("res") if isinstance(raw_json.get("res"), dict) else raw_json
            rec_texts = res.get("rec_texts") if isinstance(res.get("rec_texts"), list) else []
            rec_scores = res.get("rec_scores") if isinstance(res.get("rec_scores"), list) else []
            rec_polys = res.get("rec_polys") if isinstance(res.get("rec_polys"), list) else []
            orientation_angles = (
                res.get("textline_orientation_angles")
                if isinstance(res.get("textline_orientation_angles"), list)
                else []
            )
            items: list[dict[str, Any]] = []
            for index, text in enumerate(rec_texts):
                content = str(text).strip()
                if not content:
                    continue
                poly = normalize_poly(rec_polys[index] if index < len(rec_polys) else None)
                if not poly:
                    continue
                xs = [point[0] for point in poly]
                ys = [point[1] for point in poly]
                score = None
                if index < len(rec_scores):
                    try:
                        score = float(rec_scores[index])
                    except Exception:
                        score = None
                angle = None
                if index < len(orientation_angles):
                    try:
                        angle = float(orientation_angles[index])
                    except Exception:
                        angle = None
                items.append(
                    {
                        "text": content,
                        "score": score,
                        "poly": poly,
                        "bbox": {
                            "left": min(xs),
                            "top": min(ys),
                            "width": max(xs) - min(xs),
                            "height": max(ys) - min(ys),
                        },
                        "angle": angle,
                    }
                )
            payload = {
                "lang": normalize_lang(args.lang),
                "device": args.device,
                "ocrVersion": args.ocr_version,
                "useTextlineOrientation": parse_bool(args.use_textline_orientation),
                "items": items,
            }

        sys.stdout.write(JSON_START)
        json.dump(payload, sys.stdout, ensure_ascii=False)
        sys.stdout.write(JSON_END)
        sys.stdout.flush()
        return 0
    except Exception as exc:
        print(f"PaddleOCR本地执行失败:{exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())