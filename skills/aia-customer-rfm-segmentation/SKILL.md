---
name: aia-customer-rfm-segmentation
description: >-
  Kích hoạt khi: Doanh nghiệp đang chạy cùng một chương trình khuyến mãi đại trà cho toàn bộ tệp khách hàng, gây tốn chi phí giảm giá cho cả nhóm khách hàng trung thành sẵn sàng mua giá gốc. Xây dựng mô hình phân khúc khách hàng RFM (Recency - Frequency - Monetary) bằng SQL/Python trên dữ liệu giao dịch thực tế, chia nhóm hành vi chuẩn xác (Champions, Loyal, At Risk, Hibernating) và đề xuất kịch bản giữ chân/tái kích hoạt cho từng nhóm. Đầu ra: Script SQL/Python tính R, F, M và chấm điểm xử lý tốt phân phối lệch.
---

# Phân khúc khách hàng theo mô hình RFM (Recency - Frequency - Monetary)

> **Nhóm chuyên môn:** AI Agent, Tự động hóa & BI Dữ liệu | **Repository:** `vbc-official/aia-customer-rfm-segmentation`

## 1. Khi nào kích hoạt
- Doanh nghiệp đang chạy cùng một chương trình khuyến mãi đại trà cho toàn bộ tệp khách hàng, gây tốn chi phí giảm giá cho cả nhóm khách hàng trung thành sẵn sàng mua giá gốc.
- Tỷ lệ khách hàng quay lại (Retention Rate) sụt giảm nhưng chưa nhận diện được nhóm khách hàng giá trị cao đang có dấu hiệu rời bỏ (At Risk).
- Đội ngũ CRM/Marketing cần gắn nhãn phân khúc tự động để đồng bộ sang công cụ gửi tin nhắn/email chăm sóc cá nhân hóa.

## 2. Căn cứ pháp lý & Chuẩn nghiệp vụ
- Mô hình phân tích hành vi khách hàng RFM cổ điển kết hợp điều chỉnh phân vị (Quantile/Quintile 1-5) hoặc ngưỡng nghiệp vụ theo chu kỳ mua hàng của từng ngành.
- Nguyên tắc chọn phạm vi dữ liệu: chỉ tính trên các đơn hàng thành công (Completed/Paid), loại bỏ đơn hủy, hoàn trả và đơn nội bộ/test.
- Quy định bảo vệ dữ liệu cá nhân: gắn nhãn phân khúc theo Customer ID ẩn danh khi phân tích.

## 3. Dữ liệu đầu vào cần thu thập
| Thông tin cần có | Mô tả & Yêu cầu cụ thể |
| :--- | :--- |
| **Bảng lịch sử giao dịch (Orders)** | Tối thiểu gồm: customer_id, order_id, order_date, net_amount (giá trị thực thu sau giảm giá/hoàn hủy), order_status. |
| **Ngày mốc phân tích (Snapshot Date)** | Ngày tham chiếu để tính Recency (thường là ngày hiện tại hoặc ngày cuối kỳ báo cáo). |
| **Chu kỳ mua lại đặc trưng của ngành** | Thời gian trung bình giữa 2 lần mua hàng (ví dụ: FMCG 15-30 ngày, Thời trang 60-90 ngày, Điện máy 180-365 ngày). |
| **Mục tiêu chiến dịch CRM** | Ưu tiên tăng tần suất mua, tăng giá trị đơn hàng hay kéo lại khách sắp rời bỏ. |

## 4. Quy trình thực hiện từng bước
### Bước 1: Làm sạch giao dịch và chọn cửa sổ thời gian phù hợp
  - Lọc bỏ đơn hủy, đơn 0 đồng (quà tặng nội bộ) và các giao dịch không có định danh khách hàng hợp lệ.
  - Chọn cửa sổ phân tích phù hợp chu kỳ ngành (thường là 12 tháng gần nhất) để tránh dữ liệu quá cũ làm méo thang điểm.

### Bước 2: Tính toán chỉ số thô R, F, M cho từng khách hàng
  - Recency (R): số ngày từ lần mua thành công gần nhất đến Snapshot Date (càng nhỏ càng tốt).
  - Frequency (F): tổng số đơn hàng thành công (hoặc số ngày mua khác nhau trong kỳ) và Monetary (M): tổng chi tiêu thuần trong kỳ.

### Bước 3: Chấm điểm R-F-M từ 1 đến 5 và xử lý lệch phân phối
  - Chia điểm R theo ngũ phân vị (5 = mới mua gần nhất, 1 = lâu chưa mua); với F và M nếu có quá nhiều khách mua 1 lần (lệch phải nặng), kết hợp xếp hạng hoặc định nghĩa ngưỡng nghiệp vụ thay vì chia đều máy móc.
  - Kiểm tra phân bố số lượng khách ở mỗi mức điểm 1-5 để đảm bảo không có nhóm bị gộp bất hợp lý.

### Bước 4: Gom nhóm thành 8-10 phân khúc hành vi có ý nghĩa kinh doanh
  - Ánh xạ tổ hợp điểm (R, F, M) thành các phân khúc chuẩn: Champions, Loyal Customers, Potential Loyalist, New Customers, Promising, Need Attention, About To Sleep, At Risk, Cannot Lose Them, Hibernating.
  - Tính tỷ trọng khách hàng và tỷ trọng doanh thu của từng phân khúc (thường kiểm tra quy luật Pareto 20/80).

### Bước 5: Xây dựng Action Playbook và tự động đồng bộ vào CRM
  - Gắn kịch bản hành động riêng cho từng phân khúc (ví dụ: Champions tặng đặc quyền/early access thay vì giảm giá; At Risk gửi ưu đãi có thời hạn kèm khảo sát lý do).
  - Lên lịch chạy lại mô hình hàng tuần/hàng tháng và theo dõi ma trận dịch chuyển phân khúc (Cohort/Migration Matrix).

## 5. Công thức & Quy tắc kiểm soát
- Recency = DATEDIFF(day, MAX(order_date), Snapshot_Date); Điểm R_score nghịch đảo (Recency nhỏ nhất nhận điểm 5).
- Frequency = COUNT(DISTINCT order_id); Monetary = SUM(net_amount) với điều kiện status = 'completed'.
- Xử lý phân phối lệch (Skewed F): Nếu > 60% khách chỉ mua 1 lần, đặt ngưỡng F=1 là điểm 1, và chia ngũ phân vị hoặc ngưỡng kinh doanh cho nhóm F >= 2.

## 6. Lỗi thường gặp & Checklist nghiệm thu
### Lỗi thực tế cần tránh
- [!] Dùng hàm chia ngũ phân vị (NTILE/qcut) mù quáng cho Frequency khi 75% khách mua 1 lần, gây lỗi trùng ranh giới hoặc chia ngẫu nhiên cùng 1 giá trị vào nhiều điểm khác nhau.
- [!] Tính cả đơn hàng đã hủy hoặc trả hàng vào Monetary khiến khách bom hàng lại được xếp vào nhóm VIP Champions.
- [!] Phân khúc xong chỉ để làm báo cáo đẹp mà không tích hợp vào hệ thống gửi tin nhắn/CRM để chạy chiến dịch thực tế.

### Checklist đầu ra bắt buộc
- [ ] Script SQL/Python tính R, F, M và chấm điểm xử lý tốt phân phối lệch.
- [ ] Bảng tóm tắt quy mô số khách, doanh thu trung bình và tỷ trọng đóng góp theo từng phân khúc.
- [ ] Ma trận kịch bản chăm sóc & khuyến mãi (CRM Action Playbook) cho 8-10 phân khúc.
- [ ] Lịch trình cập nhật tự động và theo dõi dịch chuyển phân khúc hàng tháng.
