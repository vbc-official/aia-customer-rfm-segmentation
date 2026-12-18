#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
