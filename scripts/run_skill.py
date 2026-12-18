#!/usr/bin/env python3
"""Python runner and input validator for aia-customer-rfm-segmentation."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "459",
  "slug": "aia-customer-rfm-segmentation",
  "title": "Phân khúc khách hàng theo mô hình RFM (Recency - Frequency - Monetary)",
  "description": "Xây dựng mô hình phân khúc khách hàng RFM (Recency - Frequency - Monetary) bằng SQL/Python trên dữ liệu giao dịch thực tế, chia nhóm hành vi chuẩn xác (Champions, Loyal, At Risk, Hibernating) và đề xuất kịch bản giữ chân/tái kích hoạt cho từng nhóm.",
  "category": "AI Agent, Tự động hóa & BI Dữ liệu",
  "language": "vi",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Bảng lịch sử giao dịch (Orders)",
      "detail": "Tối thiểu gồm: customer_id, order_id, order_date, net_amount (giá trị thực thu sau giảm giá/hoàn hủy), order_status."
    },
    {
      "field": "Ngày mốc phân tích (Snapshot Date)",
      "detail": "Ngày tham chiếu để tính Recency (thường là ngày hiện tại hoặc ngày cuối kỳ báo cáo)."
    },
    {
      "field": "Chu kỳ mua lại đặc trưng của ngành",
      "detail": "Thời gian trung bình giữa 2 lần mua hàng (ví dụ: FMCG 15-30 ngày, Thời trang 60-90 ngày, Điện máy 180-365 ngày)."
    },
    {
      "field": "Mục tiêu chiến dịch CRM",
      "detail": "Ưu tiên tăng tần suất mua, tăng giá trị đơn hàng hay kéo lại khách sắp rời bỏ."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Làm sạch giao dịch và chọn cửa sổ thời gian phù hợp",
      "actions": [
        "Lọc bỏ đơn hủy, đơn 0 đồng (quà tặng nội bộ) và các giao dịch không có định danh khách hàng hợp lệ.",
        "Chọn cửa sổ phân tích phù hợp chu kỳ ngành (thường là 12 tháng gần nhất) để tránh dữ liệu quá cũ làm méo thang điểm."
      ]
    },
    {
      "stepTitle": "Tính toán chỉ số thô R, F, M cho từng khách hàng",
      "actions": [
        "Recency (R): số ngày từ lần mua thành công gần nhất đến Snapshot Date (càng nhỏ càng tốt).",
        "Frequency (F): tổng số đơn hàng thành công (hoặc số ngày mua khác nhau trong kỳ) và Monetary (M): tổng chi tiêu thuần trong kỳ."
      ]
    },
    {
      "stepTitle": "Chấm điểm R-F-M từ 1 đến 5 và xử lý lệch phân phối",
      "actions": [
        "Chia điểm R theo ngũ phân vị (5 = mới mua gần nhất, 1 = lâu chưa mua); với F và M nếu có quá nhiều khách mua 1 lần (lệch phải nặng), kết hợp xếp hạng hoặc định nghĩa ngưỡng nghiệp vụ thay vì chia đều máy móc.",
        "Kiểm tra phân bố số lượng khách ở mỗi mức điểm 1-5 để đảm bảo không có nhóm bị gộp bất hợp lý."
      ]
    },
    {
      "stepTitle": "Gom nhóm thành 8-10 phân khúc hành vi có ý nghĩa kinh doanh",
      "actions": [
        "Ánh xạ tổ hợp điểm (R, F, M) thành các phân khúc chuẩn: Champions, Loyal Customers, Potential Loyalist, New Customers, Promising, Need Attention, About To Sleep, At Risk, Cannot Lose Them, Hibernating.",
        "Tính tỷ trọng khách hàng và tỷ trọng doanh thu của từng phân khúc (thường kiểm tra quy luật Pareto 20/80)."
      ]
    },
    {
      "stepTitle": "Xây dựng Action Playbook và tự động đồng bộ vào CRM",
      "actions": [
        "Gắn kịch bản hành động riêng cho từng phân khúc (ví dụ: Champions tặng đặc quyền/early access thay vì giảm giá; At Risk gửi ưu đãi có thời hạn kèm khảo sát lý do).",
        "Lên lịch chạy lại mô hình hàng tuần/hàng tháng và theo dõi ma trận dịch chuyển phân khúc (Cohort/Migration Matrix)."
      ]
    }
  ],
  "rules": [
    "Recency = DATEDIFF(day, MAX(order_date), Snapshot_Date); Điểm R_score nghịch đảo (Recency nhỏ nhất nhận điểm 5).",
    "Frequency = COUNT(DISTINCT order_id); Monetary = SUM(net_amount) với điều kiện status = 'completed'.",
    "Xử lý phân phối lệch (Skewed F): Nếu > 60% khách chỉ mua 1 lần, đặt ngưỡng F=1 là điểm 1, và chia ngũ phân vị hoặc ngưỡng kinh doanh cho nhóm F >= 2."
  ],
  "pitfalls": [
    "Dùng hàm chia ngũ phân vị (NTILE/qcut) mù quáng cho Frequency khi 75% khách mua 1 lần, gây lỗi trùng ranh giới hoặc chia ngẫu nhiên cùng 1 giá trị vào nhiều điểm khác nhau.",
    "Tính cả đơn hàng đã hủy hoặc trả hàng vào Monetary khiến khách bom hàng lại được xếp vào nhóm VIP Champions.",
    "Phân khúc xong chỉ để làm báo cáo đẹp mà không tích hợp vào hệ thống gửi tin nhắn/CRM để chạy chiến dịch thực tế."
  ],
  "checklist": [
    "Script SQL/Python tính R, F, M và chấm điểm xử lý tốt phân phối lệch.",
    "Bảng tóm tắt quy mô số khách, doanh thu trung bình và tỷ trọng đóng góp theo từng phân khúc.",
    "Ma trận kịch bản chăm sóc & khuyến mãi (CRM Action Playbook) cho 8-10 phân khúc.",
    "Lịch trình cập nhật tự động và theo dõi dịch chuyển phân khúc hàng tháng."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
