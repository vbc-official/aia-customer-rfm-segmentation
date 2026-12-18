#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="459"
SKILL_SLUG="aia-customer-rfm-segmentation"
REPO_URL="https://github.com/vbc-official/aia-customer-rfm-segmentation.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Bảng lịch sử giao dịch (Orders)" "Tối thiểu gồm: customer_id, order_id, order_date, net_amount (giá trị thực thu sau giảm giá/hoàn hủy), order_status."
  printf '  - %s: %s\n' "Ngày mốc phân tích (Snapshot Date)" "Ngày tham chiếu để tính Recency (thường là ngày hiện tại hoặc ngày cuối kỳ báo cáo)."
  printf '  - %s: %s\n' "Chu kỳ mua lại đặc trưng của ngành" "Thời gian trung bình giữa 2 lần mua hàng (ví dụ: FMCG 15-30 ngày, Thời trang 60-90 ngày, Điện máy 180-365 ngày)."
  printf '  - %s: %s\n' "Mục tiêu chiến dịch CRM" "Ưu tiên tăng tần suất mua, tăng giá trị đơn hàng hay kéo lại khách sắp rời bỏ."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Script SQL/Python tính R, F, M và chấm điểm xử lý tốt phân phối lệch."
  printf '%s\n' "2. [ ] Bảng tóm tắt quy mô số khách, doanh thu trung bình và tỷ trọng đóng góp theo từng phân khúc."
  printf '%s\n' "3. [ ] Ma trận kịch bản chăm sóc & khuyến mãi (CRM Action Playbook) cho 8-10 phân khúc."
  printf '%s\n' "4. [ ] Lịch trình cập nhật tự động và theo dõi dịch chuyển phân khúc hàng tháng."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --playbook)
    printf 'Workflow Playbook for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. Làm sạch giao dịch và chọn cửa sổ thời gian phù hợp"
  printf '   - %s\n' "Lọc bỏ đơn hủy, đơn 0 đồng (quà tặng nội bộ) và các giao dịch không có định danh khách hàng hợp lệ."
  printf '   - %s\n' "Chọn cửa sổ phân tích phù hợp chu kỳ ngành (thường là 12 tháng gần nhất) để tránh dữ liệu quá cũ làm méo thang điểm."
  printf '%s\n' "2. Tính toán chỉ số thô R, F, M cho từng khách hàng"
  printf '   - %s\n' "Recency (R): số ngày từ lần mua thành công gần nhất đến Snapshot Date (càng nhỏ càng tốt)."
  printf '   - %s\n' "Frequency (F): tổng số đơn hàng thành công (hoặc số ngày mua khác nhau trong kỳ) và Monetary (M): tổng chi tiêu thuần trong kỳ."
  printf '%s\n' "3. Chấm điểm R-F-M từ 1 đến 5 và xử lý lệch phân phối"
  printf '   - %s\n' "Chia điểm R theo ngũ phân vị (5 = mới mua gần nhất, 1 = lâu chưa mua); với F và M nếu có quá nhiều khách mua 1 lần (lệch phải nặng), kết hợp xếp hạng hoặc định nghĩa ngưỡng nghiệp vụ thay vì chia đều máy móc."
  printf '   - %s\n' "Kiểm tra phân bố số lượng khách ở mỗi mức điểm 1-5 để đảm bảo không có nhóm bị gộp bất hợp lý."
  printf '%s\n' "4. Gom nhóm thành 8-10 phân khúc hành vi có ý nghĩa kinh doanh"
  printf '   - %s\n' "Ánh xạ tổ hợp điểm (R, F, M) thành các phân khúc chuẩn: Champions, Loyal Customers, Potential Loyalist, New Customers, Promising, Need Attention, About To Sleep, At Risk, Cannot Lose Them, Hibernating."
  printf '   - %s\n' "Tính tỷ trọng khách hàng và tỷ trọng doanh thu của từng phân khúc (thường kiểm tra quy luật Pareto 20/80)."
  printf '%s\n' "5. Xây dựng Action Playbook và tự động đồng bộ vào CRM"
  printf '   - %s\n' "Gắn kịch bản hành động riêng cho từng phân khúc (ví dụ: Champions tặng đặc quyền/early access thay vì giảm giá; At Risk gửi ưu đãi có thời hạn kèm khảo sát lý do)."
  printf '   - %s\n' "Lên lịch chạy lại mô hình hàng tuần/hàng tháng và theo dõi ma trận dịch chuyển phân khúc (Cohort/Migration Matrix)."
    printf '\nRules & Guardrails:\n'
  printf '  * %s\n' "Recency = DATEDIFF(day, MAX(order_date), Snapshot_Date); Điểm R_score nghịch đảo (Recency nhỏ nhất nhận điểm 5)."
  printf '  * %s\n' "Frequency = COUNT(DISTINCT order_id); Monetary = SUM(net_amount) với điều kiện status = 'completed'."
  printf '  * %s\n' "Xử lý phân phối lệch (Skewed F): Nếu > 60% khách chỉ mua 1 lần, đặt ngưỡng F=1 là điểm 1, và chia ngũ phân vị hoặc ngưỡng kinh doanh cho nhóm F >= 2."
    ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
