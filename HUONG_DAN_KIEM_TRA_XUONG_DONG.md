# Hướng dẫn kiểm tra xuống dòng khi nhập liệu

## Đã sửa

- Khi nhập câu bằng ô **Câu dài**, ký tự Enter do người dùng bấm được giữ lại.
- Nội dung câu được hiển thị bằng `white-space: pre-wrap`, nên:
  - Các dòng do Enter tạo ra được giữ nguyên.
  - Khi nhập câu dài hơn chiều rộng, trình duyệt tự xuống dòng.
  - Từ quá dài được ngắt ở trong ô thay vì tràn ra ngoài.
- Khi tạo PDF bằng `html2canvas`, bản clone không còn tự tăng kích thước chữ thêm 2px cho mọi phần tử chứa chữ. Vì vậy font và cách xuống dòng trong PDF phải giống bản xem trước.
- Web và PDF cùng dùng kích thước, khoảng cách của các dòng viết câu để tránh PDF cao hơn bản xem trước.
- Số câu trên mỗi trang được điều chỉnh theo chiều cao thực tế sau khi xuống dòng, tránh nội dung đẩy footer ra ngoài vùng trang A4.
- Trang câu hỏi có thể chứa tối đa 40 câu; số thực tế được đo theo chiều cao để không tạo trang mới khi còn chỗ.
- Số từ mỗi trang có thể lên đến 40; nếu nội dung dài làm tràn trang thì tự giảm số từ để footer vẫn nằm trong trang.
- Bố cục ưu tiên lấp đủ hai cột; nếu câu dài làm trang vượt chiều cao, các câu dư sẽ tự chuyển sang trang sau.
- Đường kẻ trả lời trong PDF được giảm độ dày còn 0,1px; đường kẻ trên web giữ nguyên.
- Bản xem trước và PDF cùng dùng quy tắc tự ngắt dòng:
  - Đường kẻ câu không vượt lên nội dung câu.
  - Số thứ tự câu không bị lệch.
  - Dòng câu không bị che.

> Các ô **Tiếng Hàn** và **Tiếng Việt** trong phần Từ vựng là ô nhập một dòng. Enter trong các ô này không được dùng để tạo nhiều dòng. Muốn kiểm tra Enter thủ công, hãy nhập vào ô **Câu dài**.

## Dữ liệu nhập để test

Nhập lần lượt các nội dung sau:

1. Từ ngắn:
   - Tieng Han: `사과`
   - Tieng Viet: `qua tao`

2. Từ dài:
   - Tieng Han: `안녕하세요반갑습니다`
   - Tieng Viet: `mot tu tieng Viet rat dai khong co dau cach de kiem tra wrap`

3. Câu ngắn:
   - `Tôi thích học tiếng Hàn.`

4. Câu dài:
   - `Hôm nay tôi đọc một câu tiếng Việt rất dài để kiểm tra phần mềm có tự động xuống dòng đúng trong ô câu hay không.`

5. Câu có Enter thủ công:
   - Trong ô Câu dài thứ hai, nhập `Dòng thứ nhất`
   - Nhấn Enter
   - Nhập `Dòng thứ hai`
   - Nhấn Enter
   - Nhập `Dòng thứ ba`

6. Câu dài không có dấu cách:
   - `motcautiengvietratdaikhongcodaucachdemotothoicothelamngatcautrongcot`

## Kiểm tra khi nhập trên web

1. Chay `npm run dev`.
2. Nhập dữ liệu ở mục Dữ liệu nhập để test.
3. Khi nhấn Enter trong ô Câu dài, xem nội dung tiếp theo có chuyển xuống dòng ngay hay không.
4. Xem bản xem trước ở bên phải.
5. Xác nhận:
   - Nội dung sau Enter hiển thị đủ từng dòng.
   - Câu dài không cắt nửa chữ.
   - Câu dài tự xuống dòng đúng theo chiều rộng ô.
   - Dòng tự wrap không đè vào đường kẻ câu.
   - Từ dài không tràn ra ngoài ô hoặc cột.
   - Nhấn Enter không vô tình tạo thêm câu mới.
   - Từ vựng được tận dụng khoảng trống còn lại, không cố định cắt ở câu 24.

## Kiểm tra sau nhập trên PDF

1. Bam `Tai PDF`.
2. Mở PDF và đối chiếu từng trang với bản xem trước.
3. Kiểm tra:
   - Số dòng câu nhập bằng Enter giữ nguyên.
   - Câu tự xuống dòng khi nhìn trong PDF có giống bản web không.
   - Không có từ bị tách sai hoặc mất chữ.
   - Font chữ và khoảng cách dòng không lớn hơn bản web.
   - Đường kẻ câu không che hoặc dính chữ.
   - Footer còn hiển thị ở cuối từng trang.

## Ghi kết quả

Với trường hợp lỗi, ghi:

- Loại nhập: Enter thủ công hay nội dung tự xuống dòng.
- Màn hình web hay PDF.
- Nội dung thực tế đã nhập.
- Trang và vị trí dòng bị sai.
- Đường kẻ, số thứ tự hoặc chữ bị che/dịch vị trí.
