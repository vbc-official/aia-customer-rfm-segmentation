import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
